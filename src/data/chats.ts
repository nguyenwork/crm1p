import { ME } from './mock';

// Chat Omnichannel (khách chủ động mở chat, hệ thống chuyển cho agent). Hiện là dữ liệu mẫu;
// khi nối Rocket.Chat chỉ cần thay nguồn dữ liệu này (docs/ROCKETCHAT.md).
export type ChatStatus = 'Hàng chờ' | 'Đang mở' | 'Đã đóng';
export type ChatMessage = { id: string; from: 'visitor' | 'agent' | 'system'; author: string; text: string; at: string };
export type ChatConversation = {
  id: string;
  inquiryId?: string;
  agentId?: string;
  visitorName: string;
  phone: string;
  email: string;
  status: ChatStatus;
  /** Agent đang phụ trách; trống khi còn trong hàng chờ. */
  agent: string;
  department: string;
  startedAt: string;
  unread: number;
  messages: ChatMessage[];
};

const m = (id: string, from: ChatMessage['from'], author: string, text: string, at: string): ChatMessage => ({ id, from, author, text, at });
const D = '24/12/2026';

export const CHATS: ChatConversation[] = [
  { id: 'chat-1', visitorName: 'Nguyễn Văn Khánh', phone: '0901 234 567', email: 'khanhnv@gmail.com', status: 'Đang mở', agent: ME, department: 'Dịch vụ khách hàng', startedAt: `08:42 · ${D}`, unread: 2, messages: [
    m('1', 'system', 'Hệ thống', 'Khách bắt đầu chat từ website. Cuộc chat được chuyển cho bạn.', `08:42 · ${D}`),
    m('2', 'visitor', 'Nguyễn Văn Khánh', 'Chào bạn, mình muốn hỏi về hợp đồng KSInvest sắp đáo hạn.', `08:42 · ${D}`),
    m('3', 'agent', ME, 'Chào anh Khánh, em có thể hỗ trợ anh. Anh cho em xin mã hợp đồng nhé.', `08:43 · ${D}`),
    m('4', 'visitor', 'Nguyễn Văn Khánh', 'Mã HD-2026-0015. Mình muốn biết thủ tục tái tục.', `08:45 · ${D}`),
    m('5', 'visitor', 'Nguyễn Văn Khánh', 'Và khi nào thì tiền gốc được hoàn về tài khoản?', `08:46 · ${D}`),
  ] },
  { id: 'chat-2', visitorName: 'Trần Thị Mai Anh', phone: '0902 345 678', email: 'anhttm@gmail.com', status: 'Đang mở', agent: ME, department: 'Dịch vụ khách hàng', startedAt: `08:20 · ${D}`, unread: 0, messages: [
    m('1', 'system', 'Hệ thống', 'Khách bắt đầu chat từ ứng dụng. Cuộc chat được chuyển cho bạn.', `08:20 · ${D}`),
    m('2', 'visitor', 'Trần Thị Mai Anh', 'Mình chưa nhận được sao kê tháng 11.', `08:21 · ${D}`),
    m('3', 'agent', ME, 'Em kiểm tra giúp chị ngay. Chị dùng email anhttm@gmail.com đúng không ạ?', `08:23 · ${D}`),
    m('4', 'visitor', 'Trần Thị Mai Anh', 'Đúng rồi bạn.', `08:24 · ${D}`),
  ] },
  { id: 'chat-3', visitorName: 'Phạm Quốc Bảo', phone: '0988 111 222', email: 'baopq@outlook.com', status: 'Hàng chờ', agent: '', department: 'Dịch vụ khách hàng', startedAt: `08:50 · ${D}`, unread: 1, messages: [
    m('1', 'system', 'Hệ thống', 'Khách đang chờ agent. Chưa có agent nhận cuộc chat này.', `08:50 · ${D}`),
    m('2', 'visitor', 'Phạm Quốc Bảo', 'Cho mình hỏi cách mở tài khoản đầu tư online?', `08:50 · ${D}`),
  ] },
  { id: 'chat-4', visitorName: 'Lê Quang Huy', phone: '0903 456 789', email: 'huylq@gmail.com', status: 'Đang mở', agent: 'Lê Văn Hùng', department: 'Dịch vụ khách hàng', startedAt: `07:58 · ${D}`, unread: 0, messages: [
    m('1', 'visitor', 'Lê Quang Huy', 'Mình cần cập nhật số CCCD mới.', `07:58 · ${D}`),
    m('2', 'agent', 'Lê Văn Hùng', 'Anh gửi ảnh hai mặt CCCD giúp em nhé.', `08:00 · ${D}`),
  ] },
  { id: 'chat-5', visitorName: 'Công ty An Phát', phone: '028 3822 1111', email: 'cskh@anphat.vn', status: 'Đã đóng', agent: ME, department: 'Dịch vụ khách hàng', startedAt: `16:10 · 23/12/2026`, unread: 0, messages: [
    m('1', 'visitor', 'Công ty An Phát', 'Bên mình cần xuất hóa đơn điều chỉnh cho hợp đồng tháng 12.', `16:10 · 23/12/2026`),
    m('2', 'agent', ME, 'Dạ, em đã tạo yêu cầu chuyển bộ phận Kế toán xử lý, anh/chị chờ phản hồi qua email nhé.', `16:14 · 23/12/2026`),
    m('3', 'visitor', 'Công ty An Phát', 'Cảm ơn bạn.', `16:15 · 23/12/2026`),
    m('4', 'system', 'Hệ thống', 'Cuộc chat đã được đóng.', `16:16 · 23/12/2026`),
  ] },
];

/** Khớp khách hàng theo SĐT hoặc email khi chỉ có một kết quả. */
export function matchCustomer<T extends { id: string; phone: string; email: string }>(customers: T[], chat: Pick<ChatConversation, 'phone' | 'email'>): T | undefined {
  const phone = (raw: string) => {
    const digits = raw.replace(/[^0-9]/g, '').replace(/^00/, '');
    if (/^0[0-9]{9,10}$/.test(digits)) return '84' + digits.slice(1);
    return /^[1-9][0-9]{8,14}$/.test(digits) ? digits : '';
  };
  const p = phone(chat.phone);
  const email = chat.email.trim().toLowerCase();
  const matches = customers.filter(c => (p && phone(c.phone) === p) || (email && c.email.trim().toLowerCase() === email));
  return matches.length === 1 ? matches[0] : undefined;
}
