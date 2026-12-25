// Trường dựng sẵn (viết cứng trong code) của các app hệ thống, theo đúng thứ tự mặc định ở khung trường màn chi tiết.
// `id` trùng với `key` của dòng trong DetailFieldTable để áp thứ tự layout. Trường bổ sung do quản trị viên thêm
// được lưu ở store (`appConfigs`) và nối vào sau các trường này.
import type { CustomField, FieldKind } from './custom';
import type { AppId } from './registry';

const f = (id: string, label: string, kind: FieldKind = 'text', options?: string[]): CustomField => ({ id, label, kind, options, system: true });

export const SYSTEM_FIELDS: Record<AppId, CustomField[]> = {
  customers: [
    f('name', 'Tên khách hàng'), f('type', 'Loại khách hàng', 'select', ['Cá nhân', 'Doanh nghiệp']), f('cif', 'Mã CIF'),
    f('phone', 'Điện thoại', 'phone'), f('email', 'Email', 'email'), f('birthDate', 'Ngày sinh', 'date'), f('region', 'Khu vực'),
    f('documentType', 'Loại giấy tờ'), f('documentNumber', 'Số giấy tờ'), f('issuingPlace', 'Nơi cấp'), f('issueDate', 'Ngày cấp', 'date'),
    f('expiryDate', 'Ngày hết hạn', 'date'), f('permanentAddress', 'Địa chỉ thường trú'), f('contactAddress', 'Địa chỉ liên hệ'),
  ],
  cases: [
    f('customer', 'Khách hàng'), f('phone', 'Điện thoại', 'phone'), f('email', 'Email', 'email'), f('department', 'Bộ phận', 'department'),
    f('source', 'Nguồn tiếp nhận', 'select'), f('kind', 'Loại', 'select'), f('priority', 'Mức độ ưu tiên', 'select'), f('product', 'Sản phẩm', 'select'),
    f('contactReason', 'Lý do liên hệ', 'longtext'), f('resolution', 'Nội dung xử lý', 'longtext'), f('notes', 'Ghi chú', 'longtext'), f('attachmentName', 'File đính kèm'),
  ],
  tasks: [f('case', 'Liên quan'), f('customer', 'Khách hàng'), f('prio', 'Mức độ ưu tiên', 'select'), f('due', 'Hạn hoàn thành', 'date')],
  documents: [f('customer', 'Khách hàng'), f('number', 'Số giấy tờ'), f('place', 'Nơi cấp'), f('issue', 'Ngày cấp', 'date'), f('expiry', 'Ngày hết hạn', 'date'),
    f('permanentAddress', 'Thường trú'), f('contactAddress', 'Liên hệ'), f('attachmentName', 'Tệp đính kèm')],
  users: [
    f('position', 'Chức vụ'), f('username', 'Tên đăng nhập'), f('password', 'Mật khẩu'), f('email', 'Email', 'email'), f('phone', 'Điện thoại', 'phone'),
    f('department', 'Bộ phận', 'department'), f('access', 'Quyền truy cập', 'select'), f('active', 'Hoạt động', 'select'),
  ],
  chats: [f('visitorName', 'Tên khách'), f('phone', 'Điện thoại', 'phone'), f('email', 'Email', 'email'), f('status', 'Trạng thái', 'select', ['Hàng chờ', 'Đang mở', 'Đã đóng']), f('agent', 'Agent phụ trách'), f('department', 'Bộ phận', 'department'), f('startedAt', 'Bắt đầu lúc')],
  calls: [f('callee', 'Người nhận'), f('phone', 'Điện thoại', 'phone'), f('caller', 'Người gọi'), f('calledAt', 'Thời điểm gọi'), f('duration', 'Thời lượng'), f('status', 'Trạng thái', 'select', ['Đang gọi', 'Đã kết thúc', 'Đã kết nối', 'Đã ghi nhận cuộc gọi']), f('case', 'Case')],
  departments: [f('description', 'Mô tả', 'longtext'), f('caseCount', 'Số lượng case')],
};
