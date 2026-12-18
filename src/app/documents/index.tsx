import { canCreate } from '../../apps/permissions';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { matchesCriteria, SearchWithFilter, type Criterion, type FilterField } from '../../components/AdvancedFilter';
import { DocumentFormSheet } from '../../components/forms';
import { Badge, Card, Empty, ListHeader, Screen, T, Fab, SkeletonList } from '../../components/ui';
import type { CustomerDocument, CustomerDocumentStatus, IdentityDocumentType } from '../../data/mock';
import { getCustomerDocumentStatus } from '../../data/customerDocuments';
import { useStore } from '../../data/store';
import { C, tones } from '../../theme';
import { GUTTER } from '../../layout';

const individualTypes: IdentityDocumentType[] = ['Hộ chiếu', 'Chứng minh thư', 'Căn cước công dân'];
const businessTypes: IdentityDocumentType[] = ['Giấy phép đăng ký kinh doanh'];
const documentStatuses: CustomerDocumentStatus[] = ['Hết hạn', 'Thay thế', 'Đang hoạt động'];
type DocFieldId = 'customer' | 'cif' | 'documentType' | 'number' | 'issuingPlace' | 'issueDate' | 'expiryDate' | 'status' | 'permanentAddress' | 'contactAddress';

export default function Documents() {
  const { customerId } = useLocalSearchParams<{ customerId?: string }>();
  const { loading, customers, customerDocuments } = useStore();
  const [query, setQuery] = useState('');
  const [criteria, setCriteria] = useState<Criterion<DocFieldId>[]>([]);
  const [adding, setAdding] = useState(false);

  const fields: FilterField<CustomerDocument, DocFieldId>[] = [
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

  const q = query.trim().toLowerCase();
  const list = customerDocuments.filter((document) => {
    if (customerId && document.customerId !== customerId) return false;
    const customer = customers.find((item) => item.id === document.customerId);
    return `${customer?.name ?? ''} ${document.documentType} ${document.number}`.toLowerCase().includes(q)
      && matchesCriteria(document, fields, criteria);
  });
  const statusOf = (document: CustomerDocument) => getCustomerDocumentStatus(document, customerDocuments);

  return (
    <Screen>
      <ListHeader title="Giấy tờ" subtitle={`${list.length} bản ghi`} addLabel="Thêm giấy tờ" onAdd={() => setAdding(true)} />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 10 }}>
        <SearchWithFilter query={query} onQueryChange={setQuery} placeholder="Tìm khách hàng, số giấy tờ" fields={fields} criteria={criteria} onCriteriaChange={setCriteria} />
      </View>
      <FlatList
        data={loading ? [] : list}
        keyExtractor={(document) => document.id}
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 14, paddingBottom: 130, gap: 10 }}
        ListEmptyComponent={loading ? <SkeletonList /> : <Empty text="Chưa có giấy tờ phù hợp." />}
        renderItem={({ item: document }) => {
          const customer = customers.find((item) => item.id === document.customerId);
          const status = statusOf(document);
          const tone = status === 'Đang hoạt động' ? tones.green : status === 'Hết hạn' ? tones.red : tones.gray;
          return (
            <Card onPress={() => router.push(`/documents/${document.id}`)} style={{ gap: 5 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T w={600} style={{ flex: 1 }} numberOfLines={1}>{document.documentType}</T>
                <Badge label={status} tone={tone} />
              </View>
              <T size={12.5} color={C.sub}>{customer?.name ?? 'Không rõ khách hàng'}</T>
              <T size={12.5} color={C.muted}>Số giấy tờ: {document.number}</T>
              <T size={12} color={C.muted}>Ngày cấp: {document.issueDate}{document.expiryDate ? ` · Hết hạn: ${document.expiryDate}` : ' · Không thời hạn'}</T>
              <T size={12} color={C.muted}>{document.attachmentName ? `Tệp: ${document.attachmentName}` : 'Chưa có ảnh đính kèm'}</T>
            </Card>
          );
        }}
      />
      {canCreate('documents') && <Fab label="Thêm giấy tờ" onPress={() => setAdding(true)} />}

      <DocumentFormSheet visible={adding} defaultCustomerId={customerId} onClose={() => setAdding(false)} />
    </Screen>
  );
}
