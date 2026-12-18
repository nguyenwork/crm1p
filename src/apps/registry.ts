import type { AppDef } from './types';

export const APPS = {
  customers: { id: 'customers', type: 'profile', label: 'Khách hàng', route: '/customers', titleField: 'name', idField: 'cif', contact: true, comments: true, relations: ['cases', 'tasks', 'documents'], create: true },
  users: { id: 'users', type: 'profile', label: 'Người dùng', route: '/users', titleField: 'name', idField: 'username', contact: true, comments: false, relations: ['departments'], create: true },
  cases: { id: 'cases', type: 'workItem', label: 'Case', route: '/cases', titleField: 'title', idField: 'num', contact: true, comments: true, relations: ['customers', 'departments', 'tasks'], create: true },
  tasks: { id: 'tasks', type: 'workItem', label: 'Task', route: '/tasks', titleField: 'title', contact: true, comments: true, relations: ['cases', 'customers'], create: true },
  documents: { id: 'documents', type: 'record', label: 'Giấy tờ', route: '/documents', titleField: 'documentType', idField: 'number', contact: false, comments: false, relations: ['customers'], create: true },
  departments: { id: 'departments', type: 'catalog', label: 'Bộ phận', route: '/departments', titleField: 'name', contact: false, comments: false, relations: ['users', 'cases'], create: true },
} as const satisfies Record<string, AppDef>;

export type AppId = keyof typeof APPS;
export const getApp = (id: AppId): AppDef => APPS[id];
