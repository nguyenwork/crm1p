// Thử luồng tiếp nhận hoàn toàn trong phiên, không liên kết hồ sơ hoặc gọi API.
import { useState } from 'react';
import { stamp } from '../api/business';
import type { ChatConversation, ChatMessage } from './chats';
import type { CaseCallRecord } from './mock';

const now = () => stamp(new Date().toISOString());
const visitor = 'Khách thử nghiệm';
const phone = '000 000 0000';
export function useSimulation(
  me: string,
  uid: string | undefined,
  createId: (prefix: string) => string,
  enabled: boolean,
) {
  const [rooms, setRooms] = useState<ChatConversation[]>([]);
  const [logs, setLogs] = useState<CaseCallRecord[]>([]);
  const [ringing, ring] = useState(false);
  const [active, setActive] = useState<{ phone: string; name: string; startedAt: number; logId: string } | null>(null);
  const update = (id: string, fn: (r: ChatConversation) => ChatConversation) =>
    setRooms((old) => old.map((r) => (r.id === id ? fn(r) : r)));
  const message = (from: ChatMessage['from'], text: string): ChatMessage => ({
    id: createId('test-msg'),
    from,
    author: from === 'visitor' ? visitor : from === 'agent' ? me : 'Hệ thống',
    text,
    at: now(),
  });
  const startChat = () => {
    if (!enabled) return;
    const m = message('visitor', 'Chào bạn, mình muốn kiểm tra giao dịch nhận lãi tháng này.');
    const room: ChatConversation = {
      id: createId('test-chat'),
      visitorName: visitor,
      phone,
      email: '',
      agent: '',
      department: 'Mô phỏng',
      status: 'Hàng chờ',
      startedAt: m.at,
      unread: 1,
      messages: [m],
    };
    setRooms((old) => [room, ...old]);
  };
  const answer = (accept: boolean) => {
    if (!enabled || !ringing || active) return;
    const id = createId('test-call');
    const log: CaseCallRecord = {
      id,
      parentCaseNum: '',
      phone,
      caller: visitor,
      callerId: uid,
      callee: me,
      calledAt: now(),
      duration: accept ? 'Đang nghe' : '00:00',
      status: accept ? 'Đang gọi' : 'Đã từ chối',
    };
    setLogs((old) => [log, ...old]);
    ring(false);
    if (accept) setActive({ phone, name: visitor, startedAt: Date.now(), logId: id });
  };
  return {
    enabled,
    rooms,
    logs,
    ringing,
    active,
    startChat,
    answer,
    reset: () => {
      setRooms([]);
      setLogs([]);
      ring(false);
      setActive(null);
    },
    take: (id: string) => {
      const m = message('system', me + ' đã nhận chat thử.');
      update(id, (r) =>
        r.status === 'Hàng chờ'
          ? { ...r, status: 'Đang mở', agent: me, agentId: uid, unread: 0, messages: [...r.messages, m] }
          : r,
      );
    },
    read: (id: string) => update(id, (r) => ({ ...r, unread: 0 })),
    send: (id: string, text: string) => {
      const reply = message('agent', text);
      const incoming = message('visitor', 'Cảm ơn bạn. Mình có thể tra cứu mã giao dịch ở đâu?');
      update(id, (r) => (r.status === 'Đang mở' ? { ...r, messages: [...r.messages, reply, incoming] } : r));
      return true;
    },
    close: (id: string) => update(id, (r) => ({ ...r, status: 'Đã đóng', unread: 0 })),
    incoming: () => {
      if (enabled && !active) ring(true);
    },
    end: () => {
      if (!active) return;
      const seconds = Math.floor((Date.now() - active.startedAt) / 1000);
      const duration = [Math.floor(seconds / 60), seconds % 60].map((v) => String(v).padStart(2, '0')).join(':');
      setLogs((list) => list.map((r) => (r.id === active.logId ? { ...r, status: 'Đã kết thúc', duration } : r)));
      setActive(null);
    },
  };
}
