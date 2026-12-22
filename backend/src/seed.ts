// Dữ liệu khởi tạo, chạy lại nhiều lần vẫn an toàn: app hệ thống + tài khoản quản trị đầu tiên.
import { hash } from '@node-rs/argon2';
import type { Db } from './db.js';
import { insertFields, type FieldDef } from './lib/meta.js';

const t = (name: string, label: string, extra: Partial<FieldDef> = {}): FieldDef => ({ name, label, kind: 'text', ...extra });
const audit4: FieldDef[] = [
  { name: 'createdAt', label: 'Ngày tạo', kind: 'datetime', auto: true },
  { name: 'createdBy', label: 'Tạo bởi', kind: 'user', auto: true },
  { name: 'updatedAt', label: 'Chỉnh sửa lúc', kind: 'datetime', auto: true },
  { name: 'updatedBy', label: 'Chỉnh sửa bởi', kind: 'user', auto: true },
];

type SystemApp = { id: string; name: string; type: string; icon: string; comments: boolean; backing: 'table' | 'records' | 'external'; sortField: string; sortOrder: 'asc' | 'desc'; search: string[]; fields: FieldDef[] };

/** Khớp các app hệ thống của crm1p (src/apps/registry.ts, src/apps/systemFields.ts). */
export const SYSTEM_APPS: SystemApp[] = [
  {
    id: 'customers', name: 'Khách hàng', type: 'profile', icon: 'users', comments: false, backing: 'external', sortField: 'createdAt', sortOrder: 'desc', search: ['name', 'phone', 'cif'],
    fields: [
      t('name', 'Tên khách hàng', { required: true }),
      { name: 'customer_type', label: 'Loại khách hàng', kind: 'select', options: ['Cá nhân', 'Doanh nghiệp'] },
      { name: 'phone', label: 'Số điện thoại', kind: 'phone' },
      { name: 'email', label: 'Email', kind: 'email' },
      t('cif', 'CIF'),
      { name: 'department', label: 'Bộ phận', kind: 'department' },
      { name: 'note', label: 'Ghi chú', kind: 'longtext' },
      ...audit4,
    ],
  },
  {
    id: 'cases', name: 'Case', type: 'workItem', icon: 'case', comments: true, backing: 'external', sortField: 'createdAt', sortOrder: 'desc', search: ['name'],
    fields: [
      t('name', 'Tên case', { required: true }),
      { name: 'status', label: 'Trạng thái', kind: 'select', options: ['Mới', 'Đang xử lý', 'Hoàn thành', 'Đã hủy'], required: true },
      { name: 'assignee', label: 'Người xử lý', kind: 'user' },
      { name: 'priority', label: 'Mức ưu tiên', kind: 'select', options: ['Thấp', 'Trung bình', 'Cao', 'Khẩn'] },
      { name: 'department', label: 'Bộ phận', kind: 'department' },
      { name: 'note', label: 'Ghi chú', kind: 'longtext' },
      ...audit4,
    ],
  },
  {
    id: 'tasks', name: 'Task', type: 'workItem', icon: 'task', comments: true, backing: 'external', sortField: 'createdAt', sortOrder: 'desc', search: ['name'],
    fields: [
      t('name', 'Tên task', { required: true }),
      { name: 'status', label: 'Trạng thái', kind: 'select', options: ['Mới', 'Đang xử lý', 'Hoàn thành', 'Đã hủy'], required: true },
      { name: 'assignee', label: 'Người xử lý', kind: 'user' },
      { name: 'task_type', label: 'Loại', kind: 'select', options: ['Gọi', 'Email', 'Họp', 'Khác'] },
      { name: 'due_date', label: 'Hạn xử lý', kind: 'date' },
      { name: 'department', label: 'Bộ phận', kind: 'department' },
      { name: 'note', label: 'Ghi chú', kind: 'longtext' },
      ...audit4,
    ],
  },
  {
    id: 'documents', name: 'Tài liệu', type: 'record', icon: 'document', comments: false, backing: 'external', sortField: 'createdAt', sortOrder: 'desc', search: ['name', 'code'],
    fields: [
      t('name', 'Tên tài liệu', { required: true }),
      t('code', 'Mã tài liệu'),
      { name: 'issued_date', label: 'Ngày ban hành', kind: 'date' },
      { name: 'department', label: 'Bộ phận', kind: 'department' },
      { name: 'note', label: 'Ghi chú', kind: 'longtext' },
      ...audit4,
    ],
  },
  { id: 'users', name: 'Người dùng', type: 'profile', icon: 'user', comments: false, backing: 'table', sortField: 'name', sortOrder: 'asc', search: ['name'], fields: [t('name', 'Họ tên', { required: true }), { name: 'email', label: 'Email', kind: 'email' }, { name: 'phone', label: 'Số điện thoại', kind: 'phone' }] },
  { id: 'departments', name: 'Bộ phận', type: 'catalog', icon: 'building', comments: false, backing: 'table', sortField: 'name', sortOrder: 'asc', search: ['name'], fields: [t('name', 'Tên bộ phận', { required: true }), { name: 'description', label: 'Mô tả', kind: 'longtext' }] },
];

export async function seed(db: Db, env: Record<string, string | undefined> = process.env) {
  await db.tx(async (tx) => {
    for (const a of SYSTEM_APPS) {
      if ((await tx.query('select 1 from apps where id = $1', [a.id])).rows.length) continue;
      // sort_field của app bảng riêng là cột name, không phải trường ngày: bỏ qua kiểm tra ở đây vì chỉ route /apps kiểm tra.
      await tx.query('insert into apps (id, name, type, icon, comments, is_system, backing, sort_field, sort_order, search_fields) values ($1,$2,$3,$4,$5,true,$6,$7,$8,$9)',
        [a.id, a.name, a.type, a.icon, a.comments, a.backing, a.sortField, a.sortOrder, a.search]);
      await insertFields(tx, a.id, a.fields.map((f) => ({ ...f, system: true })));
    }
    const hasUser = (await tx.query('select 1 from users limit 1')).rows.length > 0;
    const username = env.ADMIN_USERNAME;
    const password = env.ADMIN_PASSWORD;
    if (!hasUser && username && password) {
      if (password.length < 8) throw new Error('ADMIN_PASSWORD tối thiểu 8 ký tự.');
      await tx.query('insert into users (name, email, username, password_hash, access) values ($1,$2,$3,$4,$5)',
        [env.ADMIN_NAME || 'Quản trị viên', (env.ADMIN_EMAIL || `${username}@example.com`).toLowerCase(), username, await hash(password), 'Quản trị viên']);
    }
  });
}
