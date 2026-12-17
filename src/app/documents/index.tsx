import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { matchesCriteria, SearchWithFilter, type Criterion, type FilterField } from '../../components/AdvancedFilter';
import { Icon } from '../../components/Icon';
import { CalendarDateField, SearchableDropdown } from '../../components/FieldControls';
import { Badge, Card, Empty, ListHeader, Screen, T, font, BottomSheet, Button, Fab, SkeletonList } from '../../components/ui';
import type { Customer, CustomerDocument, CustomerDocumentStatus, IdentityDocumentType } from '../../data/mock';
import { getCustomerDocumentStatus } from '../../data/customerDocuments';
import { useStore } from '../../data/store';
import { parseDay } from '../../dates';
import { C, tones } from '../../theme';
import { GUTTER } from '../../layout';

type DocumentForm = Omit<CustomerDocument, 'id' | 'createdAt' | 'documentType'> & { documentType: IdentityDocumentType | '' };
const emptyForm: DocumentForm = {
  customerId: '',
  documentType: '',
  number: '',
  issuingPlace: '',
  issueDate: '',
  expiryDate: '',
  permanentAddress: '',
  contactAddress: '',
  attachmentName: null,
  status: 'Đang hoạt động',
};

const individualTypes: IdentityDocumentType[] = ['Hộ chiếu', 'Chứng minh thư', 'Căn cước công dân'];
const businessTypes: IdentityDocumentType[] = ['Giấy phép đăng ký kinh doanh'];
const documentStatuses: CustomerDocumentStatus[] = ['Hết hạn', 'Thay thế', 'Đang hoạt động'];
const documentTypes = (customer?: Customer) => customer?.type === 'Doanh nghiệp' ? businessTypes : individualTypes;

type DocFieldId = 'customer' | 'cif' | 'documentType' | 'number' | 'issuingPlace' | 'issueDate' | 'expiryDate' | 'status' | 'permanentAddress' | 'contactAddress';

export default function Documents() {
  const { customerId, documentId } = useLocalSearchParams<{ customerId?: string; documentId?: string }>();
  const { loading, customers, customerDocuments, addCustomerDocument, updateCustomerDocument, deleteCustomerDocument } = useStore();
  const [query, setQuery] = useState('');
  const [criteria, setCriteria] = useState<Criterion<DocFieldId>[]>([]);
  const [form, setForm] = useState<DocumentForm | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const openedDocumentId = useRef<string | null>(null);
  const fromDetail = useRef(false);

  const closeForm = () => {
    if (fromDetail.current) { fromDetail.current = false; router.back(); }
    setForm(null);
    setEditingId(null);
    setError('');
    setConfirmDelete(false);
  };
  const openNew = () => {
    const customer = customers.find((item) => item.id === customerId) ?? customers[0];
    if (!customer) return;
    setEditingId(null);
    setForm({
      ...emptyForm,
      customerId: customer.id,
      documentType: documentTypes(customer)[0] ?? '',
      status: 'Đang hoạt động',
      permanentAddress: customer.permanentAddress,
      contactAddress: customer.contactAddress,
    });
    setError('');
    setConfirmDelete(false);
  };
  const openEdit = (document: CustomerDocument) => {
    setEditingId(document.id);
    setForm({
      customerId: document.customerId,
      documentType: document.documentType,
      status: document.status,
      number: document.number,
      issuingPlace: document.issuingPlace,
      issueDate: document.issueDate,
      expiryDate: document.expiryDate,
      permanentAddress: document.permanentAddress,
      contactAddress: document.contactAddress,
      attachmentName: document.attachmentName,
    });
    setError('');
    setConfirmDelete(false);
  };
  const setField = <K extends keyof DocumentForm>(key: K, value: DocumentForm[K]) =>
    setForm((current) => current ? { ...current, [key]: value } : current);

  useEffect(() => {
    if (!documentId || openedDocumentId.current === documentId) return;
    const document = customerDocuments.find((item) => item.id === documentId);
    if (!document) return;
    openedDocumentId.current = documentId;
    fromDetail.current = true;
    openEdit(document);
  }, [customerDocuments, documentId]);

  const selectCustomer = (customer: Customer) => {
    if (!form) return;
    const types = documentTypes(customer);
    setForm({
      ...form,
      customerId: customer.id,
      documentType: form.documentType && types.includes(form.documentType) ? form.documentType : types[0] ?? '',
      permanentAddress: customer.permanentAddress,
      contactAddress: customer.contactAddress,
    });
  };

  const save = () => {
    if (!form) return;
    const customer = customers.find((item) => item.id === form.customerId);
    const documentType = form.documentType;
    const issueDate = form.issueDate.trim();
    const expiryDate = form.expiryDate.trim();
    const issue = issueDate ? parseDay(issueDate) : null;
    const expiry = expiryDate ? parseDay(expiryDate) : null;
    if (!customer || !documentType || !form.number.trim() || !form.issuingPlace.trim() || !issue) {
      setError('Vui lòng nhập khách hàng, loại giấy tờ, số giấy tờ, nơi cấp và ngày cấp hợp lệ.');
      return;
    }
    if (!documentTypes(customer).includes(documentType)) {
      setError('Loại giấy tờ không phù hợp với loại khách hàng.');
      return;
    }
    if (expiryDate && !expiry) {
      setError('Ngày hết hạn phải theo định dạng dd/mm/yyyy.');
      return;
    }
    if (issue && expiry && expiry < issue) {
      setError('Ngày hết hạn không thể trước ngày cấp.');
      return;
    }

    const values = {
      ...form,
      documentType,
      number: form.number.trim(),
      issuingPlace: form.issuingPlace.trim(),
      issueDate,
      expiryDate,
      permanentAddress: form.permanentAddress.trim(),
      contactAddress: form.contactAddress.trim(),
    };
    if (editingId) updateCustomerDocument(editingId, values);
    else addCustomerDocument(values);
    if (customerId && customerId !== form.customerId) router.replace(`/documents?customerId=${form.customerId}`);
    closeForm();
  };

  const remove = () => {
    if (editingId) deleteCustomerDocument(editingId);
    if (fromDetail.current) { fromDetail.current = false; router.dismissTo('/documents'); }
    closeForm();
  };

  const fields: FilterField<CustomerDocument, DocFieldId>[] = [
    { id: 'customer', label: 'Khách hàng', kind: 'text', getValue: (d) => customers.find((c) => c.id === d.customerId)?.name ?? '' },
    { id: 'cif', label: 'CIF', kind: 'text', getValue: (d) => customers.find((c) => c.id === d.customerId)?.cif ?? '' },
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
    return `${customer?.name ?? ''} ${customer?.cif ?? ''} ${document.documentType} ${document.number}`.toLowerCase().includes(q)
      && matchesCriteria(document, fields, criteria);
  });
  const statusOf = (document: CustomerDocument) => getCustomerDocumentStatus(document, customerDocuments);
  const editingDocument = editingId ? customerDocuments.find((document) => document.id === editingId) : undefined;
  const previewStatus = form?.status ?? editingDocument?.status ?? 'Đang hoạt động';
  const previewTone = previewStatus === 'Đang hoạt động' ? tones.green : previewStatus === 'Hết hạn' ? tones.red : tones.gray;

  return (
    <Screen>
      <ListHeader title="Giấy tờ" subtitle={`${list.length} bản ghi`} addLabel="Thêm giấy tờ" onAdd={openNew} />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 10 }}>
        <SearchWithFilter query={query} onQueryChange={setQuery} placeholder="Tìm khách hàng, CIF, số giấy tờ" fields={fields} criteria={criteria} onCriteriaChange={setCriteria} />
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
              <T size={12.5} color={C.sub}>{customer?.name ?? 'Không rõ khách hàng'} · CIF {customer?.cif ?? '—'}</T>
              <T size={12.5} color={C.muted}>Số giấy tờ: {document.number}</T>
              <T size={12} color={C.muted}>Ngày cấp: {document.issueDate}{document.expiryDate ? ` · Hết hạn: ${document.expiryDate}` : ' · Không thời hạn'}</T>
              <T size={12} color={C.muted}>{document.attachmentName ? `Tệp: ${document.attachmentName}` : 'Chưa có ảnh đính kèm'}</T>
            </Card>
          );
        }}
      />
      <Fab label="Thêm giấy tờ" onPress={openNew} />

      <BottomSheet visible={form !== null} onClose={closeForm} maxHeight="92%" padding={16}>
            <View style={{ gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderColor: C.lineSoft }}>
              <T size={19} w={700}>{editingId ? 'Sửa giấy tờ' : 'Thêm giấy tờ'}</T>
              {confirmDelete ? (
                <View style={{ gap: 8 }}>
                  <T size={12.5} color={C.red}>Xóa bản ghi giấy tờ này? Thao tác không thể hoàn tác.</T>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button label="Hủy" onPress={() => setConfirmDelete(false)} />
                    <Button variant="danger" label="Xác nhận xóa" onPress={remove} />
                  </View>
                </View>
              ) : (
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {editingId && <Button variant="dangerOutline" label="Xóa" onPress={() => { setError(''); setConfirmDelete(true); }} />}
                  <Button label="Hủy" onPress={closeForm} />
                  <Button variant="primary" label="Lưu" onPress={save} />
                </View>
              )}
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 14, paddingTop: 14, paddingBottom: 16 }}>
              <View style={{ gap: 7 }}>
                <T size={13} w={600}>Khách hàng *</T>
                <SearchableDropdown value={form?.customerId ?? ''} placeholder="Tìm khách hàng theo số điện thoại"
                  searchPlaceholder="Nhập số điện thoại hoặc tên khách hàng" emptyText="Không tìm thấy kết quả phù hợp"
                  options={customers.map((customer) => ({
                    value: customer.id,
                    label: `${customer.name} · ${customer.phone}`,
                    searchText: `${customer.phone} ${customer.name} ${customer.cif}`,
                  }))}
                  onChange={(value) => {
                    const selected = customers.find((customer) => customer.id === value);
                    if (selected) selectCustomer(selected);
                  }} />
              </View>
              <View style={{ gap: 7 }}>
                <T size={13} w={600}>Loại giấy tờ tùy thân *</T>
                <SearchableDropdown value={form?.documentType ?? ''} placeholder="Chọn loại giấy tờ"
                  searchPlaceholder="Tìm loại giấy tờ" emptyText="Không tìm thấy loại giấy tờ"
                  options={documentTypes(customers.find((customer) => customer.id === form?.customerId)).map((type) => ({ value: type, label: type }))}
                  onChange={(value) => {
                    const documentType = documentTypes(customers.find((customer) => customer.id === form?.customerId)).find((type) => type === value);
                    if (documentType) setField('documentType', documentType);
                  }} />
              </View>
              <FormField label="Số giấy tờ tùy thân *" value={form?.number ?? ''} onChangeText={(value) => setField('number', value)} />
              <FormField label="Nơi cấp *" value={form?.issuingPlace ?? ''} onChangeText={(value) => setField('issuingPlace', value)} />
              <View style={{ gap: 14 }}>
                <View style={{ gap: 7 }}>
                  <T size={13} w={600}>Ngày cấp *</T>
                  <CalendarDateField value={form?.issueDate ?? ''} onChangeText={(value) => setField('issueDate', value)} />
                </View>
                <View style={{ gap: 7 }}>
                  <T size={13} w={600}>Ngày hết hạn</T>
                  <CalendarDateField value={form?.expiryDate ?? ''} onChangeText={(value) => setField('expiryDate', value)} />
                </View>
              </View>
              <FormField label="Địa chỉ thường trú" value={form?.permanentAddress ?? ''} onChangeText={(value) => setField('permanentAddress', value)} />
              <FormField label="Địa chỉ liên hệ" value={form?.contactAddress ?? ''} onChangeText={(value) => setField('contactAddress', value)} />
              <View style={{ gap: 7 }}>
                <T size={13} w={600}>Trạng thái *</T>
                <SearchableDropdown value={form?.status ?? ''} placeholder="Chọn trạng thái"
                  searchPlaceholder="Tìm trạng thái" options={documentStatuses.map((status) => ({ value: status, label: status }))}
                  onChange={(value) => {
                    const status = documentStatuses.find((option) => option === value);
                    if (status) setField('status', status);
                  }} />
                <Badge label={previewStatus} tone={previewTone} />
              </View>
              <View style={{ gap: 7 }}>
                <T size={13} w={600}>Ảnh giấy tờ</T>
                <Pressable disabled style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: C.line, borderRadius: 12, backgroundColor: C.soft }}>
                  <Icon name="plus" size={16} color={C.muted} />
                  <T size={12.5} color={C.muted}>{form?.attachmentName ?? 'Đính kèm ảnh (chờ kết nối lưu trữ)'}</T>
                </Pressable>
                <T size={12} color={C.muted}>Chức năng tải ảnh sẽ được bật khi có backend lưu trữ.</T>
              </View>
              {error !== '' && <T size={12.5} color={C.red}>{error}</T>}
            </ScrollView>
          </BottomSheet>
    </Screen>
  );
}

function FormField({ label, value, onChangeText, placeholder }: { label: string; value: string; onChangeText: (value: string) => void; placeholder?: string }) {
  return (
    <View style={{ gap: 7 }}>
      <T size={13} w={600}>{label}</T>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder ?? `Nhập ${label.toLowerCase().replace(' *', '')}`}
        placeholderTextColor={C.muted} style={[font(), { minHeight: 44, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, color: C.ink, fontSize: 13 }]} />
    </View>
  );
}

