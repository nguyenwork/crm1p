import { hash } from '@node-rs/argon2';
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticate, requireAdmin } from '../build.js';
import { audit } from '../lib/meta.js';
import { idSchema } from '../lib/validation.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';

export type UserRow = {
  id: string; name: string; email: string; phone: string; position: string; username: string; password_hash: string;
  access: 'Quản trị viên' | 'Quản lý' | 'Nhân viên' | 'Chỉ xem'; active: boolean;
};
export const ACCESS = ['Quản trị viên', 'Quản lý', 'Nhân viên', 'Chỉ xem'] as const;

/** Không bao giờ trả password_hash ra ngoài. */
export const userJson = (u: UserRow, departmentIds: string[]) => ({
  id: u.id, name: u.name, email: u.email, phone: u.phone, position: u.position, username: u.username, access: u.access, active: u.active, departmentIds,
});

const base = {
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(200).transform((s) => s.toLowerCase()),
  phone: z.string().trim().max(30).default(''),
  position: z.string().trim().max(200).default(''),
  username: z.string().trim().min(3).max(60).regex(/^[A-Za-z0-9._-]+$/, 'Tên đăng nhập chỉ gồm chữ không dấu, số, . _ -'),
  password: z.string().min(8, 'Mật khẩu tối thiểu 8 ký tự.').max(200),
  access: z.enum(ACCESS),
  departmentIds: z.array(idSchema).default([]),
  active: z.boolean().default(true),
};
const createSchema = z.object(base);
const patchSchema = z.object(base).partial();

export async function usersRoutes(app: FastifyInstance) {
  const db = app.db;
  const withDepartments = async (rows: UserRow[]) => {
    const deps = await db.query<{ user_id: string; department_id: string }>('select user_id, department_id from user_departments');
    return rows.map((u) => userJson(u, deps.rows.filter((d) => d.user_id === u.id).map((d) => d.department_id)));
  };
  const setDepartments = async (tx: typeof db, userId: string, ids: string[]) => {
    const unique = [...new Set(ids)];
    if (unique.length) {
      const ok = await tx.query('select id from departments where id = any($1::text[])', [unique]);
      if (ok.rows.length !== unique.length) throw badRequest('Có bộ phận không tồn tại.');
    }
    await tx.query('delete from user_departments where user_id = $1', [userId]);
    for (const d of unique) await tx.query('insert into user_departments (user_id, department_id) values ($1,$2)', [userId, d]);
  };

  app.get('/users', { preHandler: authenticate }, async () => ({ items: await withDepartments((await db.query<UserRow>('select * from users order by name')).rows) }));

  app.get<{ Params: { id: string } }>('/users/:id', { preHandler: authenticate }, async (req) => {
    const r = await db.query<UserRow>('select * from users where id = $1', [idSchema.parse(req.params.id)]);
    if (!r.rows[0]) throw notFound('Không tìm thấy người dùng.');
    return (await withDepartments(r.rows))[0];
  });

  app.post('/users', { preHandler: requireAdmin }, async (req, reply) => {
    const b = createSchema.parse(req.body);
    const dup = await db.query('select 1 from users where lower(username) = lower($1) or lower(email) = lower($2)', [b.username, b.email]);
    if (dup.rows.length) throw conflict('Tên đăng nhập hoặc email đã được sử dụng.');
    const passwordHash = await hash(b.password);
    const id = await db.tx(async (tx) => {
      const r = await tx.query<{ id: string }>(
        `insert into users (name, email, phone, position, username, password_hash, access, active) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
        [b.name, b.email, b.phone, b.position, b.username, passwordHash, b.access, b.active]);
      await setDepartments(tx, r.rows[0].id, b.departmentIds);
      await audit(tx, req.authUser.id, 'create', 'user', r.rows[0].id, { username: b.username });
      return r.rows[0].id;
    });
    const u = await db.query<UserRow>('select * from users where id = $1', [id]);
    return reply.status(201).send((await withDepartments(u.rows))[0]);
  });

  app.patch<{ Params: { id: string } }>('/users/:id', { preHandler: requireAdmin }, async (req) => {
    const id = idSchema.parse(req.params.id);
    const b = patchSchema.parse(req.body);
    const cur = await db.query<UserRow>('select * from users where id = $1', [id]);
    if (!cur.rows[0]) throw notFound('Không tìm thấy người dùng.');
    if (id === req.authUser.id && (b.active === false || (b.access && b.access !== 'Quản trị viên'))) throw badRequest('Không thể tự khóa hoặc hạ quyền chính mình.');
    if (b.username || b.email) {
      const dup = await db.query('select 1 from users where id <> $1 and (lower(username) = lower($2) or lower(email) = lower($3))', [id, b.username ?? cur.rows[0].username, b.email ?? cur.rows[0].email]);
      if (dup.rows.length) throw conflict('Tên đăng nhập hoặc email đã được sử dụng.');
    }
    await db.tx(async (tx) => {
      const merged = { ...cur.rows[0], ...Object.fromEntries(Object.entries(b).filter(([k, v]) => v !== undefined && k !== 'password' && k !== 'departmentIds')) } as UserRow;
      await tx.query('update users set name=$2, email=$3, phone=$4, position=$5, username=$6, access=$7, active=$8 where id=$1',
        [id, merged.name, merged.email, merged.phone, merged.position, merged.username, merged.access, merged.active]);
      if (b.password) {
        await tx.query('update users set password_hash = $2 where id = $1', [id, await hash(b.password)]);
        await tx.query('update refresh_tokens set revoked = true where user_id = $1', [id]); // đổi mật khẩu thì đăng xuất mọi phiên
      }
      if (b.active === false) await tx.query('update refresh_tokens set revoked = true where user_id = $1', [id]);
      if (b.departmentIds) await setDepartments(tx, id, b.departmentIds);
      await audit(tx, req.authUser.id, 'update', 'user', id, { fields: Object.keys(b).filter((k) => k !== 'password') });
    });
    const u = await db.query<UserRow>('select * from users where id = $1', [id]);
    return (await withDepartments(u.rows))[0];
  });

  app.delete<{ Params: { id: string } }>('/users/:id', { preHandler: requireAdmin }, async (req, reply) => {
    const id = idSchema.parse(req.params.id);
    if (id === req.authUser.id) throw badRequest('Không thể tự xóa chính mình.');
    const r = await db.query('delete from users where id = $1 returning id', [id]);
    if (!r.rows.length) throw notFound('Không tìm thấy người dùng.');
    await audit(db, req.authUser.id, 'delete', 'user', id);
    return reply.status(204).send();
  });
}
