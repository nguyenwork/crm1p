import { router, useLocalSearchParams } from 'expo-router';
import { LayoutTable } from '../../components/layouttable';
import { useState } from 'react';
import { View } from 'react-native';
import { getApp } from '../../apps/registry';
import { DocumentFormSheet } from '../../components/forms';
import { RecordDetail } from '../../components/layouts';
import { Badge, Button, DetailFieldTable, DetailHeader, Empty, RelationEditButton, Screen } from '../../components/ui';
import { getCustomerDocumentStatus } from '../../data/customerDocuments';
import { useStore } from '../../data/store';
import { tones } from '../../theme';

export default function DocumentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { customerDocuments, customers, deleteCustomerDocument, auditOf } = useStore();
  const [editing, setEditing] = useState(false);
  const app = getApp('documents');
  const doc = customerDocuments.find((d) => d.id === id);
  if (!doc) return <Screen><DetailHeader title={app.label} fallback={app.route} /><Empty text="Không tìm thấy giấy tờ." /></Screen>;

  const customer = customers.find((c) => c.id === doc.customerId);
  const status = getCustomerDocumentStatus(doc, customerDocuments);
  const tone = status === 'Đang hoạt động' ? tones.green : status === 'Hết hạn' ? tones.red : tones.gray;

  return (
    <RecordDetail
      app={app}
      title={doc.documentType}
      audit={auditOf('document', doc.id)}
      badge={<Badge label={status} tone={tone} />}
      menu={{
        confirmTitle: `Xóa ${doc.documentType}?`,
        confirmMessage: 'Không thể hoàn tác.',
        onDelete: () => { deleteCustomerDocument(doc.id); router.dismissTo(app.route); },
      }}
      bottom={<View style={{ flexDirection: 'row' }}><Button variant="primary" label="Sửa" onPress={() => setEditing(true)} /></View>}
      overlays={<DocumentFormSheet visible={editing} document={doc} onClose={() => setEditing(false)} />}
    >
      <LayoutTable app="documents" recordId={doc.id} rows={[
        {
          key: 'customer', label: 'Khách hàng', value: customer?.name ?? 'Không rõ',
          onPress: customer ? () => router.push(`/customers/${customer.id}`) : undefined, locked: !customer,
          rightAction: <RelationEditButton onPress={() => setEditing(true)} label="Đổi khách hàng" />,
        },
        { key: 'number', label: 'Số giấy tờ', value: doc.number, editable: true, onPress: () => setEditing(true) },
        { key: 'place', label: 'Nơi cấp', value: doc.issuingPlace, editable: true, onPress: () => setEditing(true) },
        { key: 'issue', label: 'Ngày cấp', value: doc.issueDate, editable: true, onPress: () => setEditing(true) },
        { key: 'expiry', label: 'Ngày hết hạn', value: doc.expiryDate || 'Không thời hạn', editable: true, onPress: () => setEditing(true) },
        { key: 'permanentAddress', label: 'Thường trú', value: doc.permanentAddress || '—' },
        { key: 'contactAddress', label: 'Liên hệ', value: doc.contactAddress || '—' },
        { key: 'attachmentName', label: 'Tệp đính kèm', value: doc.attachmentName ?? 'Chưa có' },
      ]} />
    </RecordDetail>
  );
}
