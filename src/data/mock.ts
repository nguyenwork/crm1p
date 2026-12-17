import type { CaseStatus, TaskStatus, priority } from '../theme';

// Dữ liệu mẫu theo thiết kế. Khi nối API (vd. EspoCRM) chỉ cần thay file này và store.tsx.
export const TODAY = new Date(2026, 11, 9); // "hôm nay" giả định của bản thiết kế
export const ME = 'Trần Hải Nguyên';

export type Department = { id: string; name: string; description: string };
export type User = { id: string; name: string; email: string; phone: string; departmentId: string };
export type Case = {
  num: string;
  title: string;
  customer: string;
  status: CaseStatus;
  created: string;
  by: string;
  departmentId: string;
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
  assignee?: string;
  createdAt?: string;
  description?: string;
};
export type CaseEmailRecord = {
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
  { id: '1', name: 'Trần Hải Nguyên', email: 'nguyenth@congty.example', phone: '', departmentId: 'operations' },
  { id: '2', name: 'Lê Văn Hùng', email: 'levanhung@congty.example', phone: '', departmentId: 'customer-service' },
  { id: '3', name: 'Phạm Thu Hà', email: 'phamthuh@congty.example', phone: '', departmentId: 'customer-service' },
  { id: '4', name: 'Lê Minh Anh', email: 'leminhanh@congty.example', phone: '', departmentId: 'accounting' },
  { id: '5', name: 'Admin', email: 'admin@congty.example', phone: '', departmentId: 'operations' },
];

const caseRows: [string, string, string, CaseStatus, string, string, string][] = [
['12345', 'Thay đổi tài khoản nhận gốc/lãi', 'Khách hàng 1', 'In Progress', '08:15 · 07/12/2026', 'Lê Văn Hùng', 'operations'],
['12338', 'Yêu cầu xuất hóa đơn điều chỉnh', 'Nhà Phố Xanh', 'Waiting with customer', '16:30 · 06/12/2026', 'System', 'accounting'],
['12327', 'Lỗi đăng nhập tài khoản khách hàng', 'Công ty Hoàng Long', 'On Hold', '14:05 · 05/12/2026', 'Admin', 'customer-service'],
['12351', 'Không nhận được email xác nhận', 'Công ty An Phát', 'Assigned', '09:02 · 09/12/2026', 'System', 'customer-service'],
['12349', 'Cập nhật thông tin người đại diện', 'Khách hàng 2', 'New', '15:40 · 08/12/2026', 'Lê Văn Hùng', 'operations'],
['12344', 'Tra cứu lịch sử thanh toán tháng 11', 'Công ty Minh Khang', 'Assigned', '10:20 · 08/12/2026', 'System', 'accounting'],
['12341', 'Khiếu nại phí dịch vụ phát sinh', 'Khách hàng 3', 'In Progress', '08:45 · 08/12/2026', 'Admin', 'accounting'],
['12336', 'Hỗ trợ kích hoạt tài khoản mới', 'Nhà Phố Xanh', 'In Progress', '11:10 · 07/12/2026', 'Phạm Thu Hà', 'operations'],
['12333', 'Yêu cầu sao kê chi tiết', 'Công ty An Phát', 'In Progress', '09:30 · 07/12/2026', 'System', 'accounting'],
['12330', 'Đổi số điện thoại nhận OTP', 'Khách hàng 4', 'In Progress', '14:15 · 06/12/2026', 'Admin', 'operations'],
['12322', 'Xác nhận hợp đồng chuyển nhượng', 'Công ty Hoàng Long', 'Waiting with customer', '10:00 · 05/12/2026', 'Lê Văn Hùng', 'operations'],
['12318', 'Bổ sung giấy tờ pháp lý còn thiếu', 'Khách hàng 5', 'Waiting with customer', '16:20 · 04/12/2026', 'System', 'operations'],
['12310', 'Hoàn tiền giao dịch lỗi', 'Khách hàng 6', 'Closed', '09:10 · 04/12/2026', 'Admin', 'accounting'],
['12305', 'Điều chỉnh hạn mức giao dịch', 'Công ty Minh Khang', 'Closed', '13:25 · 03/12/2026', 'System', 'operations'],
['12299', 'Hướng dẫn sử dụng cổng khách hàng', 'Khách hàng 7', 'Closed', '10:05 · 02/12/2026', 'Phạm Thu Hà', 'customer-service'],
['12291', 'Gửi lại hóa đơn điện tử', 'Nhà Phố Xanh', 'Closed', '08:50 · 02/12/2026', 'System', 'accounting'],
['12288', 'Cập nhật địa chỉ liên hệ', 'Công ty An Phát', 'Closed', '15:15 · 01/12/2026', 'Admin', 'operations'],
['12280', 'Yêu cầu hủy dịch vụ gia hạn', 'Khách hàng 8', 'Cancelled', '11:00 · 01/12/2026', 'Lê Văn Hùng', 'customer-service']
];
export const SHARED_SUPPORT_EMAIL = 'cskh@congty.example';
export const CASE_SOURCES = ['Email', 'Hotline', 'Chat', 'Trực tiếp', 'Cổng khách hàng'] as const;
export const CASE_KINDS = ['Yêu cầu', 'Khiếu nại', 'Hỗ trợ kỹ thuật', 'Tư vấn'] as const;
export const CASE_PRODUCTS = ['Tài khoản thanh toán', 'Tiết kiệm', 'Thẻ tín dụng', 'Hợp đồng dịch vụ', 'Cổng khách hàng'] as const;

export const CASES: Case[] = caseRows.map(([num, title, customer, status, created, by, departmentId], i) => {
  const extra = num === '12345'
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
['Gọi lại xác nhận hợp đồng', 'Not Started', 'High', '17:00 · 10/12/2026', 'Case 12338', 'Nhà Phố Xanh', 'Lê Văn Hùng'],
['Gửi hóa đơn điều chỉnh cho khách', 'Started', 'Normal', '12:00 · 10/12/2026', 'Case 12338', 'Nhà Phố Xanh', 'System'],
['Kiểm tra log email bị trả về', 'Started', 'High', '15:00 · 08/12/2026', 'Case 12351', 'Công ty An Phát', 'System'],
['Xác minh tài khoản nhận gốc/lãi', 'Started', 'Normal', '10:00 · 10/12/2026', 'Case 12345', 'Khách hàng 1', 'Lê Văn Hùng'],
['Liên hệ khách bổ sung giấy tờ', 'Not Started', 'Normal', '09:00 · 11/12/2026', 'Case 12318', 'Khách hàng 5', 'Admin'],
['Cập nhật thông tin đại diện pháp lý', 'Not Started', 'Low', '17:00 · 12/12/2026', 'Case 12349', 'Khách hàng 2', 'Lê Văn Hùng'],
['Phản hồi khiếu nại phí dịch vụ', 'Started', 'High', '11:00 · 09/12/2026', 'Case 12341', 'Khách hàng 3', 'Admin'],
['Chuẩn bị hồ sơ chuyển nhượng', 'Deferred', 'Low', '17:00 · 15/12/2026', 'Case 12322', 'Công ty Hoàng Long', 'Phạm Thu Hà'],
['Gửi bảng sao kê tháng 11', 'Completed', 'Normal', '16:00 · 07/12/2026', 'Case 12333', 'Công ty An Phát', 'System'],
['Đổi số điện thoại OTP cho khách', 'Completed', 'High', '14:00 · 07/12/2026', 'Case 12330', 'Khách hàng 4', 'Admin'],
['Hướng dẫn cài app cho khách', 'Completed', 'Low', '10:00 · 06/12/2026', 'Case 12336', 'Nhà Phố Xanh', 'Phạm Thu Hà'],
['Xác nhận hạn mức giao dịch', 'Completed', 'Normal', '09:00 · 04/12/2026', 'Case 12305', 'Công ty Minh Khang', 'System'],
['Hoàn tiền giao dịch lỗi', 'Completed', 'High', '17:00 · 04/12/2026', 'Case 12310', 'Khách hàng 6', 'Admin'],
['Gửi lại hóa đơn điện tử', 'Completed', 'Normal', '09:00 · 02/12/2026', 'Case 12291', 'Nhà Phố Xanh', 'System'],
['Cập nhật địa chỉ liên hệ', 'Completed', 'Low', '10:00 · 02/12/2026', 'Case 12288', 'Công ty An Phát', 'Admin'],
['Gia hạn dịch vụ cho khách', 'Canceled', 'Low', '17:00 · 02/12/2026', 'Case 12280', 'Khách hàng 8', 'Lê Văn Hùng'],
  ['Gọi xác nhận với khách hàng', 'Not Started', 'Normal', '15:00 · 10/12/2026', 'Case 12345', 'Khách hàng 1', 'Lê Văn Hùng'],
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
  { id: '1', name: 'Công ty An Phát', type: 'Doanh nghiệp', phone: '028 3822 1111', email: 'cskh@anphat.vn', createdAt: '15/03/2026', birthDate: null, cif: 'KH-0012', region: 'TP. Hồ Chí Minh', permanentAddress: '12 Nguyễn Huệ, Quận 1', contactAddress: '12 Nguyễn Huệ, Quận 1' },
  { id: '2', name: 'Nhà Phố Xanh', type: 'Doanh nghiệp', phone: '028 3911 2233', email: 'lienhe@nhaphoxanh.vn', createdAt: '20/05/2026', birthDate: null, cif: 'KH-0021', region: 'TP. Hồ Chí Minh', permanentAddress: '88 Nguyễn Văn Linh, Quận 7', contactAddress: '88 Nguyễn Văn Linh, Quận 7' },
  { id: '3', name: 'Công ty Hoàng Long', type: 'Doanh nghiệp', phone: '024 3755 8899', email: 'info@hoanglong.vn', createdAt: '02/04/2026', birthDate: null, cif: 'KH-0034', region: 'Hà Nội', permanentAddress: '25 Trần Hưng Đạo, Hoàn Kiếm', contactAddress: '25 Trần Hưng Đạo, Hoàn Kiếm' },
  { id: '4', name: 'Công ty Minh Khang', type: 'Doanh nghiệp', phone: '028 3636 4545', email: 'ketoan@minhkhang.vn', createdAt: '11/01/2026', birthDate: null, cif: 'KH-0046', region: 'TP. Hồ Chí Minh', permanentAddress: '6 Lê Lợi, Quận 1', contactAddress: '6 Lê Lợi, Quận 1' },
  { id: '5', name: 'Khách hàng 1', type: 'Cá nhân', phone: '0901 234 567', email: 'kh1@example.com', createdAt: '07/12/2026', birthDate: '16/08/1990', cif: 'KH-0101', region: 'Đà Nẵng', permanentAddress: '15 Hải Phòng, Hải Châu', contactAddress: '15 Hải Phòng, Hải Châu' },
  { id: '6', name: 'Khách hàng 2', type: 'Cá nhân', phone: '0902 345 678', email: 'kh2@example.com', createdAt: '08/12/2026', birthDate: '02/11/1985', cif: 'KH-0102', region: 'Hà Nội', permanentAddress: '22 Kim Mã, Ba Đình', contactAddress: '22 Kim Mã, Ba Đình' },
  { id: '7', name: 'Khách hàng 3', type: 'Cá nhân', phone: '0903 456 789', email: 'kh3@example.com', createdAt: '08/12/2026', birthDate: '25/03/1992', cif: 'KH-0103', region: 'Cần Thơ', permanentAddress: '31 Hòa Bình, Ninh Kiều', contactAddress: '31 Hòa Bình, Ninh Kiều' },
  { id: '8', name: 'Khách hàng 4', type: 'Cá nhân', phone: '0904 567 890', email: 'kh4@example.com', createdAt: '06/12/2026', birthDate: '14/01/1998', cif: 'KH-0104', region: 'Đồng Nai', permanentAddress: '9 Phạm Văn Thuận, Biên Hòa', contactAddress: '9 Phạm Văn Thuận, Biên Hòa' },
  { id: '9', name: 'Khách hàng 5', type: 'Cá nhân', phone: '0905 678 901', email: 'kh5@example.com', createdAt: '04/12/2026', birthDate: '30/09/1988', cif: 'KH-0105', region: 'Nghệ An', permanentAddress: '40 Lê Lợi, Vinh', contactAddress: '40 Lê Lợi, Vinh' },
  { id: '10', name: 'Khách hàng 6', type: 'Cá nhân', phone: '0906 789 012', email: 'kh6@example.com', createdAt: '04/12/2026', birthDate: '17/04/1994', cif: 'KH-0106', region: 'Khánh Hòa', permanentAddress: '7 Trần Phú, Nha Trang', contactAddress: '7 Trần Phú, Nha Trang' },
  { id: '11', name: 'Khách hàng 7', type: 'Cá nhân', phone: '0907 890 123', email: 'kh7@example.com', createdAt: '02/12/2026', birthDate: '05/06/1980', cif: 'KH-0107', region: 'Lâm Đồng', permanentAddress: '12 Hùng Vương, Đà Lạt', contactAddress: '12 Hùng Vương, Đà Lạt' },
  { id: '12', name: 'Khách hàng 8', type: 'Cá nhân', phone: '0908 901 234', email: 'kh8@example.com', createdAt: '01/12/2026', birthDate: '27/12/1991', cif: 'KH-0108', region: 'Tây Ninh', permanentAddress: '18 Cách Mạng Tháng Tám, Tây Ninh', contactAddress: '18 Cách Mạng Tháng Tám, Tây Ninh' },
];

/** Thông tin chi tiết chỉ có trong thiết kế cho một số bản ghi mẫu. */
export const CUSTOMER_EXTRA: Record<string, { contact: string; owner: string }> = {
  'Công ty An Phát': { contact: 'Nguyễn Văn Bình · Kế toán trưởng', owner: ME },
};

export const CUSTOMER_DOCUMENTS: CustomerDocument[] = [
  { id: 'doc-1', customerId: '1', documentType: 'Giấy phép đăng ký kinh doanh', number: 'GPĐKKD-0012', issuingPlace: 'Sở Kế hoạch và Đầu tư TP. Hồ Chí Minh', issueDate: '15/03/2025', expiryDate: '', permanentAddress: '12 Nguyễn Huệ, Quận 1', contactAddress: '12 Nguyễn Huệ, Quận 1', attachmentName: null, status: 'Đang hoạt động', createdAt: '2025-03-15T10:00:00.000Z' },
  { id: 'doc-2', customerId: '1', documentType: 'Giấy phép đăng ký kinh doanh', number: 'GPĐKKD-0008', issuingPlace: 'Sở Kế hoạch và Đầu tư TP. Hồ Chí Minh', issueDate: '03/06/2022', expiryDate: '', permanentAddress: '12 Nguyễn Huệ, Quận 1', contactAddress: '12 Nguyễn Huệ, Quận 1', attachmentName: null, status: 'Thay thế', createdAt: '2022-06-03T10:00:00.000Z' },
  { id: 'doc-3', customerId: '5', documentType: 'Căn cước công dân', number: '079000000001', issuingPlace: 'Cục Cảnh sát quản lý hành chính về trật tự xã hội', issueDate: '01/09/2020', expiryDate: '01/09/2030', permanentAddress: '15 Hải Phòng, Hải Châu', contactAddress: '15 Hải Phòng, Hải Châu', attachmentName: null, status: 'Đang hoạt động', createdAt: '2026-12-10T10:00:00.000Z' },
  { id: 'doc-4', customerId: '5', documentType: 'Chứng minh thư', number: '123456789', issuingPlace: 'Công an TP. Đà Nẵng', issueDate: '12/04/2010', expiryDate: '12/04/2020', permanentAddress: '15 Hải Phòng, Hải Châu', contactAddress: '15 Hải Phòng, Hải Châu', attachmentName: null, status: 'Thay thế', createdAt: '2010-04-12T10:00:00.000Z' },
];

export const CUSTOMER_ACTIVITY: Record<string, Activity[]> = {
  'Công ty An Phát': [
    { name: 'System', time: '09/12 · 09:02', text: 'Tạo Case 12351 từ email gửi tới cskh@congty.example và giao cho Trần Hải Nguyên.' },
    { name: ME, time: '07/12 · 15:00', text: 'Đã gửi sao kê chi tiết cho khách hàng.' },
    { name: 'Lê Văn Hùng', time: '01/12 · 15:15', text: 'Đóng Case 12288 sau khi cập nhật địa chỉ liên hệ.' },
  ],
};

export const CASE_EXTRA: Record<string, { description: string; source: string; kind: string; activity: Activity[] }> = {
  '12345': {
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
      { name: 'System', time: '08/12 · 16:45', text: 'Task được tạo từ Case 12338.' },
    ],
  },
};

export const CASE_EMAILS: CaseEmailRecord[] = [
  {
    id: 'email-1',
    parentCaseNum: '12345',
    from: 'kh1@example.com',
    to: SHARED_SUPPORT_EMAIL,
    subject: 'V/v thay đổi tài khoản nhận gốc/lãi - Case 12345',
    sentAt: '08:15 · 07/12/2026',
    body: 'Kính gửi bộ phận CSKH 1P, tôi muốn đề nghị thay đổi tài khoản ngân hàng nhận gốc và lãi từ tài khoản cũ sang tài khoản mới tại ngân hàng ACB. Đính kèm giấy đề nghị có chữ ký xác nhận của tôi để bộ phận hỗ trợ kiểm tra và cập nhật sớm.',
  },
  {
    id: 'email-2',
    parentCaseNum: '12345',
    from: SHARED_SUPPORT_EMAIL,
    to: 'kh1@example.com',
    subject: 'Re: V/v thay đổi tài khoản nhận gốc/lãi - Case 12345',
    sentAt: '10:50 · 07/12/2026',
    body: 'Chào Quý khách, 1P CRM đã tiếp nhận yêu cầu thay đổi tài khoản nhận gốc/lãi theo Case 12345. Hiện tại hồ sơ đang được bộ phận Vận hành kiểm tra đối chiếu, vui lòng bổ sung thêm ảnh chụp CCCD còn hiệu lực để hoàn tất xác minh.',
  },
  {
    id: 'email-3',
    parentCaseNum: '12351',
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
    parentCaseNum: '12345',
    phone: '0901 234 567',
    caller: 'Lê Minh Anh',
    callee: 'Khách hàng 1',
    calledAt: '14:20 · 08/12/2026',
    duration: '03:45',
    status: 'Đã kết nối',
  },
];

export const NOTIFICATIONS = [
  { tag: 'Case', tone: 'green' as const, text: 'Case 12345 đã được giao cho bạn bởi System', time: '5 phút trước' },
  { tag: 'Task', tone: 'blue' as const, text: 'Task “Gọi lại xác nhận hợp đồng” đã được giao cho bạn bởi Lê Văn Hùng (Quản lý)', time: '32 phút trước' },
  { tag: 'Bình luận', tone: 'purple' as const, text: 'Lê Minh Anh đã bình luận trên Case 12338 của bạn', time: '1 giờ trước' },
];
