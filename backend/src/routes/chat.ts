import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { authenticate, requireWrite } from '../build.js';
import { forbidden, HttpError } from '../lib/errors.js';

type RcRoom = {
  servedBy?: { _id: string };
  _id: string;
  fname?: string;
  ts?: string;
  lm?: string;
  departmentId?: string;
  v?: {
    _id?: string;
    username?: string;
    name?: string;
    phone?: { phoneNumber?: string }[] | string;
    visitorEmails?: { address?: string }[];
  };
};
export type OpenChat = {
  id: string;
  visitorName: string;
  phone: string;
  email: string;
  startedAt: string;
  lastMessageAt: string;
};

/**
 * Tích hợp Rocket.Chat Omnichannel. App không bao giờ giữ token quản trị: backend dùng token của một tài khoản
 * quản trị Rocket.Chat để (1) cấp token đăng nhập một lần cho đúng người dùng, (2) đọc các cuộc chat đang mở của họ.
 * Người dùng CRM khớp người dùng Rocket.Chat theo cùng username.
 */
export async function chatRoutes(app: FastifyInstance) {
  const rc = () => {
    const c = app.config.rocketchat;
    if (!c.url || !c.adminUserId || !c.adminToken)
      throw new HttpError(503, 'Chưa cấu hình kết nối Rocket.Chat.', 'chat_not_configured');
    return c;
  };
  const call = async <T>(path: string, init: { method?: string; body?: unknown; agent?: Agent } = {}): Promise<T> => {
    const c = rc();
    let res: Response;
    try {
      res = await app.fetchFn(`${c.url}/api/v1/${path}`, {
        method: init.method ?? 'GET',
        headers: {
          'X-User-Id': init.agent?.userId ?? c.adminUserId,
          'X-Auth-Token': init.agent?.authToken ?? c.adminToken,
          'Content-Type': 'application/json',
        },
        body: init.body ? JSON.stringify(init.body) : undefined,
        signal: AbortSignal.timeout(8000),
      });
    } catch {
      throw new HttpError(502, 'Không kết nối được máy chủ Rocket.Chat.', 'chat_unreachable');
    }
    if (!res.ok)
      throw new HttpError(
        502,
        `Rocket.Chat từ chối yêu cầu (${res.status}). Kiểm tra token quản trị và quyền của tài khoản.`,
        'chat_rejected',
      );
    const result = res.status === 204 ? {} : await res.json();
    if ((result as { success?: boolean }).success === false) throw new HttpError(502, 'Rocket.Chat chưa xác nhận thao tác.');
    return result as T;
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
    if (!r.user?._id)
      throw new HttpError(
        404,
        `Không có người dùng "${name}" trên Rocket.Chat. Username CRM và Rocket.Chat phải giống nhau.`,
        'chat_user_missing',
      );
    rcUserIds.set(name, r.user._id);
    return r.user._id;
  };

  /** Cấp token đăng nhập Rocket.Chat cho người dùng hiện tại để WebView tự đăng nhập. */
  app.get('/chat/session', { preHandler: authenticate }, async (req) => {
    const c = rc();
    const name = await username(req.authUser.id);
    const r = await call<{ data?: { userId: string; authToken: string } }>('users.createToken', {
      method: 'POST',
      body: { username: name },
    });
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
    const r = await call<{ rooms?: RcRoom[]; total?: number }>(
      `livechat/rooms?open=true&count=50&agents[]=${encodeURIComponent(id)}`,
    );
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
  // Chỉ dùng phiên agent cho hàng chờ, lịch sử và mọi thao tác thay đổi chat.
  type Agent = { userId: string; authToken: string };
  const agents = new Map<string, { expires: number; agent: Agent }>();
  async function agentFor(userId: string) {
    const name = await username(userId);
    const cached = agents.get(userId);
    if (cached && cached.expires > Date.now() && cached.agent.userId === (await rcUserId(name))) return cached.agent;
    const result = await call<{ data: Agent }>('users.createToken', { method: 'POST', body: { username: name } });
    if (!result.data?.authToken || result.data.userId !== (await rcUserId(name))) throw forbidden();
    agents.set(userId, { agent: result.data, expires: Date.now() + 900000 });
    return result.data;
  }

  app.get('/chat/inbox', { preHandler: authenticate }, async (req) => {
    const user = req.authUser;
    const agent = await agentFor(user.id);
    const rooms = async (open: boolean) => {
      const result = await call<{ rooms: RcRoom[] }>(
        `livechat/rooms?open=${open}&count=50&agents[]=${encodeURIComponent(agent.userId)}`,
      );
      return result.rooms
        .filter((r) => r.servedBy?._id === agent.userId)
        .map((r) => ({
          id: 'rc_' + r._id,
          visitorName: r.fname || r.v?.name || 'Khách',
          email: r.v?.visitorEmails?.[0]?.address ?? '',
          phone: (Array.isArray(r.v?.phone) ? r.v.phone[0]?.phoneNumber : r.v?.phone) ?? '',
          agent: user.name,
          agentId: user.id,
          status: open ? 'Đang mở' : 'Đã đóng',
          department: r.departmentId ?? '',
          startedAt: r.ts,
          unread: 0,
          messages: [],
        }));
    };
    const [open, closed, queue, subscriptions] = await Promise.all([
      rooms(true),
      rooms(false),
      call<{ inquiries: { _id: string; rid: string; name?: string; ts: string; department?: string }[] }>(
        'livechat/inquiries.queuedForUser?count=50',
        { agent },
      ),
      call<{ update: { rid: string; unread: number }[] }>('subscriptions.get', { agent }),
    ]);
    const unread = new Map(subscriptions.update.map((s) => ['rc_' + s.rid, s.unread]));
    const assigned = [...open, ...closed];
    for (const room of assigned) room.unread = unread.get(room.id) ?? 0;
    await app.db.tx(async (tx) => {
      for (const room of assigned) {
        await tx.query(
          `insert into records(id,app_id,data,created_by,updated_by)
          values($1,'chats',jsonb_build_object('assignee',$2::text),$2,$2)
          on conflict(id) do update set data=excluded.data, updated_by=$2,updated_at=now()
          where records.app_id='chats' and records.data is distinct from excluded.data`,
          [room.id, user.id],
        );
      }
    });
    return {
      items: [
        ...assigned,
        ...queue.inquiries.map((q) => ({
          id: 'rc_' + q.rid,
          inquiryId: q._id,
          visitorName: q.name || 'Khách',
          phone: '',
          email: '',
          agent: '',
          department: q.department ?? '',
          status: 'Hàng chờ',
          startedAt: q.ts,
          unread: 0,
          messages: [],
        })),
      ],
    };
  });

  async function requireRoom(id: string, user: string) {
    const visible = await app.db.query("select 1 from records where id=$1 and app_id='chats' and data->>'assignee'=$2", [
      id,
      user,
    ]);
    if (!visible.rows.length) throw forbidden();
  }
  const roomId = z.string().regex(/^rc_[a-zA-Z0-9_-]+$/);
  app.get<{ Params: { id: string } }>('/chat/:id/messages', { preHandler: authenticate }, async (req) => {
    const agent = await agentFor(req.authUser.id);
    const id = roomId.parse(req.params.id);
    await requireRoom(id, req.authUser.id);
    const result = await call<{
      messages: { _id: string; ts: string; msg: string; t?: string; u: { _id: string; name?: string; username: string } }[];
    }>('livechat/' + id.slice(3) + '/messages?count=50', { agent });
    return {
      items: result.messages
        .map((m) => ({
          id: m._id,
          at: m.ts,
          text: m.msg,
          author: m.u.name ?? m.u.username,
          from: m.t ? 'system' : m.u._id === agent.userId ? 'agent' : 'visitor',
        }))
        .sort((a, b) => a.at.localeCompare(b.at)),
    };
  });

  app.post<{ Params: { id: string } }>('/chat/:id/action', { preHandler: requireWrite }, async (req) => {
    const agent = await agentFor(req.authUser.id);
    const rid = roomId.parse(req.params.id).slice(3);
    const action = z
      .discriminatedUnion('type', [
        z.object({ type: z.literal('take'), inquiryId: z.string().min(1) }),
        z.object({ type: z.literal('send'), text: z.string().trim().min(1).max(5000) }),
        z.object({ type: z.literal('close') }),
        z.object({ type: z.literal('read') }),
      ])
      .parse(req.body);
    if (action.type !== 'take') await requireRoom(req.params.id, req.authUser.id);
    const post = (path: string, body: object) => call(path, { method: 'POST', body, agent });
    if (action.type === 'take') {
      const queued = await call<{ inquiry?: { _id: string } }>('livechat/inquiries.getOne?roomId=' + encodeURIComponent(rid), {
        agent,
      });
      if (queued.inquiry?._id !== action.inquiryId) throw new HttpError(409, 'Chat không còn trong hàng chờ.');
      await post('livechat/inquiries.take', { inquiryId: action.inquiryId });
    }
    if (action.type === 'send') await post('chat.postMessage', { roomId: rid, text: action.text });
    if (action.type === 'read') await post('subscriptions.read', { rid });
    if (action.type === 'close') await post('livechat/room.closeByUser', { rid, comment: 'Đã xử lý' });
    return { ok: true };
  });
}
