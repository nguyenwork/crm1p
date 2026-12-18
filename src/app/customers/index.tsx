import { canCreate } from '../../apps/permissions';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { matchesCriteria, SearchWithFilter, type Criterion, type FilterField } from '../../components/AdvancedFilter';
import { Avatar, Badge, Card, Empty, initials, ListHeader, Screen, SkeletonList, T, Fab } from '../../components/ui';
import { getLatestCustomerDocument } from '../../data/customerDocuments';
import { CUSTOMER_EXTRA, type Customer } from '../../data/mock';
import { useStore } from '../../data/store';
import { CustomerFormSheet } from '../../components/forms';
import { GUTTER } from '../../layout';
import { avatarTones, C, tones } from '../../theme';

type FieldId =
  | 'name' | 'type' | 'phone' | 'email' | 'birthDate' | 'createdAt' | 'cif' | 'region'
  | 'documentType' | 'documentNumber' | 'issuingPlace' | 'issueDate' | 'expiryDate'
  | 'permanentAddress' | 'contactAddress' | 'contact' | 'owner';

export default function Customers() {
  const { loading, customers, cases, customerDocuments } = useStore();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const [criteria, setCriteria] = useState<Criterion<FieldId>[]>([]);
  const q = query.trim().toLowerCase();

  const fields: FilterField<Customer, FieldId>[] = [
    { id: 'name', label: 'Tên khách hàng', kind: 'text', getValue: (customer) => customer.name },
    { id: 'type', label: 'Loại khách hàng', kind: 'select', options: ['Doanh nghiệp', 'Cá nhân'], getValue: (customer) => customer.type },
    { id: 'cif', label: 'CIF', kind: 'text', getValue: (customer) => customer.cif },
    { id: 'region', label: 'Khu vực', kind: 'text', getValue: (customer) => customer.region },
    { id: 'phone', label: 'Số điện thoại', kind: 'text', getValue: (customer) => customer.phone },
    { id: 'email', label: 'Email', kind: 'text', getValue: (customer) => customer.email },
    { id: 'birthDate', label: 'Ngày sinh', kind: 'date', getValue: (customer) => customer.birthDate },
    { id: 'createdAt', label: 'Ngày tạo bản ghi', kind: 'date', getValue: (customer) => customer.createdAt },
    { id: 'documentType', label: 'Loại giấy tờ tùy thân', kind: 'text', getValue: (customer) => getLatestCustomerDocument(customerDocuments, customer.id)?.documentType ?? customer.documentType ?? null },
    { id: 'documentNumber', label: 'Số giấy tờ tùy thân', kind: 'text', getValue: (customer) => getLatestCustomerDocument(customerDocuments, customer.id)?.number ?? customer.documentNumber ?? null },
    { id: 'issuingPlace', label: 'Nơi cấp', kind: 'text', getValue: (customer) => getLatestCustomerDocument(customerDocuments, customer.id)?.issuingPlace ?? customer.documentIssuingPlace ?? null },
    { id: 'issueDate', label: 'Ngày cấp', kind: 'date', getValue: (customer) => getLatestCustomerDocument(customerDocuments, customer.id)?.issueDate ?? customer.documentIssueDate ?? null },
    { id: 'expiryDate', label: 'Ngày hết hạn', kind: 'date', getValue: (customer) => getLatestCustomerDocument(customerDocuments, customer.id)?.expiryDate || customer.documentExpiryDate || null },
    { id: 'permanentAddress', label: 'Địa chỉ thường trú', kind: 'text', getValue: (customer) => getLatestCustomerDocument(customerDocuments, customer.id)?.permanentAddress || customer.permanentAddress },
    { id: 'contactAddress', label: 'Địa chỉ liên hệ', kind: 'text', getValue: (customer) => getLatestCustomerDocument(customerDocuments, customer.id)?.contactAddress || customer.contactAddress },
    { id: 'contact', label: 'Liên hệ chính', kind: 'text', getValue: (customer) => CUSTOMER_EXTRA[customer.name]?.contact ?? null },
    { id: 'owner', label: 'Phụ trách', kind: 'text', getValue: (customer) => CUSTOMER_EXTRA[customer.name]?.owner ?? null },
  ];

  const list = customers.filter((customer) =>
    `${customer.name} ${customer.phone} ${customer.email}`.toLowerCase().includes(q)
    && matchesCriteria(customer, fields, criteria),
  );

  return (
    <Screen>
      <ListHeader title="Khách hàng" subtitle={`${list.length} khách hàng`} addLabel="Thêm khách hàng" />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 10 }}>
        <SearchWithFilter
          query={query}
          onQueryChange={setQuery}
          placeholder="Tìm tên, số điện thoại, email"
          fields={fields}
          criteria={criteria}
          onCriteriaChange={setCriteria}
        />
      </View>

      <FlatList
        data={loading ? [] : list}
        keyExtractor={(customer) => customer.id}
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 14, paddingBottom: 130, gap: 10 }}
        ListEmptyComponent={loading ? <SkeletonList /> : <Empty text="Không có khách hàng nào phù hợp." />}
        renderItem={({ item: customer, index }) => {
          const open = cases.filter((item) => item.customer === customer.name && item.status !== 'Closed' && item.status !== 'Cancelled').length;
          return (
            <Card onPress={() => router.push(`/customers/${customer.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
              <Avatar text={initials(customer.name)} tone={avatarTones[index % avatarTones.length]} size={44} />
              <View style={{ flex: 1 }}>
                <T w={600} numberOfLines={1}>{customer.name}</T>
                <T size={12.5} color={C.muted}>{customer.phone}</T>
              </View>
              <Badge label={open ? `${open} case đang mở` : 'Không có case mở'} tone={open ? tones.orange : { bg: C.soft, fg: C.muted }} />
            </Card>
          );
        }}
      />
      {canCreate('customers') && <Fab label="Thêm khách hàng" onPress={() => setAdding(true)} />}
      <CustomerFormSheet visible={adding} onClose={() => setAdding(false)} />
    </Screen>
  );
}
