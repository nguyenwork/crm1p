// App, trường và layout (chỉ quản trị viên được thay đổi; ai đăng nhập cũng đọc được).
import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { Db } from '../db.js';
import { authenticate, requireAdmin } from '../build.js';
import { badRequest, conflict, notFound } from '../lib/errors.js';
import {
  APP_TYPES, appJson, audit, defaultFields, FIELD_NAME_RE, fieldJson, getApp, getFields, insertFields, nextPosition, pinnedNames,
  relationJson, slugify, USER_FIELD_KINDS, type AppRow, type FieldRow, type RelationRow,
} from '../lib/meta.js';
import { removeRelation } from './relations.js';

const nameField = z.string().trim().min(1).max(100);

const createApp = z.object({
  name: nameField,
  type: z.enum(APP_TYPES),
  icon: z.string().trim().min(1).max(40).default('document'),
  comments: z.boolean().default(false),
  active: z.boolean().default(true),
  sortField: z.string().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
  searchFields: z.array(z.string()).min(1).default(['name']),
});

const sortable = (f: FieldRow) => f.kind === 'date' || f.kind === 'datetime';
const searchable = (f: FieldRow) => !f.auto && f.kind !== 'department' && f.kind !== 'relation';

function checkSortSearch(fields: FieldRow[], sortField: string, searchFields: string[]) {
  const sf = fields.find((f) => f.name === sortField);
  if (!sf || !sortable(sf)) throw badRequest('Trường sắp xếp phải là trường ngày hoặc ngày giờ của app.');
  for (const n of searchFields) {
    const f = fields.find((x) => x.name === n);
    if (!f || !searchable(f)) throw badRequest(`Trường lọc "${n}" không hợp lệ (phải là trường nhập liệu của app).`);
  }
}

/** Mọi app kèm trường và quan hệ: app mobile tải một lần để dựng giao diện. */
export async function loadMetadata(db: Db) {
  const [apps, fields, relations] = await Promise.all([
    db.query<AppRow>('select * from apps order by is_system desc, name'),
    db.query<FieldRow>('select * from fields order by app_id, position'),
    db.query<RelationRow>('select * from relations order by created_at'),
  ]);
  return {
    apps: apps.rows.map((a) => ({ ...appJson(a), fields: fields.rows.filter((f) => f.app_id === a.id).map(fieldJson) })),
    relations: relations.rows.map(relationJson),
  };
}

export async function appsRoutes(app: FastifyInstance) {
  const db = app.db;

  app.get('/apps', { preHandler: authenticate }, async () => loadMetadata(db));

  app.get<{ Params: { id: string } }>('/apps/:id', { preHandler: authenticate }, async (req) => {
    const a = await getApp(db, req.params.id);
    return { ...appJson(a), fields: (await getFields(db, a.id)).map(fieldJson) };
  });

  app.post('/apps', { preHandler: requireAdmin }, async (req, reply) => {
    const b = createApp.parse(req.body);
    const id = await db.tx(async (tx) => {
      const taken = new Set((await tx.query<{ id: string }>('select id from apps')).rows.map((r) => r.id));
      if ((await tx.query('select 1 from apps where lower(name) = lower($1)', [b.name])).rows.length) throw conflict('Tên app đã tồn tại.');
      let id = slugify(b.name);
      for (let i = 2; taken.has(id); i++) id = `${slugify(b.name)}-${i}`;
      const defs = defaultFields(b.type);
      const fields = defs.map((d, i) => ({ name: d.name, kind: d.kind, auto: !!d.auto, position: i }) as unknown as FieldRow);
      checkSortSearch(fields, b.sortField, b.searchFields);
      await tx.query('insert into apps (id, name, type, icon, comments, active, sort_field, sort_order, search_fields) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)',
        [id, b.name, b.type, b.icon, b.comments, b.active, b.sortField, b.sortOrder, b.searchFields]);
      await insertFields(tx, id, defs.map((d) => ({ ...d, system: true })));
      await audit(tx, req.authUser.id, 'create', 'app', id);
      return id;
    });
    const a = await getApp(db, id);
    return reply.status(201).send({ ...appJson(a), fields: (await getFields(db, id)).map(fieldJson) });
  });

  // Loại app không đổi sau khi tạo.
  app.patch<{ Params: { id: string } }>('/apps/:id', { preHandler: requireAdmin }, async (req) => {
    const cur = await getApp(db, req.params.id);
    const b = createApp.omit({ type: true }).partial().parse(req.body);
    const fields = await getFields(db, cur.id);
    const sortField = b.sortField ?? cur.sort_field;
    const searchFields = b.searchFields ?? cur.search_fields;
    if (b.sortField || b.searchFields) checkSortSearch(fields, sortField, searchFields);
    if (b.name && (await db.query('select 1 from apps where id <> $1 and lower(name) = lower($2)', [cur.id, b.name])).rows.length) throw conflict('Tên app đã tồn tại.');
    await db.query('update apps set name=$2, icon=$3, comments=$4, active=$5, sort_field=$6, sort_order=$7, search_fields=$8 where id=$1',
      [cur.id, b.name ?? cur.name, b.icon ?? cur.icon, b.comments ?? cur.comments, b.active ?? cur.active, sortField, b.sortOrder ?? cur.sort_order, searchFields]);
    await audit(db, req.authUser.id, 'update', 'app', cur.id, b);
    const a = await getApp(db, cur.id);
    return { ...appJson(a), fields: fields.map(fieldJson) };
  });

  app.delete<{ Params: { id: string } }>('/apps/:id', { preHandler: requireAdmin }, async (req, reply) => {
    const cur = await getApp(db, req.params.id);
    if (cur.is_system) throw badRequest('Không thể xóa app hệ thống.');
    await db.tx(async (tx) => {
      const rels = await tx.query<{ id: string }>('select id from relations where app_a = $1 or app_b = $1', [cur.id]);
      for (const r of rels.rows) await removeRelation(tx, r.id);
      await tx.query('delete from apps where id = $1', [cur.id]); // cascade: fields, records, comments
      await audit(tx, req.authUser.id, 'delete', 'app', cur.id);
    });
    return reply.status(204).send();
  });

  // ---------- Trường ----------
  const addField = z.object({
    name: z.string().regex(FIELD_NAME_RE, 'Tên trường chỉ gồm chữ thường không dấu, số và dấu _, bắt đầu bằng chữ cái, tối đa 40 ký tự.'),
    label: nameField,
    kind: z.enum([...USER_FIELD_KINDS, 'user', 'department']),
    options: z.array(z.string().trim().min(1).max(100)).max(100).optional(),
    required: z.boolean().default(false),
    hidden: z.boolean().default(false),
  });

  app.post<{ Params: { id: string } }>('/apps/:id/fields', { preHandler: requireAdmin }, async (req, reply) => {
    const a = await getApp(db, req.params.id);
    if (a.backing !== 'records') throw badRequest('App này không hỗ trợ thêm trường.');
    const b = addField.parse(req.body);
    if ((b.name === 'assignee') !== (b.kind === 'user') || (b.name === 'department') !== (b.kind === 'department')) {
      throw badRequest('Trường assignee phải là người dùng và department phải là bộ phận.');
    }
    if (b.kind === 'select' && (b.options?.length ?? 0) < 2) throw badRequest('Danh sách chọn cần ít nhất 2 giá trị.');
    if (b.kind !== 'select' && b.options) throw badRequest('Chỉ trường danh sách chọn có options.');
    const fields = await getFields(db, a.id);
    if (fields.some((f) => f.name === b.name)) throw conflict(`Tên trường "${b.name}" đã tồn tại trong app.`);
    if (fields.some((f) => f.label.toLowerCase() === b.label.toLowerCase())) throw conflict('Nhãn này đã được dùng cho trường khác trong app.');
    await insertFields(db, a.id, [{ name: b.name, label: b.label, kind: b.kind, system: b.kind === 'user' || b.kind === 'department', options: b.options, required: b.required, hidden: b.hidden }], await nextPosition(db, a.id));
    await audit(db, req.authUser.id, 'create', 'field', `${a.id}.${b.name}`);
    const created = (await getFields(db, a.id)).find((f) => f.name === b.name)!;
    return reply.status(201).send(fieldJson(created));
  });

  // Đổi nhãn/ẩn: mọi trường. Trường hệ thống và quan hệ chỉ đổi nhãn + ẩn. Tên trường và kiểu không đổi.
  const patchField = z.object({
    label: nameField.optional(),
    hidden: z.boolean().optional(),
    required: z.boolean().optional(),
    options: z.array(z.string().trim().min(1).max(100)).max(100).optional(),
    showTab: z.boolean().optional(),
  });

  app.patch<{ Params: { id: string; name: string } }>('/apps/:id/fields/:name', { preHandler: requireAdmin }, async (req) => {
    const a = await getApp(db, req.params.id);
    const fields = await getFields(db, a.id);
    const f = fields.find((x) => x.name === req.params.name);
    if (!f) throw notFound('Không tìm thấy trường.');
    const b = patchField.parse(req.body);
    const labelOnly = f.system || f.kind === 'relation';
    if (labelOnly && (b.required !== undefined || b.options)) throw badRequest('Trường hệ thống và trường quan hệ chỉ đổi được nhãn và ẩn/hiện.');
    if (b.showTab !== undefined && f.kind !== 'relation') throw badRequest('Chỉ trường quan hệ có tùy chọn hiển thị dạng tab.');
    if (b.options && f.kind !== 'select') throw badRequest('Chỉ trường danh sách chọn có options.');
    if (b.options && b.options.length < 2) throw badRequest('Danh sách chọn cần ít nhất 2 giá trị.');
    if (b.hidden && pinnedNames(a.type).includes(f.name)) throw badRequest('Trường cố định ở khung đầu không ẩn được.');
    if (b.label && fields.some((x) => x.name !== f.name && x.label.toLowerCase() === b.label!.toLowerCase())) throw conflict('Nhãn này đã được dùng cho trường khác trong app.');
    await db.query('update fields set label=$3, hidden=$4, required=$5, options=$6, show_tab=$7 where app_id=$1 and name=$2',
      [a.id, f.name, b.label ?? f.label, b.hidden ?? f.hidden, b.required ?? f.required, b.options ? JSON.stringify(b.options) : f.options ? JSON.stringify(f.options) : null, b.showTab ?? f.show_tab]);
    await audit(db, req.authUser.id, 'update', 'field', `${a.id}.${f.name}`, b);
    return fieldJson((await getFields(db, a.id)).find((x) => x.name === f.name)!);
  });

  app.delete<{ Params: { id: string; name: string } }>('/apps/:id/fields/:name', { preHandler: requireAdmin }, async (req, reply) => {
    const a = await getApp(db, req.params.id);
    const f = (await getFields(db, a.id)).find((x) => x.name === req.params.name);
    if (!f) throw notFound('Không tìm thấy trường.');
    if ((f.name === 'assignee' && f.kind === 'user') || (f.name === 'department' && f.kind === 'department')) throw badRequest('Không thể xóa trường phân quyền.');
    if (f.system) throw badRequest('Không thể xóa trường hệ thống (có thể ẩn đi).');
    if (f.kind === 'relation') throw badRequest('Xóa trường quan hệ bằng DELETE /relations/:id.');
    await db.tx(async (tx) => {
      await tx.query('delete from fields where app_id = $1 and name = $2', [a.id, f.name]);
      await tx.query('update records set data = data - $2::text where app_id = $1', [a.id, f.name]);
      const search = a.search_fields.filter((n) => n !== f.name);
      await tx.query('update apps set search_fields = $2, sort_field = case when sort_field = $3 then \'createdAt\' else sort_field end where id = $1', [a.id, search.length ? search : ['name'], f.name]);
      await audit(tx, req.authUser.id, 'delete', 'field', `${a.id}.${f.name}`);
    });
    return reply.status(204).send();
  });

  // Layout: danh sách tên trường theo thứ tự hiển thị; phải đủ và đúng tập trường hiện có của app.
  app.put<{ Params: { id: string } }>('/apps/:id/layout', { preHandler: requireAdmin }, async (req) => {
    const a = await getApp(db, req.params.id);
    const { names } = z.object({ names: z.array(z.string()).min(1) }).parse(req.body);
    const fields = await getFields(db, a.id);
    const have = new Set(fields.map((f) => f.name));
    if (names.length !== have.size || new Set(names).size !== names.length || names.some((n) => !have.has(n))) throw badRequest('Layout phải liệt kê đủ và đúng các trường của app, mỗi trường một lần.');
    const pinned = pinnedNames(a.type).filter((n) => have.has(n));
    if (pinned.some((n, i) => names[i] !== n)) throw badRequest(`Các trường cố định phải đứng đầu theo thứ tự: ${pinned.join(', ')}.`);
    await db.tx(async (tx) => {
      for (const [i, n] of names.entries()) await tx.query('update fields set position = $3 where app_id = $1 and name = $2', [a.id, n, i]);
      await audit(tx, req.authUser.id, 'update', 'layout', a.id);
    });
    return { fields: (await getFields(db, a.id)).map(fieldJson) };
  });
}
