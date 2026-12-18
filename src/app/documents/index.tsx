import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { type FilterField } from '../../components/AdvancedFilter';
import { DocumentFormSheet } from '../../components/forms';
import { ListView, type SortOption } from '../../components/listview';
import { RecordRow } from '../../components/rows';
import type { CustomerDocument, CustomerDocumentStatus, IdentityDocumentType } from '../../data/mock';
import { getCustomerDocumentStatus } from '../../data/customerDocuments';
import { useStore } from '../../data/store';
import { tones } from '../../theme';

const individualTypes: IdentityDocumentType[] = ['Hộ chiếu', 'Chứng minh thư', 'Căn cước công dân'];
const businessTypes: IdentityDocumentType[] = ['Giấy phép đăng ký kinh doanh'];
const documentStatuses: CustomerDocumentStatus[] = ['Hết hạn', 'Thay thế', 'Đang hoạt động'];
type DocFieldId = 'customer' | 'cif' | 'documentType' | 'number' | 'issuingPlace' | 'issueDate' | 'expiryDate' | 'status' | 'permanentAddress' | 'contactAddress';

export default function Documents() {
  const { customerId } = useLocalSearchParams<{ customerId?: string }>();
  const { loading, customers, customerDocuments } = useStore();
  const [adding, setAdding] = useState(false);
  const statusOf = (d: CustomerDocument) => getCustomerDocumentStatus(d, customerDocuments);
  const ownerOf = (d: CustomerDocument) => customers.find((c) => c.id === d.customerId)?.name ?? 'Không rõ khách hàng';
  const items = customerId ? customerDocuments.filter((d) => d.customerId === customerId) : customerDocuments;

  const fields: FilterField<CustomerDocument, string>[] = [
    { id: 'customer', label: 'Khách hàng', kind: 'text', getValue: (d) => customers.find((c) => c.id === d.customerId)?.name ?? '' },
        { id: 'documentType', label: 'Loại giấy tờ', kind: 'select', options: [...individualTypes, ...businessTypes], getValue: (d) => d.documentType },
    { id: 'number', label: 'Số giấy tờ', kind: 'text', getValue: (d) => d.number },
    { id: 'issuingPlace', label: 'Nơi cấp', kind: 'text', getValue: (d) => d.issuingPlace },
    { id: 'issueDate', label: 'Ngày cấp', kind: 'date', getValue: (d) => d.issueDate },
    { id: 'expiryDate', label: 'Ngày hết hạn', kind: 'date', getValue: (d) => d.expiryDate },
    { id: 'status', label: 'Trạng thái', kind: 'select', options: documentStatuses, getValue: (d) => getCustomerDocumentStatus(d, customerDocuments) },
    { id: 'permanentAddress', label: 'Địa chỉ thường trú', kind: 'text', getValue: (d) => d.permanentAddress },
    { id: 'contactAddress', label: 'Địa chỉ liên hệ', kind: 'text', getValue: (d) => d.contactAddress },
  ];

  const sorts: SortOption<CustomerDocument>[] = [
    { key: 'owner', label: 'Khách hàng A–Z', compare: (a, b) => ownerOf(a).localeCompare(ownerOf(b), 'vi') },
    { key: 'type', label: 'Loại giấy tờ', compare: (a, b) => a.documentType.localeCompare(b.documentType, 'vi') },
  ];

  return (
    <ListView
      app="documents"
      items={items}
      loading={loading}
      keyOf={(d) => d.id}
      searchText={(d) => `${ownerOf(d)} ${d.documentType} ${d.number}`}
      fields={fields}
      quick={{ options: documentStatuses.map((key) => ({ key })), keyOf: statusOf }}
      sorts={sorts}
      renderRow={(d) => {
        const status = statusOf(d);
        const tone = status === 'Đang hoạt động' ? tones.green : status === 'Hết hạn' ? tones.red : tones.gray;
        return (
          <RecordRow type={d.documentType} badge={{ label: status, tone }} owner={ownerOf(d)} number={d.number}
            dates={`Ngày cấp: ${d.issueDate}${d.expiryDate ? ` · Hết hạn: ${d.expiryDate}` : ' · Không thời hạn'}`}
            note={d.attachmentName ? `Tệp: ${d.attachmentName}` : 'Chưa có ảnh đính kèm'}
            onPress={() => router.push(`/documents/${d.id}`)} />
        );
      }}
      onAdd={() => setAdding(true)}
      sheet={<DocumentFormSheet visible={adding} defaultCustomerId={customerId} onClose={() => setAdding(false)} />}
    />
  );
}
