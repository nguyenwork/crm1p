// Quan hệ 1-1, 1-n, n-1 giữa hai app. Mỗi quan hệ tạo một trường kiểu "relation" ở cả hai bên.
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db.js';
import { authenticate, requireAdmin } from '../build.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';
import { audit, FIELD_NAME_RE, getApp, getFields, insertFields, nextPosition, relationJson, type RelationRow } from '../lib/meta.js';

/** Xóa quan hệ cùng trường ở hai bên và mọi liên kết (cascade). Dùng cả khi xóa app. */
export async function removeRelation(db: Db, id: string) {
  const r = await db.query<RelationRow>('select * from relations where id = $1', [id]);
  const rel = r.rows[0];
  if (!rel) return;
  await db.query('delete from fields where relation_id = $1', [id]);
  await db.query('delete from relations where id = $1', [id]); // record_links xóa theo cascade
  for (const appId of new Set([rel.app_a, rel.app_b])) {
    const left = (await db.query<{ name: string }>('select name from fields where app_id = $1 order by position', [appId])).rows;
    for (const [i, f] of left.entries()) await db.query('update fields set position = $3 where app_id = $1 and name = $2', [appId, f.name, i]);
  }
}

const nameSchema = z.string().regex(FIELD_NAME_RE, 'Tên trường chỉ gồm chữ thường không dấu, số và dấu _, bắt đầu bằng chữ cái.');
const create = z.object({
  id: z.string().uuid().optional(),
  appA: z.string(), appB: z.string(), type: z.enum(['1-1', '1-n', 'n-1']),
  nameA: nameSchema, nameB: nameSchema, labelA: z.string().trim().min(1).max(100), labelB: z.string().trim().min(1).max(100),
});

export async function relationsRoutes(app: FastifyInstance) {
  const db = app.db;

  app.get('/relations', { preHandler: authenticate }, async () => ({ items: (await db.query<RelationRow>('select * from relations order by created_at')).rows.map(relationJson) }));

  app.post('/relations', { preHandler: requireAdmin }, async (req, reply) => {
    const b = create.parse(req.body);
    const id = await db.tx(async (tx) => {
      await getApp(tx, b.appA);
      await getApp(tx, b.appB);
      if (b.appA === b.appB && b.nameA === b.nameB) throw badRequest('Quan hệ cùng một app cần hai tên trường khác nhau.');
      const fa = await getFields(tx, b.appA);
      const fb = await getFields(tx, b.appB);
      if (fa.some((f) => f.name === b.nameA)) throw conflict(`Tên trường "${b.nameA}" đã tồn tại trong ${b.appA}.`);
      if (fb.some((f) => f.name === b.nameB)) throw conflict(`Tên trường "${b.nameB}" đã tồn tại trong ${b.appB}.`);
      const r = await tx.query<{ id: string }>('insert into relations (id, app_a, app_b, type, name_a, name_b) values (coalesce($6::uuid, gen_random_uuid()),$1,$2,$3,$4,$5) returning id', [b.appA, b.appB, b.type, b.nameA, b.nameB, b.id ?? null]);
      const rid = r.rows[0].id;
      await insertFields(tx, b.appA, [{ name: b.nameA, label: b.labelA, kind: 'relation', relationId: rid, side: 'a' }], await nextPosition(tx, b.appA));
      await insertFields(tx, b.appB, [{ name: b.nameB, label: b.labelB, kind: 'relation', relationId: rid, side: 'b' }], await nextPosition(tx, b.appB));
      await audit(tx, req.authUser.id, 'create', 'relation', rid, b);
      return rid;
    });
    const rel = await db.query<RelationRow>('select * from relations where id = $1', [id]);
    return reply.status(201).send(relationJson(rel.rows[0]));
  });

  // Chỉ đổi nhãn hai bên; app, loại và tên trường không đổi.
  app.patch<{ Params: { id: string } }>('/relations/:id', { preHandler: requireAdmin }, async (req) => {
    const id = z.string().uuid().parse(req.params.id);
    const b = z.object({ labelA: z.string().trim().min(1).max(100).optional(), labelB: z.string().trim().min(1).max(100).optional() }).parse(req.body);
    const r = await db.query<RelationRow>('select * from relations where id = $1', [id]);
    if (!r.rows[0]) throw notFound('Không tìm thấy quan hệ.');
    if (b.labelA) await db.query(`update fields set label = $2 where relation_id = $1 and side = 'a'`, [id, b.labelA]);
    if (b.labelB) await db.query(`update fields set label = $2 where relation_id = $1 and side = 'b'`, [id, b.labelB]);
    await audit(db, req.authUser.id, 'update', 'relation', id, b);
    return relationJson(r.rows[0]);
  });

  app.delete<{ Params: { id: string } }>('/relations/:id', { preHandler: requireAdmin }, async (req, reply) => {
    const id = z.string().uuid().parse(req.params.id);
    if (!(await db.query('select 1 from relations where id = $1', [id])).rows.length) throw notFound('Không tìm thấy quan hệ.');
    await db.tx(async (tx) => {
      await removeRelation(tx, id);
      await audit(tx, req.authUser.id, 'delete', 'relation', id);
    });
    return reply.status(204).send();
  });
}
