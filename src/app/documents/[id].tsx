import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { DocumentFormSheet } from '../../components/forms';
import { ActionRow, Badge, BottomBar, Button, DetailHeader, Empty, InfoTable, Screen, T } from '../../components/ui';
import { getCustomerDocumentStatus } from '../../data/customerDocuments';
import { useStore } from '../../data/store';
import { C, tones } from '../../theme';
import { GUTTER } from '../../layout';

export default function DocumentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { customerDocuments, customers, deleteCustomerDocument } = useStore();
  const [editing, setEditing] = useState(false);
  const doc = customerDocuments.find((d) => d.id === id);
  if (!doc) return <Screen><DetailHeader title="Giấy tờ" fallback="/documents" /><Empty text="Không tìm thấy giấy tờ." /></Screen>;

  const customer = customers.find((c) => c.id === doc.customerId);
  const status = getCustomerDocumentStatus(doc, customerDocuments);
  const tone = status === 'Đang hoạt động' ? tones.green : status === 'Hết hạn' ? tones.red : tones.gray;

  return (
    <Screen>
      <DetailHeader title="Giấy tờ" fallback="/documents" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 24, gap: 16 }}>
        <View style={{ gap: 10, alignItems: 'flex-start' }}>
          <T size={20} w={700}>{doc.documentType}</T>
          <Badge label={status} tone={tone} />
        </View>
        <ActionRow
          phone={customer?.phone} email={customer?.email}
          onCall={() => Linking.openURL(`tel:${customer!.phone.replace(/\s/g, '')}`)}
          onEmail={() => Linking.openURL(`mailto:${customer!.email}`)}
          menu={{
            confirmTitle: `Xóa ${doc.documentType}?`,
            confirmMessage: 'Không thể hoàn tác.',
            onDelete: () => { deleteCustomerDocument(doc.id); router.dismissTo('/documents'); },
          }}
        />
        <InfoTable rows={[
          { label: 'Khách hàng', value: customer?.name ?? 'Không rõ', onPress: customer && (() => router.push(`/customers/${customer.id}`)) },
          { label: 'Số giấy tờ', value: doc.number },
          { label: 'Nơi cấp', value: doc.issuingPlace },
          { label: 'Ngày cấp', value: doc.issueDate },
          { label: 'Ngày hết hạn', value: doc.expiryDate || 'Không thời hạn' },
        ]} />
        <InfoTable rows={[
          { label: 'Thường trú', value: doc.permanentAddress || '—' },
          { label: 'Liên hệ', value: doc.contactAddress || '—' },
          { label: 'Tệp đính kèm', value: doc.attachmentName ?? 'Chưa có' },
        ]} />
      </ScrollView>
      <BottomBar>
        <View style={{ flexDirection: 'row' }}>
          <Button variant="primary" label="Sửa" onPress={() => setEditing(true)} />
        </View>
      </BottomBar>
      <DocumentFormSheet visible={editing} document={doc} onClose={() => setEditing(false)} />
    </Screen>
  );
}
