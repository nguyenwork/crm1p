// App tùy chỉnh: người quản trị tạo app, chọn loại, thêm trường, sắp xếp layout (Cài đặt → Quản lý app).
// Khai báo được lưu dạng dữ liệu (CustomApp) và được chuyển thành AppDef để dùng chung khung danh sách/chi tiết theo loại.
import { parseDay } from '../dates';
import type { IconName } from '../components/Icon';
import type { AppDef, AppType } from './types';

export type CustomAppType = Exclude<AppType, 'setting'>;

export const CUSTOM_APP_TYPES: { key: CustomAppType; label: string; hint: string }[] = [
  { key: 'profile', label: 'Hồ sơ', hint: 'Người, tổ chức: avatar, Gọi/Email' },
  { key: 'workItem', label: 'Phiếu việc', hint: 'Việc cần xử lý: trạng thái, người xử lý' },
  { key: 'record', label: 'Chứng từ', hint: 'Giấy tờ, hợp đồng: ngày hiệu lực, tệp' },
  { key: 'catalog', label: 'Danh mục', hint: 'Dữ liệu dùng chung: tên và mô tả' },
];
export const typeLabel = (t: AppType) => CUSTOM_APP_TYPES.find((x) => x.key === t)?.label ?? (t === 'setting' ? 'Cài đặt' : t);

export type FieldKind = 'text' | 'longtext' | 'number' | 'date' | 'phone' | 'email' | 'select' | 'department' | 'datetime' | 'user';
/** Kiểu trường mà quản trị viên được chọn khi thêm trường (department/datetime/user là kiểu hệ thống). */
export const FIELD_KINDS: { key: FieldKind; label: string }[] = [
  { key: 'text', label: 'Văn bản ngắn' },
  { key: 'longtext', label: 'Văn bản dài' },
  { key: 'number', label: 'Số' },
  { key: 'date', label: 'Ngày' },
  { key: 'phone', label: 'Điện thoại' },
  { key: 'email', label: 'Email' },
  { key: 'select', label: 'Danh sách chọn' },
];
export const kindLabel = (k: FieldKind) =>
  FIELD_KINDS.find((x) => x.key === k)?.label ?? (k === 'department' ? 'Bộ phận' : k === 'datetime' ? 'Ngày giờ' : 'Người dùng');

export type CustomField = {
  id: string;
  label: string;
  kind: FieldKind;
  options?: string[];
  required?: boolean;
  /** Trường mặc định của hệ thống: không xóa được, chỉ đổi vị trí. */
  system?: boolean;
  /** Trường tự điền (ngày tạo, chỉnh sửa lúc...): không nhập tay. */
  auto?: boolean;
};

export type CustomApp = {
  id: string;
  name: string;
  type: CustomAppType;
  icon: IconName;
  comments: boolean;
  active: boolean;
  sortFieldId: string;
  sortOrder: 'desc' | 'asc';
  searchFieldIds: string[];
  /** Thứ tự mảng = thứ tự hiển thị ở khung trường của màn chi tiết. */
  fields: CustomField[];
};

export type CustomRecord = {
  id: string;
  appId: string;
  values: Record<string, string>;
  createdAt: string; // ISO
  createdBy: string;
  updatedAt: string;
  updatedBy: string;
};

export const SORT_ORDERS: { key: 'desc' | 'asc'; label: string }[] = [
  { key: 'desc', label: 'Giảm dần (mới nhất trước)' },
  { key: 'asc', label: 'Tăng dần (cũ nhất trước)' },
];

export const WORK_STATUSES = ['Mới', 'Đang xử lý', 'Hoàn thành', 'Đã hủy'];

/** Icon cho phép chọn khi tạo app. */
export const APP_ICONS: IconName[] = ['document', 'case', 'task', 'users', 'building', 'headset', 'shield', 'phone', 'mail', 'calendar', 'clock', 'bell'];

const SYSTEM: Record<string, CustomField> = {
  name: { id: 'name', label: 'Tên', kind: 'text', required: true, system: true },
  department: { id: 'department', label: 'Bộ phận', kind: 'department', system: true },
  note: { id: 'note', label: 'Ghi chú', kind: 'longtext', system: true },
  createdAt: { id: 'createdAt', label: 'Ngày tạo', kind: 'datetime', system: true, auto: true },
  createdBy: { id: 'createdBy', label: 'Tạo bởi', kind: 'user', system: true, auto: true },
  updatedAt: { id: 'updatedAt', label: 'Chỉnh sửa lúc', kind: 'datetime', system: true, auto: true },
  updatedBy: { id: 'updatedBy', label: 'Chỉnh sửa bởi', kind: 'user', system: true, auto: true },
  status: { id: 'status', label: 'Trạng thái', kind: 'select', options: WORK_STATUSES, required: true, system: true },
  assignee: { id: 'assignee', label: 'Người xử lý', kind: 'user', system: true },
};

/** Trường mặc định khi tạo app: Tên, Bộ phận, Ghi chú, Ngày tạo, Tạo bởi, Chỉnh sửa lúc, Chỉnh sửa bởi (+ Trạng thái, Người xử lý cho Phiếu việc). */
export function defaultFields(type: CustomAppType): CustomField[] {
  const ids = type === 'workItem'
    ? ['name', 'status', 'assignee', 'department', 'note', 'createdAt', 'createdBy', 'updatedAt', 'updatedBy']
    : ['name', 'department', 'note', 'createdAt', 'createdBy', 'updatedAt', 'updatedBy'];
  return ids.map((id) => ({ ...SYSTEM[id], options: SYSTEM[id].options ? [...SYSTEM[id].options!] : undefined }));
}

/** Trường nằm ở khung đầu của màn chi tiết (không nằm trong khung trường, không đổi vị trí được). */
export const headerFieldIds = (type: CustomAppType) =>
  type === 'workItem' ? ['name', 'status', 'assignee', 'createdAt', 'createdBy'] : ['name'];

export const isSortable = (f: CustomField) => f.kind === 'date' || f.kind === 'datetime';
export const isSearchable = (f: CustomField) => !f.auto && f.kind !== 'department';

export const pad = (n: number) => String(n).padStart(2, '0');
export const fmtStamp = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${pad(d.getHours())}:${pad(d.getMinutes())} · ${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`;
};

export function rawValue(rec: CustomRecord, f: CustomField): string {
  if (f.id === 'createdAt') return rec.createdAt;
  if (f.id === 'createdBy') return rec.createdBy;
  if (f.id === 'updatedAt') return rec.updatedAt;
  if (f.id === 'updatedBy') return rec.updatedBy;
  return rec.values[f.id] ?? '';
}

export function displayValue(rec: CustomRecord, f: CustomField, departmentName: (id: string) => string): string {
  const v = rawValue(rec, f);
  if (f.kind === 'datetime') return fmtStamp(v);
  if (f.kind === 'department') return v ? departmentName(v) : '';
  if (f.kind === 'number') return v.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return v;
}

export function sortKey(rec: CustomRecord, f: CustomField | undefined): number {
  if (!f) return 0;
  const v = rawValue(rec, f);
  if (f.kind === 'datetime') return Date.parse(v) || 0;
  if (f.kind === 'date') return parseDay(v)?.getTime() ?? 0;
  return 0;
}

export const slugify = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'app';

/** Chuyển app tùy chỉnh thành AppDef để dùng chung khung theo loại. */
export function toAppDef(a: CustomApp): AppDef {
  const kinds = new Set(a.fields.map((f) => f.kind));
  const searchLabels = a.fields.filter((f) => a.searchFieldIds.includes(f.id)).map((f) => f.label.toLowerCase());
  return {
    id: `custom-${a.id}`,
    type: a.type,
    label: a.name,
    route: `/apps/${a.id}`,
    titleField: 'name',
    contact: (a.type === 'profile' || a.type === 'workItem') && (kinds.has('phone') || kinds.has('email')),
    comments: a.comments,
    create: true,
    list: {
      unit: 'bản ghi',
      searchPlaceholder: searchLabels.length ? `Tìm theo ${searchLabels.join(', ')}` : 'Tìm kiếm',
      emptyText: 'Chưa có bản ghi nào.',
      addLabel: `Thêm ${a.name.toLowerCase()}`,
      quickLabel: a.type === 'workItem' ? 'Trạng thái' : undefined,
    },
  };
}
