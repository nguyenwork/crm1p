import { router } from 'expo-router';
import { useState } from 'react';
import { type FilterField } from '../../components/AdvancedFilter';
import { CustomerFormSheet } from '../../components/forms';
import { ListView, type SortOption } from '../../components/listview';
import { ProfileRow } from '../../components/rows';
import { getLatestCustomerDocument } from '../../data/customerDocuments';
import { CUSTOMER_EXTRA, type Customer } from '../../data/mock';
import { useStore } from '../../data/store';
import { C, tones } from '../../theme';

const OPEN = 'Có case mở';
const NONE = 'Không có case mở';

export default function Customers() {
  const { canWriteRecords, loading, customers, cases, customerDocuments } = useStore();
  const [adding, setAdding] = useState(false);
  const openCount = (c: Customer) => cases.filter((i) => (i.customerId ? i.customerId === c.id : i.customer === c.name) && i.status !== 'Closed' && i.status !== 'Cancelled').length;

  const fields: FilterField<Customer, string>[] = [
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

  const sorts: SortOption<Customer>[] = [
    { key: 'name', label: 'Tên A–Z', compare: (a, b) => a.name.localeCompare(b.name, 'vi') },
    { key: 'open', label: 'Nhiều case mở', compare: (a, b) => openCount(b) - openCount(a) },
  ];

  return (
    <ListView
      app="customers"
      items={customers}
      loading={loading}
      keyOf={(c) => c.id}
      searchText={(c) => `${c.name} ${c.phone} ${c.email}`}
      fields={fields}
      quick={{ options: [{ key: OPEN }, { key: NONE }], keyOf: (c) => (openCount(c) ? OPEN : NONE) }}
      sorts={sorts}
      renderRow={(c, index) => {
        const open = openCount(c);
        return (
          <ProfileRow name={c.name} index={index} subline={c.phone}
            badge={{ label: open ? `${open} case đang mở` : NONE, tone: open ? tones.orange : { bg: C.soft, fg: C.muted } }}
            onPress={() => router.push(`/customers/${c.id}`)} />
        );
      }}
      onAdd={canWriteRecords ? () => setAdding(true) : undefined}
      sheet={<CustomerFormSheet visible={adding} onClose={() => setAdding(false)} />}
    />
  );
}
