// Dữ liệu mẫu cho app tùy chỉnh: một app "Hợp đồng" loại Chứng từ để minh họa.
import { defaultFields, type CustomApp, type CustomRecord } from '../apps/custom';

const fields = defaultFields('record');
const insertAt = fields.findIndex((f) => f.id === 'department');
fields.splice(insertAt, 0,
  { id: 'contract_number', label: 'Số hợp đồng', kind: 'text', required: true },
  { id: 'contract_value', label: 'Giá trị (VNĐ)', kind: 'number' },
  { id: 'signed_date', label: 'Ngày ký', kind: 'date' },
  { id: 'contract_status', label: 'Tình trạng', kind: 'select', options: ['Đang hiệu lực', 'Hết hạn', 'Đã thanh lý'] },
);

export const SEED_CUSTOM_APPS: CustomApp[] = [{
  id: 'hop-dong', name: 'Hợp đồng', type: 'record', icon: 'document', comments: true, active: true,
  sortFieldId: 'signed_date', sortOrder: 'desc', searchFieldIds: ['name', 'contract_number'], fields,
}];

const rec = (n: number, name: string, number: string, value: string, signed: string, state: string, dept: string, created: string): CustomRecord => ({
  id: `hd-${n}`, appId: 'hop-dong',
  values: { name, 'contract_number': number, 'contract_value': value, 'signed_date': signed, 'contract_status': state, department: dept, note: '' },
  createdAt: created, createdBy: 'Trần Hải Nguyên', updatedAt: created, updatedBy: 'Trần Hải Nguyên',
});

export const SEED_CUSTOM_RECORDS: CustomRecord[] = [
  rec(1, 'Hợp đồng dịch vụ Công ty An Phát', 'HD-2026-014', '240000000', '12/11/2026', 'Đang hiệu lực', 'customer-service', '2026-11-12T09:15:00'),
  rec(2, 'Hợp đồng tư vấn Nhà Phố Xanh', 'HD-2026-009', '85000000', '03/08/2026', 'Đang hiệu lực', 'operations', '2026-08-03T14:20:00'),
  rec(3, 'Hợp đồng bảo trì Công ty Minh Khang', 'HD-2025-031', '120000000', '20/12/2025', 'Hết hạn', 'accounting', '2025-12-20T10:00:00'),
];
