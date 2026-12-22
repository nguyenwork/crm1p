// Chuyển đổi giữa dữ liệu backend và mô hình của app (ngày dd/mm/yyyy ↔ ISO, tên người dùng ↔ id, số ↔ chuỗi).
import type { CustomApp, CustomField, CustomRecord, CustomRelation } from '../apps/custom';
import type { User, Department } from '../data/mock';
import type { ApiUser } from './client';

export type ApiField = { name: string; label: string; kind: CustomField['kind']; options?: string[]; required: boolean; hidden: boolean; showTab?: boolean; system: boolean; auto: boolean; relationId?: string; side?: 'a' | 'b' };
export type ApiApp = { id: string; name: string; type: CustomApp['type'] | 'setting'; icon: string; comments: boolean; active: boolean; isSystem: boolean; backing: 'table' | 'records'; sortField: string; sortOrder: 'asc' | 'desc'; searchFields: string[]; fields: ApiField[] };
export type ApiRelation = { id: string; appA: string; appB: string; type: CustomRelation['type']; nameA: string; nameB: string };
export type ApiRecord = { id: string; createdAt: string; createdBy: string | null; updatedAt: string; updatedBy: string | null; [k: string]: unknown };

export const fromApiField = (f: ApiField): CustomField => ({
  id: f.name, label: f.label, kind: f.kind, options: f.options, required: f.required || undefined, hidden: f.hidden || undefined, showTab: f.showTab || undefined,
  system: f.system || undefined, auto: f.auto || undefined, relationId: f.relationId, side: f.side,
});

export const fromApiApp = (a: ApiApp): CustomApp => ({
  id: a.id, name: a.name, type: a.type as CustomApp['type'], icon: a.icon as CustomApp['icon'], comments: a.comments, active: a.active,
  sortFieldId: a.sortField, sortOrder: a.sortOrder, searchFieldIds: a.searchFields, fields: a.fields.map(fromApiField),
});

export const fromApiUser = (u: ApiUser): User => ({ ...u, password: '' });
export const fromApiDepartment = (d: { id: string; name: string; description: string }): Department => ({ id: d.id, name: d.name, description: d.description });

const pad = (n: number) => String(n).padStart(2, '0');
export const dayToIso = (v: string) => { const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(v); return m ? `${m[3]}-${pad(+m[2])}-${pad(+m[1])}` : v; };
export const isoToDay = (v: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v); return m ? `${m[3]}/${m[2]}/${m[1]}` : v; };

type Lookup = { userName: (id: string) => string; userId: (name: string) => string | undefined };

/** Bản ghi backend → CustomRecord. Trường quan hệ không nằm trong values (nằm ở relationLinks). */
export function fromApiRecord(appId: string, r: ApiRecord, fields: CustomField[], lk: Lookup): CustomRecord {
  const values: Record<string, string> = {};
  for (const f of fields) {
    if (f.kind === 'relation' || f.auto) continue;
    const v = r[f.id];
    if (v === undefined || v === null) continue;
    values[f.id] = f.kind === 'date' ? isoToDay(String(v)) : f.kind === 'user' ? lk.userName(String(v)) : String(v);
  }
  return { id: r.id, appId, values, createdAt: r.createdAt, createdBy: r.createdBy ? lk.userName(r.createdBy) : '', updatedAt: r.updatedAt, updatedBy: r.updatedBy ? lk.userName(r.updatedBy) : '' };
}

/** values của app → payload backend. Giá trị rỗng gửi null để xóa. */
export function toApiValues(values: Record<string, string>, fields: CustomField[], lk: Lookup): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const f of fields) {
    if (f.kind === 'relation' || f.auto) continue;
    const v = (values[f.id] ?? '').trim();
    if (v === '') { out[f.id] = null; continue; }
    out[f.id] = f.kind === 'date' ? dayToIso(v) : f.kind === 'user' ? (lk.userId(v) ?? null) : f.kind === 'number' ? Number(v.replace(/\./g, '').replace(',', '.')) : v;
  }
  return out;
}
