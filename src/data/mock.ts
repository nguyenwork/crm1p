import type { CaseStatus, TaskStatus, priority } from '../theme';

// Dữ liệu mẫu theo thiết kế. Khi nối API (vd. EspoCRM) chỉ cần thay file này và store.tsx.
const nowVN = new Date(Date.now() + 7 * 3600000);
export const TODAY = process.env.EXPO_PUBLIC_API_URL
  ? new Date(nowVN.getUTCFullYear(), nowVN.getUTCMonth(), nowVN.getUTCDate())
  : new Date(2026, 11, 9);
export const ME = 'Trần Hải Nguyên';

export type Department = { id: string; name: string; description: string };
export const ACCESS_ROLES = ['Quản trị viên', 'Quản lý', 'Nhân viên', 'Chỉ xem'] as const;
export type AccessRole = (typeof ACCESS_ROLES)[number];
export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  position: string;
  username: string;
  /** Chỉ là dữ liệu mẫu. Khi nối backend, mật khẩu phải được băm phía máy chủ và không bao giờ trả về app. */
  password: string;
  access: AccessRole;
  /** Một người dùng có thể thuộc nhiều bộ phận (để phân quyền theo bộ phận sau này). */
  departmentIds: string[];
  /** false = đã nghỉ việc / bị vô hiệu hóa, không đăng nhập được. */
  active: boolean;
};
export type Case = {
  num: string;
  title: string;
  customer: string;
  status: CaseStatus;
  created: string;
  by: string;
  departmentId: string;
  assigneeId?: string;
  customerId?: string;
  assignee?: string;
  source?: string;
  kind?: string;
  priority?: keyof typeof priority;
  product?: string;
  contactReason?: string;
  resolution?: string;
  notes?: string;
  attachmentName?: string | null;
};
export type Task = {
  id: string;
  title: string;
  status: TaskStatus;
  prio: keyof typeof priority;
  due: string;
  caseNum: string;
  customer: string;
  by: string;
  assigneeId?: string;
  customerId?: string;
  assignee?: string;
  createdAt?: string;
  description?: string;
};
export type CaseEmailRecord = {
  cc?: string[];
  parentId?: string;
  threadId?: string;
  delivery?: 'local' | 'demo' | 'received' | 'sent' | 'pending' | 'failed';
  id: string;
  parentCaseNum: string;
  from: string;
  to: string;
  subject: string;
  sentAt: string;
  body: string;
};
export type CaseCallRecord = {
  id: string;
  parentCaseNum: string;
  phone: string;
  callerId?: string;
  caller: string;
  callee: string;
  calledAt: string;
  duration: string;
  status: string;
};
export type Customer = {
  id: string;
  name: string;
  type: 'Doanh nghiệp' | 'Cá nhân';
  phone: string;
  email: string;
  createdAt: string;
  birthDate: string | null;
  cif: string;
  region: string;
  permanentAddress: string;
  contactAddress: string;
  documentType?: IdentityDocumentType | null;
  documentNumber?: string;
  documentIssuingPlace?: string;
  documentIssueDate?: string;
  documentExpiryDate?: string;
};
export type CustomerFieldChange = { field: string; oldValue: string; newValue: string };
export type CustomerHistoryEntry = {
  id: string;
  customerId: string;
  user: string;
  updatedAt: string;
  changes: CustomerFieldChange[];
};
export type IdentityDocumentType = 'Hộ chiếu' | 'Chứng minh thư' | 'Căn cước công dân' | 'Giấy phép đăng ký kinh doanh';
export type CustomerDocumentStatus = 'Hết hạn' | 'Thay thế' | 'Đang hoạt động';
export type CustomerDocument = {
  id: string;
  customerId: string;
  documentType: IdentityDocumentType;
  number: string;
  issuingPlace: string;
  issueDate: string;
  expiryDate: string;
  permanentAddress: string;
  contactAddress: string;
  attachmentName: string | null;
  status: CustomerDocumentStatus;
  createdAt: string;
};
export type Activity = { name: string; time: string; text: string };

export const VIETNAM_REGIONS = [
  'An Giang', 'Bắc Ninh', 'Cà Mau', 'Cao Bằng', 'Đắk Lắk', 'Điện Biên', 'Đồng Nai',
  'Đồng Tháp', 'Gia Lai', 'Hà Nội', 'Hà Tĩnh', 'Hải Phòng', 'Huế', 'Hưng Yên',
  'Khánh Hòa', 'Lai Châu', 'Lâm Đồng', 'Lạng Sơn', 'Lào Cai', 'Nghệ An', 'Ninh Bình',
  'Phú Thọ', 'Quảng Ngãi', 'Quảng Ninh', 'Quảng Trị', 'Sơn La', 'Tây Ninh',
  'Thái Nguyên', 'Thanh Hóa', 'TP. Hồ Chí Minh', 'Tuyên Quang', 'Vĩnh Long',
  'Đà Nẵng', 'Cần Thơ',
] as const;

export const DEPARTMENTS: Department[] = [
  { id: 'customer-service', name: 'Dịch vụ khách hàng', description: 'Tiếp nhận và xử lý yêu cầu hỗ trợ khách hàng.' },
  { id: 'accounting', name: 'Kế toán', description: 'Hỗ trợ hóa đơn, sao kê và giao dịch tài chính.' },
  { id: 'operations', name: 'Dịch vụ vận hành', description: 'Hỗ trợ tài khoản và các nghiệp vụ vận hành.' },
];

export const USERS: User[] = [
  { id: '1', name: 'Trần Hải Nguyên', email: 'nguyenth@congty.example', phone: '0912 000 001', position: 'Chuyên viên vận hành', username: 'nguyenth', password: '1', access: 'Quản trị viên', departmentIds: ['operations'], active: true },
  { id: '2', name: 'Lê Văn Hùng', email: 'levanhung@congty.example', phone: '0912 000 002', position: 'Trưởng nhóm CSKH', username: 'hunglv', password: 'Abc@12345', access: 'Quản lý', departmentIds: ['customer-service', 'operations'], active: true },
  { id: '3', name: 'Phạm Thu Hà', email: 'phamthuh@congty.example', phone: '0912 000 003', position: 'Chuyên viên CSKH', username: 'hapt', password: 'Abc@12345', access: 'Nhân viên', departmentIds: ['customer-service'], active: true },
  { id: '4', name: 'Lê Minh Anh', email: 'leminhanh@congty.example', phone: '0912 000 004', position: 'Kế toán viên', username: 'anhlm', password: 'Abc@12345', access: 'Nhân viên', departmentIds: ['accounting', 'operations'], active: true },
  { id: '5', name: 'Admin', email: 'admin@congty.example', phone: '', position: 'Quản trị hệ thống', username: 'admin', password: 'Abc@12345', access: 'Quản trị viên', departmentIds: ['operations', 'customer-service', 'accounting'], active: true },
  { id: '6', name: 'Đỗ Quang Vinh', email: 'vinhdq@congty.example', phone: '0912 000 006', position: 'Chuyên viên CSKH', username: 'vinhdq', password: 'Abc@12345', access: 'Chỉ xem', departmentIds: ['customer-service'], active: false },
];

const caseRows: [string, string, string, CaseStatus, string, string, string][] = [
['12335', 'Thay đổi tài khoản nhận gốc/lãi', 'Nguyễn Văn Khánh', 'In Progress', '08:15 · 07/12/2026', 'Lê Văn Hùng', 'operations'],
['12331', 'Yêu cầu xuất hóa đơn điều chỉnh', 'Nhà Phố Xanh', 'Waiting with customer', '16:30 · 06/12/2026', 'System', 'accounting'],
['12325', 'Lỗi đăng nhập tài khoản khách hàng', 'Công ty Hoàng Long', 'On Hold', '14:05 · 05/12/2026', 'Admin', 'customer-service'],
['12353', 'Không nhận được email xác nhận', 'Công ty An Phát', 'Assigned', '09:02 · 09/12/2026', 'System', 'customer-service'],
['12349', 'Cập nhật thông tin người đại diện', 'Trần Thị Mai Anh', 'New', '15:40 · 08/12/2026', 'Lê Văn Hùng', 'operations'],
['12347', 'Tra cứu lịch sử thanh toán tháng 11', 'Công ty Minh Khang', 'Assigned', '10:20 · 08/12/2026', 'System', 'accounting'],
['12343', 'Khiếu nại phí dịch vụ phát sinh', 'Lê Quang Huy', 'In Progress', '08:45 · 08/12/2026', 'Admin', 'accounting'],
['12341', 'Hỗ trợ kích hoạt tài khoản mới', 'Nhà Phố Xanh', 'In Progress', '11:10 · 07/12/2026', 'Phạm Thu Hà', 'operations'],
['12337', 'Yêu cầu sao kê chi tiết', 'Công ty An Phát', 'In Progress', '09:30 · 07/12/2026', 'System', 'accounting'],
['12329', 'Đổi số điện thoại nhận OTP', 'Phạm Ngọc Diệp', 'In Progress', '14:15 · 06/12/2026', 'Admin', 'operations'],
['12323', 'Xác nhận hợp đồng chuyển nhượng', 'Công ty Hoàng Long', 'Waiting with customer', '10:00 · 05/12/2026', 'Lê Văn Hùng', 'operations'],
['12319', 'Bổ sung giấy tờ pháp lý còn thiếu', 'Hoàng Đức Thịnh', 'Waiting with customer', '16:20 · 04/12/2026', 'System', 'operations'],
['12317', 'Hoàn tiền giao dịch lỗi', 'Vũ Thị Hồng Nhung', 'Closed', '09:10 · 04/12/2026', 'Admin', 'accounting'],
['12313', 'Điều chỉnh hạn mức giao dịch', 'Công ty Minh Khang', 'Closed', '13:25 · 03/12/2026', 'System', 'operations'],
['12311', 'Hướng dẫn sử dụng cổng khách hàng', 'Đặng Quốc Bảo', 'Closed', '10:05 · 02/12/2026', 'Phạm Thu Hà', 'customer-service'],
['12307', 'Gửi lại hóa đơn điện tử', 'Nhà Phố Xanh', 'Closed', '08:50 · 02/12/2026', 'System', 'accounting'],
['12305', 'Cập nhật địa chỉ liên hệ', 'Công ty An Phát', 'Closed', '15:15 · 01/12/2026', 'Admin', 'operations'],
['12301', 'Yêu cầu hủy dịch vụ gia hạn', 'Bùi Thanh Tâm', 'Cancelled', '11:00 · 01/12/2026', 'Lê Văn Hùng', 'customer-service']
];
export const SHARED_SUPPORT_EMAIL = 'cskh@congty.example';
export const CASE_SOURCES = ['Email', 'Hotline', 'Chat', 'Trực tiếp', 'Cổng khách hàng'] as const;
export const CASE_KINDS = ['Yêu cầu', 'Khiếu nại', 'Hỗ trợ kỹ thuật', 'Tư vấn'] as const;
export const CASE_PRODUCTS = ['Tài khoản thanh toán', 'Tiết kiệm', 'Thẻ tín dụng', 'Hợp đồng dịch vụ', 'Cổng khách hàng'] as const;

export const CASES: Case[] = caseRows.map(([num, title, customer, status, created, by, departmentId], i) => {
  const extra = num === '12335'
    ? {
        source: 'Email',
        kind: 'Yêu cầu',
        priority: 'High' as const,
        product: 'Tài khoản thanh toán',
        contactReason: 'Khách hàng đề nghị thay đổi tài khoản ngân hàng nhận gốc và lãi từ tài khoản cũ sang tài khoản mới.',
        resolution: 'Đã tiếp nhận giấy đề nghị có chữ ký, đang đối chiếu thông tin chủ tài khoản để cập nhật trên hệ thống.',
        notes: 'Cần xác nhận lại bản scan CCCD với khách hàng trước khi đóng case.',
        attachmentName: 'giay-de-nghi-doi-tk.pdf',
      }
    : {
        source: CASE_SOURCES[i % CASE_SOURCES.length],
        kind: CASE_KINDS[i % CASE_KINDS.length],
        priority: (['High', 'Normal', 'Low'] as const)[i % 3],
        product: CASE_PRODUCTS[i % CASE_PRODUCTS.length],
        contactReason: title,
        resolution: status === 'Closed' ? 'Đã xử lý xong và thông báo kết quả cho khách hàng.' : '',
        notes: '',
        attachmentName: null,
      };
  return { num, title, customer, status, created, by, departmentId, assignee: ME, ...extra };
});

const taskRows: [string, TaskStatus, keyof typeof priority, string, string, string, string][] = [
['Gọi lại xác nhận hợp đồng', 'Not Started', 'High', '17:00 · 10/12/2026', 'Case 12331', 'Nhà Phố Xanh', 'Lê Văn Hùng'],
['Gửi hóa đơn điều chỉnh cho khách', 'Started', 'Normal', '12:00 · 10/12/2026', 'Case 12331', 'Nhà Phố Xanh', 'System'],
['Kiểm tra log email bị trả về', 'Started', 'High', '15:00 · 08/12/2026', 'Case 12353', 'Công ty An Phát', 'System'],
['Xác minh tài khoản nhận gốc/lãi', 'Started', 'Normal', '10:00 · 10/12/2026', 'Case 12335', 'Nguyễn Văn Khánh', 'Lê Văn Hùng'],
['Liên hệ khách bổ sung giấy tờ', 'Not Started', 'Normal', '09:00 · 11/12/2026', 'Case 12319', 'Hoàng Đức Thịnh', 'Admin'],
['Cập nhật thông tin đại diện pháp lý', 'Not Started', 'Low', '17:00 · 12/12/2026', 'Case 12349', 'Trần Thị Mai Anh', 'Lê Văn Hùng'],
['Phản hồi khiếu nại phí dịch vụ', 'Started', 'High', '11:00 · 09/12/2026', 'Case 12343', 'Lê Quang Huy', 'Admin'],
['Chuẩn bị hồ sơ chuyển nhượng', 'Deferred', 'Low', '17:00 · 15/12/2026', 'Case 12323', 'Công ty Hoàng Long', 'Phạm Thu Hà'],
['Gửi bảng sao kê tháng 11', 'Completed', 'Normal', '16:00 · 07/12/2026', 'Case 12337', 'Công ty An Phát', 'System'],
['Đổi số điện thoại OTP cho khách', 'Completed', 'High', '14:00 · 07/12/2026', 'Case 12329', 'Phạm Ngọc Diệp', 'Admin'],
['Hướng dẫn cài app cho khách', 'Completed', 'Low', '10:00 · 06/12/2026', 'Case 12341', 'Nhà Phố Xanh', 'Phạm Thu Hà'],
['Xác nhận hạn mức giao dịch', 'Completed', 'Normal', '09:00 · 04/12/2026', 'Case 12313', 'Công ty Minh Khang', 'System'],
['Hoàn tiền giao dịch lỗi', 'Completed', 'High', '17:00 · 04/12/2026', 'Case 12317', 'Vũ Thị Hồng Nhung', 'Admin'],
['Gửi lại hóa đơn điện tử', 'Completed', 'Normal', '09:00 · 02/12/2026', 'Case 12307', 'Nhà Phố Xanh', 'System'],
['Cập nhật địa chỉ liên hệ', 'Completed', 'Low', '10:00 · 02/12/2026', 'Case 12305', 'Công ty An Phát', 'Admin'],
['Gia hạn dịch vụ cho khách', 'Canceled', 'Low', '17:00 · 02/12/2026', 'Case 12301', 'Bùi Thanh Tâm', 'Lê Văn Hùng'],
  ['Gọi xác nhận với khách hàng', 'Not Started', 'Normal', '15:00 · 10/12/2026', 'Case 12335', 'Nguyễn Văn Khánh', 'Lê Văn Hùng'],
];
export const TASKS: Task[] = taskRows.map(([title, status, prio, due, caseRef, customer, by], i) => ({
  id: String(i + 1),
  title,
  status,
  prio,
  due,
  caseNum: caseRef.replace('Case ', ''),
  customer,
  by,
  assignee: ME,
  createdAt: i === 0 ? '16:45 · 08/12/2026' : due,
  description: i === 0
    ? 'Gọi lại cho khách hàng để xác nhận nội dung hợp đồng điều chỉnh và thống nhất thời gian ký. Ghi lại kết quả cuộc gọi vào case liên quan.'
    : '',
}));

export const CUSTOMERS: Customer[] = [
  { id: '1', name: 'Công ty An Phát', type: 'Doanh nghiệp', phone: '028 3822 1111', email: 'cskh@anphat.vn', createdAt: '15/03/2026', birthDate: null, cif: '312784350', region: 'TP. Hồ Chí Minh', permanentAddress: '12 Nguyễn Huệ, Quận 1', contactAddress: '12 Nguyễn Huệ, Quận 1' },
  { id: '2', name: 'Nhà Phố Xanh', type: 'Doanh nghiệp', phone: '028 3911 2233', email: 'lienhe@nhaphoxanh.vn', createdAt: '20/05/2026', birthDate: null, cif: '175930226', region: 'TP. Hồ Chí Minh', permanentAddress: '88 Nguyễn Văn Linh, Quận 7', contactAddress: '88 Nguyễn Văn Linh, Quận 7' },
  { id: '3', name: 'Công ty Hoàng Long', type: 'Doanh nghiệp', phone: '024 3755 8899', email: 'info@hoanglong.vn', createdAt: '02/04/2026', birthDate: null, cif: '734385998', region: 'Hà Nội', permanentAddress: '25 Trần Hưng Đạo, Hoàn Kiếm', contactAddress: '25 Trần Hưng Đạo, Hoàn Kiếm' },
  { id: '4', name: 'Công ty Minh Khang', type: 'Doanh nghiệp', phone: '028 3636 4545', email: 'ketoan@minhkhang.vn', createdAt: '11/01/2026', birthDate: null, cif: '721680182', region: 'TP. Hồ Chí Minh', permanentAddress: '6 Lê Lợi, Quận 1', contactAddress: '6 Lê Lợi, Quận 1' },
  { id: '5', name: 'Nguyễn Văn Khánh', type: 'Cá nhân', phone: '0901 234 567', email: 'khanhnv@gmail.com', createdAt: '07/12/2026', birthDate: '16/08/1990', cif: '451585624', region: 'Đà Nẵng', permanentAddress: '15 Hải Phòng, Hải Châu', contactAddress: '15 Hải Phòng, Hải Châu' },
  { id: '6', name: 'Trần Thị Mai Anh', type: 'Cá nhân', phone: '0902 345 678', email: 'anhttm@gmail.com', createdAt: '08/12/2026', birthDate: '02/11/1985', cif: '967278651', region: 'Hà Nội', permanentAddress: '22 Kim Mã, Ba Đình', contactAddress: '22 Kim Mã, Ba Đình' },
  { id: '7', name: 'Lê Quang Huy', type: 'Cá nhân', phone: '0903 456 789', email: 'huylq@gmail.com', createdAt: '08/12/2026', birthDate: '25/03/1992', cif: '170605606', region: 'Cần Thơ', permanentAddress: '31 Hòa Bình, Ninh Kiều', contactAddress: '31 Hòa Bình, Ninh Kiều' },
  { id: '8', name: 'Phạm Ngọc Diệp', type: 'Cá nhân', phone: '0904 567 890', email: 'dieppn@gmail.com', createdAt: '06/12/2026', birthDate: '14/01/1998', cif: '203233622', region: 'Đồng Nai', permanentAddress: '9 Phạm Văn Thuận, Biên Hòa', contactAddress: '9 Phạm Văn Thuận, Biên Hòa' },
  { id: '9', name: 'Hoàng Đức Thịnh', type: 'Cá nhân', phone: '0905 678 901', email: 'thinhhd@gmail.com', createdAt: '04/12/2026', birthDate: '30/09/1988', cif: '863612899', region: 'Nghệ An', permanentAddress: '40 Lê Lợi, Vinh', contactAddress: '40 Lê Lợi, Vinh' },
  { id: '10', name: 'Vũ Thị Hồng Nhung', type: 'Cá nhân', phone: '0906 789 012', email: 'nhungvth@gmail.com', createdAt: '04/12/2026', birthDate: '17/04/2001', cif: '705252260', region: 'Khánh Hòa', permanentAddress: '7 Trần Phú, Nha Trang', contactAddress: '7 Trần Phú, Nha Trang' },
  { id: '11', name: 'Đặng Quốc Bảo', type: 'Cá nhân', phone: '0907 890 123', email: 'baodq@gmail.com', createdAt: '02/12/2026', birthDate: '05/06/1980', cif: '604470585', region: 'Lâm Đồng', permanentAddress: '12 Hùng Vương, Đà Lạt', contactAddress: '12 Hùng Vương, Đà Lạt' },
  { id: '12', name: 'Bùi Thanh Tâm', type: 'Cá nhân', phone: '0908 901 234', email: 'tambt@gmail.com', createdAt: '01/12/2026', birthDate: '27/12/1991', cif: '870580827', region: 'Tây Ninh', permanentAddress: '18 Cách Mạng Tháng Tám, Tây Ninh', contactAddress: '18 Cách Mạng Tháng Tám, Tây Ninh' },
  { id: '13', name: 'Đỗ Thị Lan Phương', type: 'Cá nhân', phone: '0989 583 918', email: 'phuongdtl@gmail.com', createdAt: '28/11/2026', birthDate: '11/02/1995', cif: '910988055', region: 'TP. Hồ Chí Minh', permanentAddress: '210 Nguyễn Thị Minh Khai, Quận 3', contactAddress: '210 Nguyễn Thị Minh Khai, Quận 3' },
  { id: '14', name: 'Ngô Gia Hưng', type: 'Cá nhân', phone: '0985 898 318', email: 'hungng@gmail.com', createdAt: '26/11/2026', birthDate: '23/07/1987', cif: '790683500', region: 'Hải Phòng', permanentAddress: '5 Lạch Tray, Ngô Quyền', contactAddress: '5 Lạch Tray, Ngô Quyền' },
  { id: '15', name: 'Dương Minh Châu', type: 'Cá nhân', phone: '0947 703 990', email: 'chaudm@gmail.com', createdAt: '24/11/2026', birthDate: '09/10/2002', cif: '700406834', region: 'Huế', permanentAddress: '33 Lê Lợi, Phú Hội', contactAddress: '33 Lê Lợi, Phú Hội' },
  { id: '16', name: 'Phan Thị Kim Ngân', type: 'Cá nhân', phone: '0928 388 252', email: 'nganptk@gmail.com', createdAt: '20/11/2026', birthDate: '19/05/1993', cif: '246407062', region: 'Thanh Hóa', permanentAddress: '14 Hạc Thành, Thanh Hóa', contactAddress: '14 Hạc Thành, Thanh Hóa' },
  { id: '17', name: 'Võ Anh Kiệt', type: 'Cá nhân', phone: '0931 304 807', email: 'kietva@gmail.com', createdAt: '18/11/2026', birthDate: '03/03/1984', cif: '992907816', region: 'Quảng Ninh', permanentAddress: '27 Lê Thánh Tông, Hạ Long', contactAddress: '27 Lê Thánh Tông, Hạ Long' },
  { id: '18', name: 'Lý Thanh Bình', type: 'Cá nhân', phone: '0972 327 400', email: 'binhlt@gmail.com', createdAt: '15/11/2026', birthDate: '21/09/1996', cif: '448094145', region: 'Bắc Ninh', permanentAddress: '8 Ngô Gia Tự, Từ Sơn', contactAddress: '8 Ngô Gia Tự, Từ Sơn' },
  { id: '19', name: 'Trịnh Hoài Nam', type: 'Cá nhân', phone: '0914 878 137', email: 'namth@gmail.com', createdAt: '12/11/2026', birthDate: '12/12/1979', cif: '328069319', region: 'Gia Lai', permanentAddress: '60 Quang Trung, Pleiku', contactAddress: '60 Quang Trung, Pleiku' },
  { id: '20', name: 'Đinh Thu Trang', type: 'Cá nhân', phone: '0961 514 315', email: 'trangdt@gmail.com', createdAt: '10/11/2026', birthDate: '06/01/2000', cif: '246712001', region: 'Đồng Tháp', permanentAddress: '4 Nguyễn Huệ, Cao Lãnh', contactAddress: '4 Nguyễn Huệ, Cao Lãnh' },
];

/** Thông tin chi tiết chỉ có trong thiết kế cho một số bản ghi mẫu. */
export const CUSTOMER_EXTRA: Record<string, { contact: string; owner: string }> = {
  'Công ty An Phát': { contact: 'Nguyễn Văn Bình · Kế toán trưởng', owner: ME },
};

export const CUSTOMER_DOCUMENTS: CustomerDocument[] = [
  { id: 'doc-1', customerId: '1', documentType: 'Giấy phép đăng ký kinh doanh', number: '5058384946', issuingPlace: 'Sở Kế hoạch và Đầu tư TP. Hồ Chí Minh', issueDate: '03/06/2022', expiryDate: '', permanentAddress: '12 Nguyễn Huệ, Quận 1', contactAddress: '12 Nguyễn Huệ, Quận 1', attachmentName: null, status: 'Thay thế', createdAt: '2022-06-03T10:00:00.000Z' },
  { id: 'doc-2', customerId: '1', documentType: 'Giấy phép đăng ký kinh doanh', number: '5687826912', issuingPlace: 'Sở Kế hoạch và Đầu tư TP. Hồ Chí Minh', issueDate: '15/03/2025', expiryDate: '', permanentAddress: '12 Nguyễn Huệ, Quận 1', contactAddress: '12 Nguyễn Huệ, Quận 1', attachmentName: null, status: 'Đang hoạt động', createdAt: '2025-03-15T10:00:00.000Z' },
  { id: 'doc-3', customerId: '2', documentType: 'Giấy phép đăng ký kinh doanh', number: '6120655108', issuingPlace: 'Sở Kế hoạch và Đầu tư TP. Hồ Chí Minh', issueDate: '18/12/2021', expiryDate: '', permanentAddress: '88 Nguyễn Văn Linh, Quận 7', contactAddress: '88 Nguyễn Văn Linh, Quận 7', attachmentName: null, status: 'Đang hoạt động', createdAt: '2021-06-01T10:00:00.000Z' },
  { id: 'doc-4', customerId: '3', documentType: 'Giấy phép đăng ký kinh doanh', number: '3105532529', issuingPlace: 'Sở Kế hoạch và Đầu tư Hà Nội', issueDate: '14/03/2024', expiryDate: '', permanentAddress: '25 Trần Hưng Đạo, Hoàn Kiếm', contactAddress: '25 Trần Hưng Đạo, Hoàn Kiếm', attachmentName: null, status: 'Đang hoạt động', createdAt: '2024-06-01T10:00:00.000Z' },
  { id: 'doc-5', customerId: '4', documentType: 'Giấy phép đăng ký kinh doanh', number: '2339400700', issuingPlace: 'Sở Kế hoạch và Đầu tư TP. Hồ Chí Minh', issueDate: '12/02/2023', expiryDate: '', permanentAddress: '6 Lê Lợi, Quận 1', contactAddress: '6 Lê Lợi, Quận 1', attachmentName: null, status: 'Đang hoạt động', createdAt: '2023-06-01T10:00:00.000Z' },
  { id: 'doc-6', customerId: '5', documentType: 'Căn cước công dân', number: '048090134594', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '10/09/2021', expiryDate: '16/08/2030', permanentAddress: '15 Hải Phòng, Hải Châu', contactAddress: '15 Hải Phòng, Hải Châu', attachmentName: null, status: 'Đang hoạt động', createdAt: '2021-06-01T10:00:00.000Z' },
  { id: 'doc-7', customerId: '6', documentType: 'Chứng minh thư', number: '293952741', issuingPlace: 'Công an TP. Hà Nội', issueDate: '01/11/2008', expiryDate: '', permanentAddress: '22 Kim Mã, Ba Đình', contactAddress: '22 Kim Mã, Ba Đình', attachmentName: null, status: 'Thay thế', createdAt: '2012-01-01T10:00:00.000Z' },
  { id: 'doc-8', customerId: '6', documentType: 'Căn cước công dân', number: '001185115029', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '12/08/2025', expiryDate: '02/11/2045', permanentAddress: '22 Kim Mã, Ba Đình', contactAddress: '22 Kim Mã, Ba Đình', attachmentName: null, status: 'Đang hoạt động', createdAt: '2025-06-01T10:00:00.000Z' },
  { id: 'doc-9', customerId: '7', documentType: 'Hộ chiếu', number: 'B7870891', issuingPlace: 'Cục Quản lý xuất nhập cảnh', issueDate: '07/08/2019', expiryDate: '10/12/2033', permanentAddress: '31 Hòa Bình, Ninh Kiều', contactAddress: '31 Hòa Bình, Ninh Kiều', attachmentName: null, status: 'Đang hoạt động', createdAt: '2020-01-01T10:00:00.000Z' },
  { id: 'doc-10', customerId: '7', documentType: 'Căn cước công dân', number: '092092417463', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '02/01/2025', expiryDate: '25/03/2032', permanentAddress: '31 Hòa Bình, Ninh Kiều', contactAddress: '31 Hòa Bình, Ninh Kiều', attachmentName: null, status: 'Đang hoạt động', createdAt: '2025-06-01T10:00:00.000Z' },
  { id: 'doc-11', customerId: '8', documentType: 'Căn cước công dân', number: '075198074611', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '08/07/2022', expiryDate: '14/01/2023', permanentAddress: '9 Phạm Văn Thuận, Biên Hòa', contactAddress: '9 Phạm Văn Thuận, Biên Hòa', attachmentName: null, status: 'Đang hoạt động', createdAt: '2022-06-01T10:00:00.000Z' },
  { id: 'doc-12', customerId: '9', documentType: 'Căn cước công dân', number: '040088293587', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '14/08/2024', expiryDate: '30/09/2028', permanentAddress: '40 Lê Lợi, Vinh', contactAddress: '40 Lê Lợi, Vinh', attachmentName: null, status: 'Đang hoạt động', createdAt: '2024-06-01T10:00:00.000Z' },
  { id: 'doc-13', customerId: '10', documentType: 'Chứng minh thư', number: '724778013', issuingPlace: 'Công an tỉnh Khánh Hòa', issueDate: '01/07/2014', expiryDate: '', permanentAddress: '7 Trần Phú, Nha Trang', contactAddress: '7 Trần Phú, Nha Trang', attachmentName: null, status: 'Thay thế', createdAt: '2012-01-01T10:00:00.000Z' },
  { id: 'doc-14', customerId: '10', documentType: 'Căn cước công dân', number: '056301150190', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '05/11/2024', expiryDate: '17/04/2026', permanentAddress: '7 Trần Phú, Nha Trang', contactAddress: '7 Trần Phú, Nha Trang', attachmentName: null, status: 'Đang hoạt động', createdAt: '2024-06-01T10:00:00.000Z' },
  { id: 'doc-15', customerId: '11', documentType: 'Căn cước công dân', number: '068080317687', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '03/09/2022', expiryDate: '05/06/2040', permanentAddress: '12 Hùng Vương, Đà Lạt', contactAddress: '12 Hùng Vương, Đà Lạt', attachmentName: null, status: 'Đang hoạt động', createdAt: '2022-06-01T10:00:00.000Z' },
  { id: 'doc-16', customerId: '12', documentType: 'Hộ chiếu', number: 'B6714493', issuingPlace: 'Cục Quản lý xuất nhập cảnh', issueDate: '26/11/2019', expiryDate: '23/10/2029', permanentAddress: '18 Cách Mạng Tháng Tám, Tây Ninh', contactAddress: '18 Cách Mạng Tháng Tám, Tây Ninh', attachmentName: null, status: 'Đang hoạt động', createdAt: '2020-01-01T10:00:00.000Z' },
  { id: 'doc-17', customerId: '12', documentType: 'Căn cước công dân', number: '072191311322', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '24/12/2023', expiryDate: '27/12/2031', permanentAddress: '18 Cách Mạng Tháng Tám, Tây Ninh', contactAddress: '18 Cách Mạng Tháng Tám, Tây Ninh', attachmentName: null, status: 'Đang hoạt động', createdAt: '2023-06-01T10:00:00.000Z' },
  { id: 'doc-18', customerId: '13', documentType: 'Căn cước công dân', number: '079195755303', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '16/01/2024', expiryDate: '11/02/2035', permanentAddress: '210 Nguyễn Thị Minh Khai, Quận 3', contactAddress: '210 Nguyễn Thị Minh Khai, Quận 3', attachmentName: null, status: 'Đang hoạt động', createdAt: '2024-06-01T10:00:00.000Z' },
  { id: 'doc-19', customerId: '14', documentType: 'Chứng minh thư', number: '386298539', issuingPlace: 'Công an TP. Hải Phòng', issueDate: '09/10/2012', expiryDate: '', permanentAddress: '5 Lạch Tray, Ngô Quyền', contactAddress: '5 Lạch Tray, Ngô Quyền', attachmentName: null, status: 'Thay thế', createdAt: '2012-01-01T10:00:00.000Z' },
  { id: 'doc-20', customerId: '14', documentType: 'Căn cước công dân', number: '031087891749', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '08/07/2025', expiryDate: '23/07/2027', permanentAddress: '5 Lạch Tray, Ngô Quyền', contactAddress: '5 Lạch Tray, Ngô Quyền', attachmentName: null, status: 'Đang hoạt động', createdAt: '2025-06-01T10:00:00.000Z' },
  { id: 'doc-21', customerId: '15', documentType: 'Căn cước công dân', number: '046302308382', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '23/09/2023', expiryDate: '09/10/2027', permanentAddress: '33 Lê Lợi, Phú Hội', contactAddress: '33 Lê Lợi, Phú Hội', attachmentName: null, status: 'Đang hoạt động', createdAt: '2023-06-01T10:00:00.000Z' },
  { id: 'doc-22', customerId: '16', documentType: 'Căn cước công dân', number: '038193890037', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '18/02/2021', expiryDate: '19/05/2033', permanentAddress: '14 Hạc Thành, Thanh Hóa', contactAddress: '14 Hạc Thành, Thanh Hóa', attachmentName: null, status: 'Đang hoạt động', createdAt: '2021-06-01T10:00:00.000Z' },
  { id: 'doc-23', customerId: '17', documentType: 'Hộ chiếu', number: 'B0551378', issuingPlace: 'Cục Quản lý xuất nhập cảnh', issueDate: '18/02/2021', expiryDate: '26/07/2030', permanentAddress: '27 Lê Thánh Tông, Hạ Long', contactAddress: '27 Lê Thánh Tông, Hạ Long', attachmentName: null, status: 'Đang hoạt động', createdAt: '2020-01-01T10:00:00.000Z' },
  { id: 'doc-24', customerId: '17', documentType: 'Căn cước công dân', number: '022084412687', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '28/04/2025', expiryDate: '03/03/2044', permanentAddress: '27 Lê Thánh Tông, Hạ Long', contactAddress: '27 Lê Thánh Tông, Hạ Long', attachmentName: null, status: 'Đang hoạt động', createdAt: '2025-06-01T10:00:00.000Z' },
  { id: 'doc-25', customerId: '18', documentType: 'Chứng minh thư', number: '295156487', issuingPlace: 'Công an tỉnh Bắc Ninh', issueDate: '24/11/2014', expiryDate: '', permanentAddress: '8 Ngô Gia Tự, Từ Sơn', contactAddress: '8 Ngô Gia Tự, Từ Sơn', attachmentName: null, status: 'Thay thế', createdAt: '2012-01-01T10:00:00.000Z' },
  { id: 'doc-26', customerId: '18', documentType: 'Căn cước công dân', number: '027096381955', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '27/03/2023', expiryDate: '21/09/2036', permanentAddress: '8 Ngô Gia Tự, Từ Sơn', contactAddress: '8 Ngô Gia Tự, Từ Sơn', attachmentName: null, status: 'Đang hoạt động', createdAt: '2023-06-01T10:00:00.000Z' },
  { id: 'doc-27', customerId: '19', documentType: 'Căn cước công dân', number: '064079289390', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '13/12/2025', expiryDate: '12/12/2039', permanentAddress: '60 Quang Trung, Pleiku', contactAddress: '60 Quang Trung, Pleiku', attachmentName: null, status: 'Đang hoạt động', createdAt: '2025-06-01T10:00:00.000Z' },
  { id: 'doc-28', customerId: '20', documentType: 'Căn cước công dân', number: '087300627340', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '17/06/2025', expiryDate: '06/01/2040', permanentAddress: '4 Nguyễn Huệ, Cao Lãnh', contactAddress: '4 Nguyễn Huệ, Cao Lãnh', attachmentName: null, status: 'Đang hoạt động', createdAt: '2025-06-01T10:00:00.000Z' },
];

export const CUSTOMER_ACTIVITY: Record<string, Activity[]> = {
  'Công ty An Phát': [
    { name: 'System', time: '09/12 · 09:02', text: 'Tạo Case 12353 từ email gửi tới cskh@congty.example và giao cho Trần Hải Nguyên.' },
    { name: ME, time: '07/12 · 15:00', text: 'Đã gửi sao kê chi tiết cho khách hàng.' },
    { name: 'Lê Văn Hùng', time: '01/12 · 15:15', text: 'Đóng Case 12305 sau khi cập nhật địa chỉ liên hệ.' },
  ],
};

export const CASE_EXTRA: Record<string, { description: string; source: string; kind: string; activity: Activity[] }> = {
  '12335': {
    description: 'Khách hàng đề nghị thay đổi tài khoản ngân hàng nhận gốc và lãi từ tài khoản cũ sang tài khoản mới. Khách đã gửi email kèm giấy đề nghị có chữ ký; cần xác minh thông tin chủ tài khoản trước khi cập nhật trên hệ thống.',
    source: 'Email', kind: 'Yêu cầu',
    activity: [
      { name: 'Lê Minh Anh', time: 'Hôm qua', text: 'Đã gọi xác nhận với khách, khách sẽ gửi thêm bản scan CCCD.' },
      { name: 'System', time: '07/12 · 10:42', text: 'Case được giao cho Trần Hải Nguyên bởi Lê Văn Hùng.' },
      { name: 'Lê Văn Hùng', time: '07/12 · 08:15', text: 'Đã tạo case từ email của khách hàng.' },
    ],
  },
};

export const TASK_EXTRA: Record<string, { description: string; createdAt: string; activity: Activity[] }> = {
  '1': {
    description: 'Gọi lại cho khách hàng để xác nhận nội dung hợp đồng điều chỉnh và thống nhất thời gian ký. Ghi lại kết quả cuộc gọi vào case liên quan.',
    createdAt: '16:45 · 08/12/2026',
    activity: [
      { name: 'Lê Văn Hùng', time: '08/12 · 16:45', text: 'Đã giao task cho Trần Hải Nguyên. Ưu tiên gọi trong sáng mai.' },
      { name: 'System', time: '08/12 · 16:45', text: 'Task được tạo từ Case 12331.' },
    ],
  },
};

export const CASE_EMAILS: CaseEmailRecord[] = [
  {
    id: 'email-1', cc: ['ketoan@example.org'],
    parentCaseNum: '12335',
    from: 'khanhnv@gmail.com',
    to: SHARED_SUPPORT_EMAIL,
    subject: 'V/v thay đổi tài khoản nhận gốc/lãi - Case 12335',
    sentAt: '08:15 · 07/12/2026',
    body: 'Kính gửi bộ phận CSKH 1P, tôi muốn đề nghị thay đổi tài khoản ngân hàng nhận gốc và lãi từ tài khoản cũ sang tài khoản mới tại ngân hàng ACB. Đính kèm giấy đề nghị có chữ ký xác nhận của tôi để bộ phận hỗ trợ kiểm tra và cập nhật sớm.',
  },
  {
    id: 'email-2', parentId:'email-1', threadId:'email-1',
    parentCaseNum: '12335',
    from: SHARED_SUPPORT_EMAIL,
    to: 'khanhnv@gmail.com',
    subject: 'Re: V/v thay đổi tài khoản nhận gốc/lãi - Case 12335',
    sentAt: '10:50 · 07/12/2026',
    body: 'Chào Quý khách, 1P CRM đã tiếp nhận yêu cầu thay đổi tài khoản nhận gốc/lãi theo Case 12335. Hiện tại hồ sơ đang được bộ phận Vận hành kiểm tra đối chiếu, vui lòng bổ sung thêm ảnh chụp CCCD còn hiệu lực để hoàn tất xác minh.',
  },
  {
    id: 'email-3',
    parentCaseNum: '12353',
    from: 'cskh@anphat.vn',
    to: SHARED_SUPPORT_EMAIL,
    subject: 'Không nhận được email xác nhận giao dịch',
    sentAt: '09:02 · 09/12/2026',
    body: 'Chào bộ phận hỗ trợ, Công ty An Phát chưa nhận được email xác nhận từ hệ thống sau khi thực hiện giao dịch sáng nay. Nhờ đội ngũ kiểm tra lại log gửi thư giúp chúng tôi.',
  },
];

export const CASE_CALLS: CaseCallRecord[] = [
  {
    id: 'call-1',
    parentCaseNum: '12335',
    phone: '0901 234 567',
    caller: 'Lê Minh Anh',
    callee: 'Nguyễn Văn Khánh',
    calledAt: '14:20 · 08/12/2026',
    duration: '03:45',
    status: 'Đã kết nối',
  },
];

export const NOTIFICATIONS = [
  { tag: 'Case', tone: 'green' as const, text: 'Case 12335 đã được giao cho bạn bởi System', time: '5 phút trước' },
  { tag: 'Task', tone: 'blue' as const, text: 'Task “Gọi lại xác nhận hợp đồng” đã được giao cho bạn bởi Lê Văn Hùng (Quản lý)', time: '32 phút trước' },
  { tag: 'Bình luận', tone: 'purple' as const, text: 'Lê Minh Anh đã bình luận trên Case 12331 của bạn', time: '1 giờ trước' },
];
