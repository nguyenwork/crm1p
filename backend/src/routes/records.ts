// Bản ghi của các app dùng bảng records chung (JSONB): danh sách, CRUD, liên kết quan hệ, bình luận.
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db.js';
import { authenticate, requireWrite, requireAdmin, type AuthUser } from '../build.js';
import { badRequest, notFound } from '../lib/errors.js';
import { audit, getApp, getFields, isMany, type AppRow, type FieldRow, type RelationRow } from '../lib/meta.js';
import { isId, validateRecord } from '../lib/validation.js';

import { checkAssignment, recordScope } from '../lib/recordAccess.js';

type RecordRow = { id: string; data: Record<string, unknown>; created_at: Date; created_by: string | null; updated_at: Date; updated_by: string | null };

async function recordsApp(db: Db, id: string): Promise<AppRow> {
  const a = await getApp(db, id);
  if (a.backing === 'external') throw badRequest(`Dữ liệu app "${id}" chưa nằm ở server.`);
  if (a.backing !== 'records') throw badRequest(`App "${id}" lưu dữ liệu ở bảng riêng: dùng /${id} thay vì /apps/${id}/records.`);
  return a;
}

async function getRecord(db: Db, user: AuthUser, appId: string, id: string): Promise<RecordRow> {
  if (!isId(id)) throw notFound('Không tìm thấy bản ghi.');
  const params = [id, appId];
  const r = await db.query<RecordRow>(`select id, data, created_at, created_by, updated_at, updated_by from records where id = $1 and app_id = $2 and ${recordScope(user, params)}`, params);
  if (!r.rows[0]) throw notFound('Không tìm thấy bản ghi.');
  return r.rows[0];
}

/** Ghép giá trị trường quan hệ (mảng id) vào bản ghi. */
async function recordsJson(db: Db, user: AuthUser, fields: FieldRow[], rows: RecordRow[]) {
  const rels = fields.filter((f) => f.kind === 'relation' && f.relation_id);
  const links = new Map<string, Record<string, string[]>>();
  if (rows.length && rels.length) {
    const ids = rows.map((r) => r.id);
    for (const f of rels) {
      const col = f.side === 'a' ? 'a_id' : 'b_id';
      const other = f.side === 'a' ? 'b_id' : 'a_id';
      const params: unknown[] = [f.relation_id, ids];
      const target = f.side === 'a' ? 'app_b' : 'app_a';
      const res = await db.query<{ me: string; other: string }>(`select ${col} as me, ${other} as other from record_links l
        join relations rel on rel.id = l.relation_id
        join apps target on target.id = rel.${target}
        where l.relation_id = $1 and ${col} = any($2::text[])
        and (target.backing = 'table' or exists (
          select 1 from records where records.id = l.${other} and records.app_id = target.id and ${recordScope(user, params)}
        )) order by ${other}`, params);
      for (const l of res.rows) {
        const cur = links.get(l.me) ?? {};
        (cur[f.name] ??= []).push(l.other);
        links.set(l.me, cur);
      }
    }
  }
  return rows.map((r) => {
    const rel: Record<string, string[]> = {};
    for (const f of rels) rel[f.name] = links.get(r.id)?.[f.name] ?? [];
    return { id: r.id, ...r.data, ...rel, createdAt: r.created_at.toISOString(), createdBy: r.created_by, updatedAt: r.updated_at.toISOString(), updatedBy: r.updated_by };
  });
}

const listQuery = z.object({
  q: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).optional(),
});

/** Kiểm tra các id thuộc app đích (bản ghi, người dùng hoặc bộ phận). */
async function existingIds(db: Db, user: AuthUser, appId: string, ids: string[]) {
  if (!ids.length) return;
  const a = await getApp(db, appId);
  const params: unknown[] = [ids];
  const sql = a.id === 'users' ? 'select id::text from users where id::text = any($1::text[])'
    : a.id === 'departments' ? 'select id::text from departments where id::text = any($1::text[])'
    : `select id from records where app_id = $${params.push(appId)} and id = any($1::text[]) and ${recordScope(user, params)} for update`;
  const r = await db.query<{ id: string }>(sql, params);
  const ok = new Set(r.rows.map((x) => x.id));
  const missing = ids.filter((i) => !ok.has(i));
  if (missing.length) throw badRequest(`Không tìm thấy bản ghi trong ${a.name}.`);
}

/** Đặt toàn bộ liên kết của một bản ghi ở một phía của quan hệ. Giữ đúng số lượng 1-1 / 1-n / n-1:
 *  bản ghi đích chỉ được liên kết một bản ghi bên này (nếu phía này là "1") sẽ được gỡ khỏi liên kết cũ. */
export async function setLinks(db: Db, relationId: string, side: 'a' | 'b', recordId: string, ids: string[], user: AuthUser, onlyIfEmpty = false) {
  const rel = (await db.query<RelationRow>('select * from relations where id = $1', [relationId])).rows[0];
  if (!rel) throw notFound('Không tìm thấy quan hệ.');
  const uniq = [...new Set(ids)];
  const otherSide = side === 'a' ? 'b' : 'a';
  const ownApp = side === 'a' ? rel.app_a : rel.app_b;
  const otherApp = side === 'a' ? rel.app_b : rel.app_a;
  if (!isMany(rel.type, side) && uniq.length > 1) throw badRequest(`Quan hệ ${rel.type}: mỗi bản ghi chỉ liên kết được một bản ghi ở phía này.`);
  if (ownApp === otherApp && uniq.includes(recordId)) throw badRequest('Không thể liên kết bản ghi với chính nó.');
  const me = side === 'a' ? 'a_id' : 'b_id';
  const other = side === 'a' ? 'b_id' : 'a_id';
  await db.tx(async (tx) => {
    await existingIds(tx, user, ownApp, [recordId]);
    if (onlyIfEmpty && (await tx.query(`select 1 from record_links where relation_id=$1 and ${me}=$2`,[rel.id,recordId])).rows.length) return;
    await existingIds(tx, user, otherApp, uniq);
    // Kiểm tra cả các đầu liên kết bị thay thế. Nếu thiếu quyền, rollback toàn bộ.
    const removed = await tx.query(`delete from record_links where relation_id = $1 and ${me} = $2 returning ${other} as id`, [rel.id, recordId]);
    await existingIds(tx, user, otherApp, removed.rows.map(r => r.id));
    if (uniq.length && !isMany(rel.type, otherSide)) {
      const displaced = await tx.query(`delete from record_links where relation_id = $1 and ${other} = any($2::text[]) returning ${me} as id`, [rel.id, uniq]);
      await existingIds(tx, user, ownApp, displaced.rows.map(r => r.id));
    }
    for (const o of uniq) await tx.query(`insert into record_links (relation_id, ${me}, ${other}) values ($1,$2,$3)`, [rel.id, recordId, o]);
    await audit(tx, user.id, 'update', `links:${rel.id}`, recordId, { side, ids: uniq });
  });
}

export async function recordsRoutes(app: FastifyInstance) {
  const db = app.db;

  app.get<{ Params: { app: string }; Querystring: Record<string, string> }>('/apps/:app/records', { preHandler: authenticate }, async (req) => {
    const a = await recordsApp(db, req.params.app);
    const fields = await getFields(db, a.id);
    const byName = new Map(fields.map((f) => [f.name, f]));
    const qs = listQuery.parse(req.query);
    const params: unknown[] = [a.id];
    const where = ['app_id = $1', recordScope(req.authUser, params)];

    if (qs.q) {
      params.push(`%${qs.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
      const cols = a.search_fields.filter((n) => byName.has(n)).map((n) => `data->>'${n}' ilike $${params.length}`); // n đã qua kiểm tra FIELD_NAME_RE khi tạo
      if (cols.length) where.push(`(${cols.join(' or ')})`);
    }
    for (const [key, value] of Object.entries(req.query)) {
      if (!key.startsWith('f.')) continue;
      const f = byName.get(key.slice(2));
      if (!f || f.kind === 'relation' || f.auto) throw badRequest(`Không thể lọc theo "${key.slice(2)}".`);
      params.push(String(value), f.name);
      where.push(`data->>$${params.length}::text = $${params.length - 1}::text`);
    }

    const countParams = [...params];
    const sortName = qs.sort ?? a.sort_field;
    const dir = (qs.order ?? a.sort_order) === 'asc' ? 'asc' : 'desc';
    let orderBy: string;
    if (sortName === 'createdAt') orderBy = 'created_at';
    else if (sortName === 'updatedAt') orderBy = 'updated_at';
    else {
      const f = byName.get(sortName);
      if (!f || f.kind === 'relation') throw badRequest(`Không thể sắp xếp theo "${sortName}".`);
      params.push(f.name);
      orderBy = f.kind === 'number' ? `(data->>$${params.length}::text)::numeric` : `data->>$${params.length}::text`;
    }

    const w = where.join(' and ');
    const total = (await db.query<{ n: number }>(`select count(*)::int as n from records where ${w}`, countParams)).rows[0].n;
    params.push(qs.limit, (qs.page - 1) * qs.limit);
    const rows = (await db.query<RecordRow>(
      `select id, data, created_at, created_by, updated_at, updated_by from records where ${w} order by ${orderBy} ${dir} nulls last, id limit $${params.length - 1} offset $${params.length}`, params)).rows;
    return { items: await recordsJson(db, req.authUser, fields, rows), page: qs.page, limit: qs.limit, total };
  });

  app.post<{ Params: { app: string } }>('/apps/:app/records', { preHandler: requireWrite }, async (req, reply) => {
    const a = await recordsApp(db, req.params.app);
    const fields = await getFields(db, a.id);
    // Cho phép app tự sinh id (uuid) để màn hình mở bản ghi mới ngay, không phải đợi phản hồi.
    const { id: clientId, ...input } = z.record(z.string(), z.unknown()).parse(req.body);
    if (clientId !== undefined && (typeof clientId !== 'string' || !isId(clientId))) throw badRequest('id phải gồm chữ, số, gạch ngang/dưới (tối đa 64 ký tự).');
    const data = await validateRecord(db, fields, input, false);
    for (const k of Object.keys(data)) if (data[k] === null) delete data[k];
    await checkAssignment(db, req.authUser, data);
    const r = await db.query<{ id: string }>('insert into records (id, app_id, data, created_by, updated_by) values (coalesce($4::text, new_id()),$1,$2,$3,$3) returning id', [a.id, JSON.stringify(data), req.authUser.id, clientId ?? null]);
    await audit(db, req.authUser.id, 'create', `record:${a.id}`, r.rows[0].id);
    const rec = await getRecord(db, req.authUser, a.id, r.rows[0].id);
    return reply.status(201).send((await recordsJson(db, req.authUser, fields, [rec]))[0]);
  });

  app.get<{ Params: { app: string; id: string } }>('/apps/:app/records/:id', { preHandler: authenticate }, async (req) => {
    const a = await recordsApp(db, req.params.app);
    const rec = await getRecord(db, req.authUser, a.id, req.params.id);
    return (await recordsJson(db, req.authUser, await getFields(db, a.id), [rec]))[0];
  });

  app.patch<{ Params: { app: string; id: string } }>('/apps/:app/records/:id', { preHandler: requireWrite }, async (req) => {
    const a = await recordsApp(db, req.params.app);
    const cur = await getRecord(db, req.authUser, a.id, req.params.id);
    const fields = await getFields(db, a.id);
    const patch = await validateRecord(db, fields, z.record(z.string(), z.unknown()).parse(req.body), true);
    const data: Record<string, unknown> = { ...cur.data };
    for (const [k, v] of Object.entries(patch)) {
      if (v === null) delete data[k];
      else data[k] = v;
    }
    await checkAssignment(db, req.authUser, data, cur.data);
    const params = [cur.id, JSON.stringify(data), req.authUser.id, JSON.stringify(cur.data)];
    const updated = await db.query(`update records set data = $2, updated_at = now(), updated_by = $3
      where id = $1 and data = $4::jsonb and ${recordScope(req.authUser, params)} returning id`, params);
    if (!updated.rows.length) throw notFound('Bản ghi đã thay đổi, vui lòng tải lại.');
    await audit(db, req.authUser.id, 'update', `record:${a.id}`, cur.id, patch);
    return (await recordsJson(db, req.authUser, fields, [await getRecord(db, req.authUser, a.id, cur.id)]))[0];
  });

  app.delete<{ Params: { app: string; id: string } }>('/apps/:app/records/:id', { preHandler: requireAdmin }, async (req, reply) => {
    const a = await recordsApp(db, req.params.app);
    const cur = await getRecord(db, req.authUser, a.id, req.params.id);
    await db.tx(async (tx) => {
      await tx.query('delete from record_links where a_id = $1 or b_id = $1', [cur.id]);
      await tx.query('delete from records where id = $1', [cur.id]); // comments xóa theo cascade
      await audit(tx, req.authUser.id, 'delete', `record:${a.id}`, cur.id);
    });
    return reply.status(204).send();
  });

  // Đặt toàn bộ liên kết của một bản ghi ở một trường quan hệ. Giữ đúng số lượng 1-1 / 1-n / n-1:
  // bản ghi đích chỉ được liên kết một bản ghi bên này (nếu phía này là "1") sẽ được gỡ khỏi liên kết cũ.
  app.put<{ Params: { app: string; id: string; field: string } }>('/apps/:app/records/:id/links/:field', { preHandler: requireWrite }, async (req) => {
    const a = await recordsApp(db, req.params.app);
    const cur = await getRecord(db, req.authUser, a.id, req.params.id);
    const fields = await getFields(db, a.id);
    const f = fields.find((x) => x.name === req.params.field);
    if (!f || f.kind !== 'relation' || !f.relation_id || !f.side) throw notFound('Không tìm thấy trường quan hệ.');
    const { ids } = z.object({ ids: z.array(z.string()).max(1000) }).parse(req.body);
    await setLinks(db, f.relation_id, f.side, cur.id, ids, req.authUser);
    return (await recordsJson(db, req.authUser, fields, [cur]))[0];
  });

  // Chỉ hiện liên kết khi cả hai đầu cùng nằm trong phạm vi được đọc.
  app.get('/relation-links', { preHandler: authenticate }, async (req) => {
    const params: unknown[] = [];
    const r = await db.query<{ relation_id: string; a_id: string; b_id: string }>(`
      with visible as (select app_id,id from records where ${recordScope(req.authUser,params)})
      select relation_id,a_id,b_id from record_links l join relations r on r.id=l.relation_id
      where (r.app_a in ('users','departments') or exists(select 1 from visible where app_id=r.app_a and id=l.a_id))
        and (r.app_b in ('users','departments') or exists(select 1 from visible where app_id=r.app_b and id=l.b_id))`,params);
    return { items: r.rows.map((x) => ({ relId: x.relation_id, aId: x.a_id, bId: x.b_id })) };
  });

  // Kiểm tra cả hai đầu kể cả khi cập nhật theo mã quan hệ.
  app.put<{ Params: { id: string } }>('/relations/:id/links', { preHandler: requireWrite }, async (req) => {
    const rid = z.string().uuid().parse(req.params.id);
    const b = z.object({ side: z.enum(['a', 'b']), recordId: z.string().min(1).max(200), onlyIfEmpty:z.boolean().optional(), ids: z.array(z.string().min(1).max(200)).max(1000) }).parse(req.body);
    await setLinks(db, rid, b.side, b.recordId, b.ids, req.authUser, b.onlyIfEmpty);
    return { ok: true };
  });

  // ---------- Bình luận (tab "Hoạt động") ----------
  app.get<{ Params: { app: string; id: string } }>('/apps/:app/records/:id/comments', { preHandler: authenticate }, async (req) => {
    const a = await getApp(db, req.params.app);
    if (!a.comments && a.id !== 'customers') throw badRequest('App này chưa bật bình luận.');
    const rec = await getRecord(db, req.authUser, a.id, req.params.id);
    const r = await db.query<{ id: string; user_id: string | null; text: string; created_at: Date }>('select id, user_id, text, created_at from comments where record_id = $1 order by created_at desc', [rec.id]);
    return { items: r.rows.map((c) => ({ id: c.id, userId: c.user_id, text: c.text, createdAt: c.created_at.toISOString() })) };
  });

  app.post<{ Params: { app: string; id: string } }>('/apps/:app/records/:id/comments', { preHandler: requireWrite }, async (req, reply) => {
    const a = await getApp(db, req.params.app);
    if (!a.comments && a.id !== 'customers') throw badRequest('App này chưa bật bình luận.');
    const rec = await getRecord(db, req.authUser, a.id, req.params.id);
    const { text } = z.object({ text: z.string().trim().min(1).max(5000) }).parse(req.body);
    const params = [a.id, rec.id, req.authUser.id, text];
    const r = await db.query<{ id: string; created_at: Date }>(`insert into comments (app_id, record_id, user_id, text)
      select $1, id, $3, $4 from records where id = $2 and app_id = $1 and ${recordScope(req.authUser, params)}
      returning id, created_at`, params);
    if (!r.rows.length) throw notFound();
    return reply.status(201).send({ id: r.rows[0].id, userId: req.authUser.id, text, createdAt: r.rows[0].created_at.toISOString() });
  });
}
