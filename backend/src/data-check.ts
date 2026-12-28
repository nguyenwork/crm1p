import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { pgDb, pgliteDb } from './db.js';

const url = process.env.DATABASE_URL;
const dir = resolve(process.env.PGLITE_DIR ?? './data');
if (!url && !existsSync(resolve(dir, 'PG_VERSION'))) {
  throw new Error('Không thấy PGlite tại ' + dir + '. Kiểm tra PGLITE_DIR hoặc DATABASE_URL. Không tạo database mới.');
}
console.log(url ? 'PostgreSQL từ DATABASE_URL' : 'PGlite tại ' + dir);
const db = url ? pgDb(url) : pgliteDb(new PGlite(dir));
try {
  const rows = (
    await db.query(`select a.id, a.name, count(r.id)::int as total
    from apps a left join records r on r.app_id=a.id
    where a.backing='records' or a.id in ('customers','cases','tasks','calls')
    group by a.id,a.name order by a.id`)
  ).rows;
  console.table(rows);
  if ((await db.query("select to_regclass('contract_transactions') as name")).rows[0].name) {
    console.log('Giao dịch', (await db.query('select count(*)::int as n from contract_transactions')).rows[0].n);
  }
  const mail = (await db.query("select to_regclass('case_emails') as name")).rows[0].name;
  if (mail) {
    const migrated = (await db.query("select 1 from schema_migrations where name='007_email_cc.sql'")).rows.length;
    const sql = 'select count(*)::int as n from case_emails' + (migrated ? ' where deleted_at is null' : '');
    console.log('Email', (await db.query(sql)).rows[0].n);
  }
  console.log(
    'Quản trị viên đang hoạt động',
    (await db.query("select count(*)::int as n from users where active and access='Quản trị viên'")).rows[0].n,
  );
} finally {
  await db.close();
}
