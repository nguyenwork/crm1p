import type { AppDef } from './types';

export const APPS = {
  customers: { id: 'customers', type: 'profile', label: 'Khách hàng', route: '/customers', titleField: 'name', idField: 'cif', contact: true, comments: true, relations: ['cases', 'tasks', 'documents'], create: true, list: { unit: 'khách hàng', searchPlaceholder: 'Tìm tên, số điện thoại, email', emptyText: 'Không có khách hàng nào phù hợp.', addLabel: 'Thêm khách hàng', quickLabel: 'Case' } },
  users: { id: 'users', type: 'profile', label: 'Người dùng', route: '/users', titleField: 'name', idField: 'username', contact: true, comments: false, relations: ['departments'], create: true, list: { unit: 'người dùng', searchPlaceholder: 'Tìm tên, email, chức vụ, bộ phận', emptyText: 'Không tìm thấy người dùng nào.', addLabel: 'Thêm người dùng', quickLabel: 'Hoạt động' } },
  cases: { id: 'cases', type: 'workItem', label: 'Case', route: '/cases', titleField: 'title', idField: 'num', contact: true, comments: true, relations: ['customers', 'departments', 'tasks'], create: true, list: { unit: 'case', searchPlaceholder: 'Tìm tên case, khách hàng, số case', emptyText: 'Không có case nào phù hợp.', addLabel: 'Tạo case mới', quickLabel: 'Trạng thái' } },
  tasks: { id: 'tasks', type: 'workItem', label: 'Task', route: '/tasks', titleField: 'title', contact: true, comments: true, relations: ['cases', 'customers'], create: true, list: { unit: 'task', searchPlaceholder: 'Tìm tên task, case, khách hàng', emptyText: 'Không có task nào phù hợp.', addLabel: 'Tạo task mới', quickLabel: 'Trạng thái' } },
  documents: { id: 'documents', type: 'record', label: 'Giấy tờ', route: '/documents', titleField: 'documentType', idField: 'number', contact: false, comments: false, relations: ['customers'], create: true, list: { unit: 'bản ghi', searchPlaceholder: 'Tìm khách hàng, số giấy tờ', emptyText: 'Chưa có giấy tờ phù hợp.', addLabel: 'Thêm giấy tờ', quickLabel: 'Trạng thái' } },
  departments: { id: 'departments', type: 'catalog', label: 'Bộ phận', route: '/departments', titleField: 'name', contact: false, comments: false, relations: ['users', 'cases'], create: true, list: { unit: 'bộ phận', searchPlaceholder: 'Tìm tên hoặc mô tả bộ phận', emptyText: 'Không tìm thấy bộ phận nào.', addLabel: 'Thêm bộ phận' } },
} as const satisfies Record<string, AppDef>;

export type AppId = keyof typeof APPS;
export const getApp = (id: AppId): AppDef => APPS[id];
