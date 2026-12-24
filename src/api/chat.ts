// Rocket.Chat qua backend CRM: app không giữ token quản trị Rocket.Chat.
import { useEffect, useState } from 'react';
import { api, API_ENABLED, ApiError } from './client';

export type ChatSession = { url: string; userId: string; authToken: string };
export type OpenChat = { id: string; visitorName: string; phone: string; email: string; startedAt: string; lastMessageAt: string };

/** null khi chưa cấu hình Rocket.Chat ở backend (hoặc app đang chạy bằng dữ liệu mẫu). */
export async function fetchChatSession(): Promise<ChatSession | null> {
  if (!API_ENABLED) return null;
  try {
    return await api<ChatSession>('GET', '/chat/session');
  } catch (e) {
    if (e instanceof ApiError && e.status === 503) return null;
    throw e;
  }
}

/** Các cuộc chat Omnichannel đang mở của người dùng đang đăng nhập, làm mới mỗi 30 giây. total = null: chưa có dữ liệu. */
export function useOpenChats(enabled = true) {
  const [state, setState] = useState<{ total: number | null; items: OpenChat[] }>({ total: null, items: [] });
  useEffect(() => {
    if (!API_ENABLED || !enabled) return;
    let stop = false;
    const load = async () => {
      try {
        const r = await api<{ total: number; items: OpenChat[] }>('GET', '/chat/open');
        if (!stop) setState({ total: r.total, items: r.items });
      } catch {
        if (!stop) setState({ total: null, items: [] });
      }
    };
    load();
    const t = setInterval(load, 30000);
    return () => { stop = true; clearInterval(t); };
  }, [enabled]);
  return state;
}

/** Khớp khách hàng theo SĐT (so 9 số cuối) hoặc email. */
export function matchCustomer<T extends { id: string; phone: string; email: string }>(customers: T[], chat: OpenChat): T | undefined {
  const tail = (s: string) => s.replace(/\D/g, '').slice(-9);
  const p = tail(chat.phone);
  return customers.find((c) => (p.length >= 9 && tail(c.phone) === p) || (!!chat.email && c.email.toLowerCase() === chat.email.toLowerCase()));
}
