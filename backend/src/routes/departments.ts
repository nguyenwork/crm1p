import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { idSchema } from '../lib/validation.js';
import { authenticate, requireAdmin } from '../build.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';
import { audit } from '../lib/meta.js';

type DeptRow = { id: string; name: string; description: string };
const schema = z.object({ name: z.string().trim().min(1).max(200), description: z.string().trim().max(2000).default('') });

export async function departmentsRoutes(app: FastifyInstance) {
  const db = app.db;

  app.get('/departments', { preHandler: authenticate }, async () => {
    const r = await db.query<DeptRow & { member_count: number }>(
      `select d.id, d.name, d.description, (select count(*)::int from user_departments ud where ud.department_id = d.id) as member_count from departments d order by d.name`);
    return { items: r.rows.map((d) => ({ id: d.id, name: d.name, description: d.description, memberCount: d.member_count })) };
  });

  app.post('/departments', { preHandler: requireAdmin }, async (req, reply) => {
    const b = schema.parse(req.body);
    if ((await db.query('select 1 from departments where lower(name) = lower($1)', [b.name])).rows.length) throw conflict('Tên bộ phận đã tồn tại.');
    const r = await db.query<DeptRow>('insert into departments (name, description) values ($1,$2) returning id, name, description', [b.name, b.description]);
    await audit(db, req.authUser.id, 'create', 'department', r.rows[0].id);
    return reply.status(201).send(r.rows[0]);
  });

  app.patch<{ Params: { id: string } }>('/departments/:id', { preHandler: requireAdmin }, async (req) => {
    const id = idSchema.parse(req.params.id);
    const b = schema.partial().parse(req.body);
    if (b.name && (await db.query('select 1 from departments where id <> $1 and lower(name) = lower($2)', [id, b.name])).rows.length) throw conflict('Tên bộ phận đã tồn tại.');
    const r = await db.query<DeptRow>('update departments set name = coalesce($2, name), description = coalesce($3, description) where id = $1 returning id, name, description', [id, b.name ?? null, b.description ?? null]);
    if (!r.rows[0]) throw notFound('Không tìm thấy bộ phận.');
    await audit(db, req.authUser.id, 'update', 'department', id);
    return r.rows[0];
  });

  /** Xóa bộ phận đang được dùng (người dùng hoặc bản ghi) bắt buộc chọn bộ phận nhận dữ liệu: ?replacementId=. */
  app.delete<{ Params: { id: string }; Querystring: { replacementId?: string } }>('/departments/:id', { preHandler: requireAdmin }, async (req, reply) => {
    const id = idSchema.parse(req.params.id);
    const replacementId = req.query.replacementId ? idSchema.parse(req.query.replacementId) : undefined;
    if (!(await db.query('select 1 from departments where id = $1', [id])).rows.length) throw notFound('Không tìm thấy bộ phận.');
    await db.tx(async (tx) => {
      const usedByUsers = (await tx.query('select 1 from user_departments where department_id = $1 limit 1', [id])).rows.length > 0;
      const usedByRecords = (await tx.query(`select 1 from records where data->>'department' = $1 limit 1`, [id])).rows.length > 0;
      if (usedByUsers || usedByRecords) {
        if (!replacementId || replacementId === id) throw conflict('Bộ phận đang được sử dụng. Hãy chọn bộ phận nhận dữ liệu (replacementId).');
        if (!(await tx.query('select 1 from departments where id = $1', [replacementId])).rows.length) throw badRequest('Bộ phận nhận dữ liệu không tồn tại.');
        await tx.query('insert into user_departments (user_id, department_id) select user_id, $2 from user_departments where department_id = $1 on conflict do nothing', [id, replacementId]);
        await tx.query(`update records set data = jsonb_set(data, '{department}', to_jsonb($2::text)) where data->>'department' = $1`, [id, replacementId]);
      }
      await tx.query('delete from departments where id = $1', [id]);
      await audit(tx, req.authUser.id, 'delete', 'department', id, { replacementId });
    });
    return reply.status(204).send();
  });
}
