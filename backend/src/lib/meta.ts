// Siêu dữ liệu app/trường/quan hệ: kiểu dữ liệu, trường mặc định theo loại app, truy vấn dùng chung.
import type { Db } from '../db.js';
import { notFound } from './errors.js';

export const APP_TYPES = ['profile', 'workItem', 'record', 'catalog'] as const;
export type AppType = (typeof APP_TYPES)[number] | 'setting';
export const FIELD_KINDS = ['text', 'longtext', 'number', 'date', 'phone', 'email', 'select', 'department', 'datetime', 'user', 'relation', 'file'] as const;
export type FieldKind = (typeof FIELD_KINDS)[number];
/** Kiểu quản trị viên được chọn khi thêm trường (kiểu còn lại do hệ thống tạo). */
export const USER_FIELD_KINDS = ['text', 'longtext', 'number', 'date', 'phone', 'email', 'select', 'file'] as const;

export const FIELD_NAME_RE = /^[a-z][a-z0-9_]{0,39}$/;
export const WORK_STATUSES = ['Mới', 'Đang xử lý', 'Hoàn thành', 'Đã hủy'];

export type AppRow = {
  id: string; name: string; type: AppType; icon: string; comments: boolean; active: boolean; is_system: boolean;
  backing: 'table' | 'records' | 'external'; sort_field: string; sort_order: 'asc' | 'desc'; search_fields: string[];
};
export type FieldRow = {
  app_id: string; name: string; label: string; kind: FieldKind; options: string[] | null; required: boolean; hidden: boolean; show_tab: boolean;
  system: boolean; auto: boolean; relation_id: string | null; side: 'a' | 'b' | null; position: number;
};
export type RelationRow = { id: string; app_a: string; app_b: string; type: '1-1' | '1-n' | 'n-1'; name_a: string; name_b: string };

export type FieldDef = { name: string; label: string; kind: FieldKind; options?: string[]; required?: boolean; auto?: boolean };

const SYSTEM_DEFS: Record<string, FieldDef> = {
  name: { name: 'name', label: 'Tên', kind: 'text', required: true },
  department: { name: 'department', label: 'Bộ phận', kind: 'department' },
  note: { name: 'note', label: 'Ghi chú', kind: 'longtext' },
  createdAt: { name: 'createdAt', label: 'Ngày tạo', kind: 'datetime', auto: true },
  createdBy: { name: 'createdBy', label: 'Tạo bởi', kind: 'user', auto: true },
  updatedAt: { name: 'updatedAt', label: 'Chỉnh sửa lúc', kind: 'datetime', auto: true },
  updatedBy: { name: 'updatedBy', label: 'Chỉnh sửa bởi', kind: 'user', auto: true },
  status: { name: 'status', label: 'Trạng thái', kind: 'select', options: WORK_STATUSES, required: true },
  assignee: { name: 'assignee', label: 'Người xử lý', kind: 'user' },
};

/** Trường mặc định khi tạo app (khớp với app crm1p: Phiếu việc có thêm Trạng thái, Người xử lý). */
export function defaultFields(type: AppType): FieldDef[] {
  const names = type === 'workItem'
    ? ['name', 'status', 'assignee', 'department', 'note', 'createdAt', 'createdBy', 'updatedAt', 'updatedBy']
    : ['name', 'department', 'note', 'createdAt', 'createdBy', 'updatedAt', 'updatedBy'];
  return names.map((n) => ({ ...SYSTEM_DEFS[n], options: SYSTEM_DEFS[n].options ? [...SYSTEM_DEFS[n].options!] : undefined }));
}

/** Trường cố định ở khung đầu: không ẩn được. */
export const pinnedNames = (type: AppType) => (type === 'workItem' ? ['name', 'status', 'assignee', 'createdAt', 'createdBy'] : ['name']);

export const slugify = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'app';

export async function getApp(db: Db, id: string): Promise<AppRow> {
  const r = await db.query<AppRow>('select * from apps where id = $1', [id]);
  if (!r.rows[0]) throw notFound('Không tìm thấy app.');
  return r.rows[0];
}

export async function getFields(db: Db, appId: string): Promise<FieldRow[]> {
  return (await db.query<FieldRow>('select * from fields where app_id = $1 order by position', [appId])).rows;
}

export async function insertFields(db: Db, appId: string, defs: (FieldDef & { system?: boolean; hidden?: boolean; relationId?: string; side?: 'a' | 'b' })[], startAt = 0) {
  let pos = startAt;
  for (const d of defs) {
    await db.query(
      `insert into fields (app_id, name, label, kind, options, required, hidden, system, auto, relation_id, side, position)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [appId, d.name, d.label, d.kind, d.options ? JSON.stringify(d.options) : null, !!d.required, !!d.hidden, !!d.system, !!d.auto, d.relationId ?? null, d.side ?? null, pos++],
    );
  }
}

export async function nextPosition(db: Db, appId: string) {
  const r = await db.query<{ n: number }>('select coalesce(max(position) + 1, 0)::int as n from fields where app_id = $1', [appId]);
  return r.rows[0].n;
}

export const fieldJson = (f: FieldRow) => ({
  name: f.name, label: f.label, kind: f.kind, options: f.options ?? undefined, required: f.required, hidden: f.hidden, showTab: f.show_tab,
  system: f.system, auto: f.auto, relationId: f.relation_id ?? undefined, side: f.side ?? undefined, position: f.position,
});
export const appJson = (a: AppRow) => ({
  id: a.id, name: a.name, type: a.type, icon: a.icon, comments: a.comments, active: a.active, isSystem: a.is_system,
  backing: a.backing, sortField: a.sort_field, sortOrder: a.sort_order, searchFields: a.search_fields,
});
export const relationJson = (r: RelationRow) => ({ id: r.id, appA: r.app_a, appB: r.app_b, type: r.type, nameA: r.name_a, nameB: r.name_b });

/** Bên `side` của một bản ghi có thể liên kết nhiều bản ghi bên kia không? */
export const isMany = (type: RelationRow['type'], side: 'a' | 'b') => (side === 'a' ? type === '1-n' : type === 'n-1');

export async function audit(db: Db, userId: string | null, action: string, entity: string, entityId: string | null, detail?: unknown) {
  await db.query('insert into audit_log (user_id, action, entity, entity_id, detail) values ($1,$2,$3,$4,$5)', [userId, action, entity, entityId, detail ? JSON.stringify(detail) : null]);
}
