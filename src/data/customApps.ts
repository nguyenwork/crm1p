// Dữ liệu mẫu cho app tùy chỉnh (chế độ không nối API): app "Hợp đồng" loại Chứng từ, 20 hợp đồng gắn với 7 khách hàng.
// Khớp với backend/src/demo-data.ts (dùng khi nối API).
import { CASES, CASE_CALLS, CUSTOMERS } from './mock';
import { CHATS, matchCustomer } from './chats';
import { type CustomApp, type CustomField, type CustomRecord, type CustomRelation, type RelationLink } from '../apps/custom';

const auto = (id: string, label: string, kind: 'datetime' | 'user'): CustomField => ({ id, label, kind, system: true, auto: true });

// Hợp đồng không có trường Bộ phận.
const fields: CustomField[] = [
  { id: 'name', label: 'Số hợp đồng', kind: 'text', required: true, system: true },
  { id: 'status', label: 'Trạng thái', kind: 'select', options: ['Nháp', 'Chờ ký', 'Đang hiệu lực', 'Đáo hạn', 'Đã thanh lý', 'Đã hủy'], required: true },
  { id: 'contract_type', label: 'Loại hợp đồng', kind: 'select', options: ['KSInvest', 'KSHPlus', 'KSCoop', 'Bond'], required: true },
  { id: 'contract_value', label: 'Giá trị hợp đồng (VNĐ)', kind: 'number' },
  { id: 'signed_date', label: 'Ngày ký', kind: 'date' },
  { id: 'maturity_date', label: 'Ngày đáo hạn', kind: 'date' },
  { id: 'contract_file', label: 'File hợp đồng', kind: 'file' },
  { id: 'note', label: 'Ghi chú', kind: 'longtext', system: true },
  auto('createdAt', 'Ngày tạo', 'datetime'), auto('createdBy', 'Tạo bởi', 'user'),
  auto('updatedAt', 'Chỉnh sửa lúc', 'datetime'), auto('updatedBy', 'Chỉnh sửa bởi', 'user'),
  { id: 'customer', label: 'Khách hàng', kind: 'relation', relationId: 'rel-hd-kh', side: 'b' },
];

export const SEED_CUSTOM_APPS: CustomApp[] = [{
  id: 'hop-dong', name: 'Hợp đồng', type: 'record', icon: 'document', comments: true, active: true,
  sortFieldId: 'signed_date', sortOrder: 'desc', searchFieldIds: ['name'], fields,
}];

/** Quan hệ 1-n: một khách hàng có nhiều hợp đồng; hợp đồng hiển thị thành tab ở màn chi tiết khách hàng. */
export const SEED_RELATIONS: CustomRelation[] = [
  { id: 'rel-hd-kh', appA: 'customers', appB: 'hop-dong', type: '1-n', nameA: 'contracts', nameB: 'customer' },
  // Một khách hàng có thể chat nhiều lần; một cuộc chat có thể phát sinh nhiều case.
  { id: 'rel-chat-kh', appA: 'customers', appB: 'chats', type: '1-n', nameA: 'chats', nameB: 'customer' },
  { id: 'rel-chat-case', appA: 'chats', appB: 'cases', type: '1-n', nameA: 'cases', nameB: 'chat' },
  // Cuộc gọi thuộc về một khách hàng: lịch sử tương tác nằm ở bản ghi khách hàng.
  { id: 'rel-call-kh', appA: 'customers', appB: 'calls', type: '1-n', nameA: 'calls', nameB: 'customer' },
];
export const SEED_RELATION_FIELDS: Record<string, CustomField[]> = {
  customers: [
    { id: 'contracts', label: 'Hợp đồng', kind: 'relation', relationId: 'rel-hd-kh', side: 'a', showTab: true },
    { id: 'chats', label: 'Chat', kind: 'relation', relationId: 'rel-chat-kh', side: 'a', showTab: true },
    { id: 'calls', label: 'Cuộc gọi', kind: 'relation', relationId: 'rel-call-kh', side: 'a', showTab: true },
  ],
  chats: [
    { id: 'customer', label: 'Khách hàng', kind: 'relation', relationId: 'rel-chat-kh', side: 'b' },
    { id: 'cases', label: 'Case', kind: 'relation', relationId: 'rel-chat-case', side: 'a', showTab: true },
  ],
  cases: [{ id: 'chat', label: 'Chat', kind: 'relation', relationId: 'rel-chat-case', side: 'b' }],
  calls: [{ id: 'customer', label: 'Khách hàng', kind: 'relation', relationId: 'rel-call-kh', side: 'b' }],
};

// [khách hàng, số hợp đồng, loại, giá trị, ngày ký, ngày đáo hạn, trạng thái, file, ghi chú, tạo lúc]
const ROWS: [string, string, string, string, string, string, string, string, string, string][] = [
  ['1', "HD-001/2024 · KSInvest", 'KSInvest', '1200000000', '15/03/2024', '15/03/2026', 'Đang hiệu lực', 'HD-001-2024-KSInvest.pdf', "Kỳ hạn 24 tháng, trả lãi hằng quý.", '2024-03-15T09:00:00'],
  ['1', "HD-002/2025 · Bond", 'Bond', '3000000000', '01/06/2025', '01/06/2028', 'Đang hiệu lực', 'HD-002-2025-Bond.pdf', "", '2025-06-01T09:00:00'],
  ['1', "HD-003/2026 · KSCoop", 'KSCoop', '500000000', '20/11/2026', '20/11/2027', 'Chờ ký', 'HD-003-2026-KSCoop.pdf', "Chờ pháp chế xác nhận điều khoản.", '2026-11-20T09:00:00'],
  ['2', "HD-004/2025 · KSHPlus", 'KSHPlus', '800000000', '10/01/2025', '10/07/2026', 'Đang hiệu lực', 'HD-004-2025-KSHPlus.pdf', "", '2025-01-10T09:00:00'],
  ['3', "HD-005/2023 · KSInvest", 'KSInvest', '2500000000', '05/09/2023', '05/09/2026', 'Đang hiệu lực', 'HD-005-2023-KSInvest.pdf', "Đã tái tục một lần.", '2023-09-05T09:00:00'],
  ['3', "HD-006/2024 · KSCoop", 'KSCoop', '400000000', '01/02/2024', '01/02/2025', 'Đáo hạn', 'HD-006-2024-KSCoop.pdf', "Đáo hạn 01/02/2025, chờ tất toán.", '2024-02-01T09:00:00'],
  ['4', "HD-007/2022 · Bond", 'Bond', '5000000000', '12/12/2022', '12/12/2026', 'Đang hiệu lực', 'HD-007-2022-Bond.pdf', "", '2022-12-12T09:00:00'],
  ['4', "HD-008/2023 · KSInvest", 'KSInvest', '1500000000', '20/05/2023', '20/05/2025', 'Đã thanh lý', 'HD-008-2023-KSInvest.pdf', "Thanh lý đúng hạn.", '2023-05-20T09:00:00'],
  ['4', "HD-009/2025 · KSHPlus", 'KSHPlus', '650000000', '18/08/2025', '18/08/2026', 'Đang hiệu lực', 'HD-009-2025-KSHPlus.pdf', "", '2025-08-18T09:00:00'],
  ['4', "HD-010/2026 · KSCoop", 'KSCoop', '300000000', '01/12/2026', '01/12/2027', 'Nháp', 'HD-010-2026-KSCoop.pdf', "Đang soạn thảo.", '2026-12-01T09:00:00'],
  ['5', "HD-011/2025 · KSInvest", 'KSInvest', '200000000', '02/10/2025', '02/10/2026', 'Đang hiệu lực', 'HD-011-2025-KSInvest.pdf', "", '2025-10-02T09:00:00'],
  ['6', "HD-012/2024 · KSInvest", 'KSInvest', '900000000', '07/07/2024', '07/07/2026', 'Đang hiệu lực', 'HD-012-2024-KSInvest.pdf', "", '2024-07-07T09:00:00'],
  ['6', "HD-013/2024 · KSHPlus", 'KSHPlus', '450000000', '15/01/2024', '15/01/2025', 'Đã thanh lý', 'HD-013-2024-KSHPlus.pdf', "", '2024-01-15T09:00:00'],
  ['6', "HD-014/2025 · Bond", 'Bond', '1800000000', '30/03/2025', '30/03/2027', 'Đang hiệu lực', 'HD-014-2025-Bond.pdf', "Lãi suất thả nổi theo quý.", '2025-03-30T09:00:00'],
  ['6', "HD-015/2023 · KSCoop", 'KSCoop', '350000000', '11/11/2023', '11/11/2024', 'Đã hủy', 'HD-015-2023-KSCoop.pdf', "Khách hàng hủy trước ngày hiệu lực.", '2023-11-11T09:00:00'],
  ['6', "HD-016/2026 · KSInvest", 'KSInvest', '700000000', '14/02/2026', '14/08/2027', 'Đang hiệu lực', 'HD-016-2026-KSInvest.pdf', "", '2026-02-14T09:00:00'],
  ['7', "HD-017/2025 · KSHPlus", 'KSHPlus', '1100000000', '04/04/2025', '04/04/2027', 'Đang hiệu lực', 'HD-017-2025-KSHPlus.pdf', "", '2025-04-04T09:00:00'],
  ['7', "HD-018/2024 · Bond", 'Bond', '2200000000', '09/09/2024', '09/09/2026', 'Đang hiệu lực', 'HD-018-2024-Bond.pdf', "", '2024-09-09T09:00:00'],
  ['7', "HD-019/2023 · KSInvest", 'KSInvest', '600000000', '25/12/2023', '25/12/2024', 'Đáo hạn', 'HD-019-2023-KSInvest.pdf', "Khách hàng chưa nhận gốc.", '2023-12-25T09:00:00'],
  ['7', "HD-020/2026 · KSCoop", 'KSCoop', '250000000', '10/12/2026', '10/12/2027', 'Chờ ký', 'HD-020-2026-KSCoop.pdf', "", '2026-12-10T09:00:00']
];

export const SEED_CUSTOM_RECORDS: CustomRecord[] = ROWS.map(([, name, type, value, signed, maturity, status, file, note, created], i) => ({
  id: `hd-${i + 1}`, appId: 'hop-dong',
  values: { name, status, contract_type: type, contract_value: value, signed_date: signed, maturity_date: maturity, contract_file: file, note },
  createdAt: created, createdBy: 'Trần Hải Nguyên', updatedAt: created, updatedBy: 'Trần Hải Nguyên',
}));

const customerOfCase = (num: string) => { const name = CASES.find((c) => c.num === num)?.customer; return CUSTOMERS.find((c) => c.name === name)?.id; };
export const SEED_RELATION_LINKS: RelationLink[] = [
  ...ROWS.map(([customerId], i): RelationLink => ({ relId: 'rel-hd-kh', aId: customerId, bId: `hd-${i + 1}` })),
  ...CHATS.flatMap((chat): RelationLink[] => { const c = matchCustomer(CUSTOMERS, chat); return c ? [{ relId: 'rel-chat-kh', aId: c.id, bId: chat.id }] : []; }),
  { relId: 'rel-chat-case', aId: 'chat-5', bId: '12335' },
  ...CASE_CALLS.flatMap((call): RelationLink[] => { const id = customerOfCase(call.parentCaseNum) ?? matchCustomer(CUSTOMERS, { phone: call.phone, email: '' })?.id; return id ? [{ relId: 'rel-call-kh', aId: id, bId: call.id }] : []; }),
];
