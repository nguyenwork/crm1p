// Client gọi backend (backend/). Chỉ bật khi đặt EXPO_PUBLIC_API_URL; không đặt thì app chạy bằng dữ liệu mẫu.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/+$/, '');
export const API_ENABLED = API_URL !== '';

export class ApiError extends Error {
  constructor(public status: number, message: string) { super(message); }
}

type Tokens = { accessToken: string; refreshToken: string };
const KEY = 'crm1p.session';
let sessionVersion = 0;
let tokens: Tokens | null = null;
let onExpired: (() => void) | null = null;

// Token lưu trong bộ nhớ; trên web giữ thêm ở localStorage để tải lại trang không phải đăng nhập lại.
const store = {
  get: () => { try { return typeof localStorage !== 'undefined' ? localStorage.getItem(KEY) : null; } catch { return null; } },
  set: (v: string | null) => { try { if (typeof localStorage !== 'undefined') v ? localStorage.setItem(KEY, v) : localStorage.removeItem(KEY); } catch { /* bỏ qua */ } },
};

export const setSessionExpiredHandler = (fn: (() => void) | null) => { onExpired = fn; };
export const hasSession = () => tokens !== null;
export function restoreSession(): boolean {
  if (tokens) return true;
  const raw = store.get();
  if (!raw) return false;
  try { tokens = JSON.parse(raw) as Tokens; return true; } catch { return false; }
}
export function clearSession() { sessionVersion++; tokens = null; store.set(null); }
function saveTokens(t: Tokens) { tokens = t; store.set(JSON.stringify(t)); }

async function raw(method: string, path: string, body: unknown, auth: boolean): Promise<Response> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['content-type'] = 'application/json';
  if (auth && tokens) headers.authorization = `Bearer ${tokens.accessToken}`;
  try {
    return await fetch(`${API_URL}/api/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'Không kết nối được máy chủ. Kiểm tra mạng hoặc địa chỉ API.');
  }
}

let refreshing: Promise<boolean> | null = null;
function refresh(): Promise<boolean> {
  if (!tokens) return Promise.resolve(false);
  const version = sessionVersion;
  refreshing ??= (async () => {
    const res = await raw('POST', '/auth/refresh', { refreshToken: tokens!.refreshToken }, false).catch(() => null);
    if (version !== sessionVersion) return false;
    if (!res || !res.ok) { clearSession(); return false; }
    const t = (await res.json()) as Tokens;
    if (version !== sessionVersion) return false;
    saveTokens({ accessToken: t.accessToken, refreshToken: t.refreshToken });
    return true;
  })().finally(() => { refreshing = null; });
  return refreshing;
}

export async function api<T = unknown>(method: string, path: string, body?: unknown): Promise<T> {
  const version = sessionVersion;
  let res = await raw(method, path, body, true);
  if (res.status === 401 && tokens && version === sessionVersion && (await refresh()) && version === sessionVersion) res = await raw(method, path, body, true);
  if (res.status === 401 && !tokens) onExpired?.();
  if (!res.ok) {
    const data = await res.json().catch(() => null) as { message?: string } | null;
    throw new ApiError(res.status, data?.message ?? `Lỗi ${res.status}`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

export type ApiUser = { id: string; name: string; email: string; phone: string; position: string; username: string; access: 'Quản trị viên' | 'Quản lý' | 'Nhân viên' | 'Chỉ xem'; active: boolean; departmentIds: string[] };

export async function apiLogin(username: string, password: string): Promise<ApiUser> {
  const res = await raw('POST', '/auth/login', { username, password }, false);
  const data = await res.json().catch(() => null) as (Tokens & { user: ApiUser; message?: string }) | null;
  if (!res.ok || !data) throw new ApiError(res.status, data?.message ?? 'Đăng nhập không thành công.');
  sessionVersion++;
  saveTokens({ accessToken: data.accessToken, refreshToken: data.refreshToken });
  return data.user;
}

export async function apiLogout() {
  const t = tokens;
  clearSession();
  if (t) await raw('POST', '/auth/logout', { refreshToken: t.refreshToken }, false).catch(() => undefined);
}

/** Mã bản ghi: 15 ký tự chữ thường và số, hiện trên URL. */
export function newId(): string {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz';
  return Array.from({ length: 15 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

/** uuid v4 để app tự đặt id cho bản ghi/quan hệ mới (backend nhận id này). */
export function uuid(): string {
  const b = Array.from({ length: 16 }, () => Math.floor(Math.random() * 256));
  b[6] = (b[6] & 0x0f) | 0x40; b[8] = (b[8] & 0x3f) | 0x80;
  const h = b.map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
