import type { FastifyInstance } from 'fastify';
import { authenticate } from '../build.js';
import { HttpError } from '../lib/errors.js';

type RcRoom = {
  _id: string; fname?: string; ts?: string; lm?: string; departmentId?: string;
  v?: { _id?: string; username?: string; name?: string; phone?: { phoneNumber?: string }[] | string; visitorEmails?: { address?: string }[] };
};
export type OpenChat = { id: string; visitorName: string; phone: string; email: string; startedAt: string; lastMessageAt: string };

/**
 * Tích hợp Rocket.Chat Omnichannel. App không bao giờ giữ token quản trị: backend dùng token của một tài khoản
 * quản trị Rocket.Chat để (1) cấp token đăng nhập một lần cho đúng người dùng, (2) đọc các cuộc chat đang mở của họ.
 * Người dùng CRM khớp người dùng Rocket.Chat theo cùng username.
 */
export async function chatRoutes(app: FastifyInstance) {
  const rc = () => {
    const c = app.config.rocketchat;
    if (!c.url || !c.adminUserId || !c.adminToken) throw new HttpError(503, 'Chưa cấu hình kết nối Rocket.Chat.', 'chat_not_configured');
    return c;
  };
  const call = async <T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> => {
    const c = rc();
    let res: Response;
    try {
      res = await app.fetchFn(`${c.url}/api/v1/${path}`, {
        method: init.method ?? 'GET',
        headers: { 'X-User-Id': c.adminUserId, 'X-Auth-Token': c.adminToken, 'Content-Type': 'application/json' },
        body: init.body ? JSON.stringify(init.body) : undefined,
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw new HttpError(502, 'Không kết nối được máy chủ Rocket.Chat.', 'chat_unreachable');
    }
    if (!res.ok) throw new HttpError(502, `Rocket.Chat từ chối yêu cầu (${res.status}). Kiểm tra token quản trị và quyền của tài khoản.`, 'chat_rejected');
    return (await res.json()) as T;
  };

  const username = async (userId: string) => {
    const r = await app.db.query<{ username: string }>('select username from users where id = $1', [userId]);
    return r.rows[0]?.username ?? '';
  };
  const rcUserIds = new Map<string, string>();
  const rcUserId = async (name: string) => {
    const cached = rcUserIds.get(name);
    if (cached) return cached;
    const r = await call<{ user?: { _id: string } }>(`users.info?username=${encodeURIComponent(name)}`);
    if (!r.user?._id) throw new HttpError(404, `Không có người dùng "${name}" trên Rocket.Chat. Username CRM và Rocket.Chat phải giống nhau.`, 'chat_user_missing');
    rcUserIds.set(name, r.user._id);
    return r.user._id;
  };

  /** Cấp token đăng nhập Rocket.Chat cho người dùng hiện tại để WebView tự đăng nhập. */
  app.get('/chat/session', { preHandler: authenticate }, async (req) => {
    const c = rc();
    const name = await username(req.authUser.id);
    const r = await call<{ data?: { userId: string; authToken: string } }>('users.createToken', { method: 'POST', body: { username: name } });
    if (!r.data?.authToken) throw new HttpError(502, 'Rocket.Chat không cấp được token đăng nhập.', 'chat_rejected');
    return { url: c.url, userId: r.data.userId, authToken: r.data.authToken };
  });

  const cache = new Map<string, { at: number; value: { total: number; items: OpenChat[] } }>();
  /** Các cuộc chat Omnichannel đang mở và đang được người dùng hiện tại phụ trách. */
  app.get('/chat/open', { preHandler: authenticate }, async (req) => {
    rc();
    const hit = cache.get(req.authUser.id);
    if (hit && Date.now() - hit.at < 10_000) return hit.value;
    const id = await rcUserId(await username(req.authUser.id));
    const r = await call<{ rooms?: RcRoom[]; total?: number }>(`livechat/rooms?open=true&count=50&agents[]=${encodeURIComponent(id)}`);
    const items: OpenChat[] = (r.rooms ?? []).map((room) => ({
      id: room._id,
      visitorName: room.fname || room.v?.name || room.v?.username || 'Khách',
      phone: (Array.isArray(room.v?.phone) ? room.v?.phone[0]?.phoneNumber : room.v?.phone) ?? '',
      email: room.v?.visitorEmails?.[0]?.address ?? '',
      startedAt: room.ts ?? '',
      lastMessageAt: room.lm ?? room.ts ?? '',
    }));
    const value = { total: r.total ?? items.length, items };
    cache.set(req.authUser.id, { at: Date.now(), value });
    return value;
  });
}
