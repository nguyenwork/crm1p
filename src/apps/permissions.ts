import { getApp, type AppId } from './registry';

// Chỗ duy nhất quyết định người dùng được làm gì với một app.
// Hiện mới đọc từ khai báo; khi có phân quyền thì thay phần thân các hàm này.
export const canCreate = (app: AppId) => getApp(app).create;
export const canEdit = (_app: AppId) => true;
export const canDelete = (_app: AppId) => true;
