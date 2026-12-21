// Lớp truy cập DB tối giản: SQL tham số hóa, không ORM. Có hai bản cài: node-postgres (chạy thật) và PGlite (kiểm thử).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

export type Rows<T> = { rows: T[] };
export interface Db {
  query<T = any>(sql: string, params?: unknown[]): Promise<Rows<T>>;
  /** Chạy nhiều câu lệnh không tham số (migration). */
  exec(sql: string): Promise<void>;
  tx<T>(fn: (db: Db) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

export function pgDb(connectionString: string): Db {
  const pool = new pg.Pool({ connectionString, max: Number(process.env.PG_POOL_MAX ?? 10) });
  const wrap = (client: pg.PoolClient | pg.Pool, inTx: boolean): Db => ({
    query: (sql, params) => client.query(sql, params as unknown[]) as Promise<Rows<any>>,
    exec: async (sql) => { await client.query(sql); },
    tx: async (fn) => {
      if (inTx) return fn(wrap(client, true));
      const c = await pool.connect();
      try {
        await c.query('begin');
        const out = await fn(wrap(c, true));
        await c.query('commit');
        return out;
      } catch (e) {
        await c.query('rollback');
        throw e;
      } finally {
        c.release();
      }
    },
    close: () => pool.end(),
  });
  return wrap(pool, false);
}

type PGliteLike = {
  query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }>;
  exec: (sql: string) => Promise<unknown>;
  transaction: <T>(fn: (tx: any) => Promise<T>) => Promise<T>;
  close: () => Promise<void>;
};

export function pgliteDb(lite: PGliteLike): Db {
  const wrap = (c: PGliteLike | any, inTx: boolean): Db => ({
    query: (sql, params) => c.query(sql, params),
    exec: async (sql) => { await c.exec(sql); },
    tx: (fn) => (inTx ? fn(wrap(c, true)) : lite.transaction((tx) => fn(wrap(tx, true)))),
    close: () => lite.close(),
  });
  return wrap(lite, false);
}

const here = path.dirname(fileURLToPath(import.meta.url));
export const migrationsDir = path.resolve(here, '../migrations');

/** Áp các file migrations/*.sql chưa chạy, theo thứ tự tên file. */
export async function migrate(db: Db, dir = migrationsDir) {
  await db.exec('create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())');
  const done = new Set((await db.query<{ name: string }>('select name from schema_migrations')).rows.map((r) => r.name));
  for (const file of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) {
    if (done.has(file)) continue;
    const sql = fs.readFileSync(path.join(dir, file), 'utf8');
    await db.tx(async (t) => {
      await t.exec(sql);
      await t.query('insert into schema_migrations(name) values ($1)', [file]);
    });
  }
}
