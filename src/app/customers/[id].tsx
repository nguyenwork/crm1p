import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Icon, type IconName } from '../../components/Icon';
import { CaseCard, isOverdue, TaskCard } from '../../components/cards';
import { CalendarDateField, SearchableDropdown } from '../../components/FieldControls';
import { FilterBar } from '../../components/FilterBar';
import type { DateValue } from '../../components/DateFilter';
import { ActivityList, Avatar, Badge, Card, DetailHeader, Empty, initials, Screen, SearchBox, T, Tabs, font } from '../../components/ui';
import { CUSTOMER_ACTIVITY, VIETNAM_REGIONS, type Customer, type IdentityDocumentType } from '../../data/mock';
import { getCustomerDocumentStatus, getLatestCustomerDocument } from '../../data/customerDocuments';
import { useStore } from '../../data/store';
import { inRange, parseDay, PRESETS, type PresetKey } from '../../dates';
import { avatarTones, C, caseStatus, documentStatusDots, taskStatus, tones, type CaseStatus, type TaskStatus } from '../../theme';
import { GUTTER, LABEL_COL } from '../../layout';

type CustomerTab = 'info' | 'doc' | 'act' | 'case' | 'task';
type CustomerForm = {
  phone: string;
  email: string;
  birthDate: string;
  region: string;
  documentType: IdentityDocumentType | '';
  documentNumber: string;
  issuingPlace: string;
  issueDate: string;
  expiryDate: string;
  permanentAddress: string;
  contactAddress: string;
};

const individualTypes: IdentityDocumentType[] = ['Hộ chiếu', 'Chứng minh thư', 'Căn cước công dân'];
const businessTypes: IdentityDocumentType[] = ['Giấy phép đăng ký kinh doanh'];
const CUSTOMER_FIELD_LABELS: Record<keyof CustomerForm, string> = {
  phone: 'Điện thoại',
  email: 'Email',
  birthDate: 'Ngày sinh',
  region: 'Khu vực',
  documentType: 'Loại giấy tờ',
  documentNumber: 'Số giấy tờ',
  issuingPlace: 'Nơi cấp',
  issueDate: 'Ngày cấp',
  expiryDate: 'Ngày hết hạn',
  permanentAddress: 'Địa chỉ thường trú',
  contactAddress: 'Địa chỉ liên hệ',
};
const dateRange = (value: DateValue) =>
  typeof value !== 'string' ? value : value === 'all' || value === 'overdue' ? null : PRESETS[value as PresetKey];

export default function CustomerDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { customers, cases, tasks, customerDocuments, customerHistory, updateCustomer, updateCustomerDocument } = useStore();
  const [tab, setTab] = useState<CustomerTab>('info');
  const [form, setForm] = useState<CustomerForm | null>(null);
  const [editingField, setEditingField] = useState<keyof CustomerForm | null>(null);
  const [formError, setFormError] = useState('');
  const [caseQuery, setCaseQuery] = useState('');
  const [caseStatuses, setCaseStatuses] = useState<string[]>([]);
  const [caseDate, setCaseDate] = useState<DateValue>('all');
  const [documentQuery, setDocumentQuery] = useState('');
  const [documentStatuses, setDocumentStatuses] = useState<string[]>([]);
  const [documentDate, setDocumentDate] = useState<DateValue>('all');
  const [taskQuery, setTaskQuery] = useState('');
  const [taskStatuses, setTaskStatuses] = useState<string[]>([]);
  const [taskDate, setTaskDate] = useState<DateValue>('all');
  const c = customers.find((x) => x.id === id);
  if (!c) return <Screen><DetailHeader title="Khách hàng" fallback="/customers" /><Empty text="Không tìm thấy khách hàng." /></Screen>;

  const customerDocs = customerDocuments.filter((document) => document.customerId === c.id);
  const latestDocument = getLatestCustomerDocument(customerDocuments, c.id);
  const own = cases.filter((x) => x.customer === c.name);
  const ownTasks = tasks.filter((task) => task.customer === c.name);
  const docsHistory = customerHistory[c.id] ?? [];
  const legacyActivity = CUSTOMER_ACTIVITY[c.name] ?? [];
  const infoValues: CustomerForm = {
    phone: c.phone,
    email: c.email,
    birthDate: c.birthDate ?? '',
    region: c.region,
    documentType: latestDocument?.documentType ?? c.documentType ?? '',
    documentNumber: latestDocument?.number ?? c.documentNumber ?? '',
    issuingPlace: latestDocument?.issuingPlace ?? c.documentIssuingPlace ?? '',
    issueDate: latestDocument?.issueDate ?? c.documentIssueDate ?? '',
    expiryDate: latestDocument?.expiryDate ?? c.documentExpiryDate ?? '',
    permanentAddress: latestDocument?.permanentAddress || c.permanentAddress,
    contactAddress: latestDocument?.contactAddress || c.contactAddress,
  };
  const setFormField = <K extends keyof CustomerForm>(key: K, value: CustomerForm[K]) =>
    setForm((current) => current ? { ...current, [key]: value } : current);
  const updateEditorValue = (value: string) => {
    if (!editingField) return;
    if (editingField === 'documentType') {
      const documentType = (c.type === 'Doanh nghiệp' ? businessTypes : individualTypes).find((type) => type === value);
      if (documentType) setFormField('documentType', documentType);
      return;
    }
    setFormField(editingField, value);
  };

  const openEditor = (field: keyof CustomerForm) => {
    setForm({
      ...infoValues,
    });
    setEditingField(field);
    setFormError('');
  };

  const saveCustomer = () => {
    if (!form || !editingField) return;
    const value = typeof form[editingField] === 'string' ? form[editingField].trim() : '';
    const dateField = editingField === 'birthDate' || editingField === 'issueDate' || editingField === 'expiryDate';
    if (dateField && value && !parseDay(value)) {
      setFormError('Nhập ngày theo định dạng dd/mm/yyyy.');
      return;
    }
    if (['documentType', 'documentNumber', 'issuingPlace', 'issueDate'].includes(editingField) && !value) {
      setFormError('Trường này không được để trống.');
      return;
    }
    if (editingField === 'issueDate' && form.expiryDate && parseDay(form.expiryDate) && parseDay(form.expiryDate)! < parseDay(value)!) {
      setFormError('Ngày hết hạn không thể trước ngày cấp.');
      return;
    }
    if (editingField === 'expiryDate' && value && parseDay(form.issueDate) && parseDay(value)! < parseDay(form.issueDate)!) {
      setFormError('Ngày hết hạn không thể trước ngày cấp.');
      return;
    }

    if (latestDocument && ['documentType', 'documentNumber', 'issuingPlace', 'issueDate', 'expiryDate', 'permanentAddress', 'contactAddress'].includes(editingField)) {
      const documentValues = {
        ...latestDocument,
        documentType: form.documentType && (c.type === 'Doanh nghiệp' ? businessTypes : individualTypes).includes(form.documentType) ? form.documentType : latestDocument.documentType,
        number: form.documentNumber.trim(),
        issuingPlace: form.issuingPlace.trim(),
        issueDate: form.issueDate.trim(),
        expiryDate: form.expiryDate.trim(),
        permanentAddress: form.permanentAddress.trim(),
        contactAddress: form.contactAddress.trim(),
      };
      updateCustomerDocument(latestDocument.id, documentValues);
    } else {
      switch (editingField) {
        case 'phone': updateCustomer(c.id, { phone: value }); break;
        case 'email': updateCustomer(c.id, { email: value }); break;
        case 'birthDate': updateCustomer(c.id, { birthDate: value || null }); break;
        case 'region': updateCustomer(c.id, { region: value }); break;
        case 'documentType': {
          const documentType = (c.type === 'Doanh nghiệp' ? businessTypes : individualTypes).find((type) => type === value);
          if (documentType) updateCustomer(c.id, { documentType });
          break;
        }
        case 'documentNumber': updateCustomer(c.id, { documentNumber: value }); break;
        case 'issuingPlace': updateCustomer(c.id, { documentIssuingPlace: value }); break;
        case 'issueDate': updateCustomer(c.id, { documentIssueDate: value }); break;
        case 'expiryDate': updateCustomer(c.id, { documentExpiryDate: value }); break;
        case 'permanentAddress': updateCustomer(c.id, { permanentAddress: value }); break;
        case 'contactAddress': updateCustomer(c.id, { contactAddress: value }); break;
      }
    }
    setForm(null);
    setEditingField(null);
    setFormError('');
  };

  const caseQ = caseQuery.trim().toLowerCase();
  const caseRange = dateRange(caseDate);
  const matchedCases = own.filter((item) => {
    const created = parseDay(item.created);
    return (!caseRange || Boolean(created && inRange(created, caseRange)))
      && `${item.title} ${item.num}`.toLowerCase().includes(caseQ);
  });
  const visibleCases = matchedCases.filter((item) => caseStatuses.length === 0 || caseStatuses.includes(item.status));
  const caseFilterStatuses = (Object.keys(caseStatus) as CaseStatus[]).map((status) => ({
    key: status, dot: caseStatus[status].dot, count: matchedCases.filter((item) => item.status === status).length,
  }));

  const documentQ = documentQuery.trim().toLowerCase();
  const documentRange = dateRange(documentDate);
  const matchedDocuments = customerDocs.filter((document) => {
    const issue = parseDay(document.issueDate);
    return (!documentRange || Boolean(issue && inRange(issue, documentRange)))
      && `${document.documentType} ${document.number} ${document.issuingPlace}`.toLowerCase().includes(documentQ);
  });
  const documentStatusesAvailable = ['Hết hạn', 'Thay thế', 'Đang hoạt động'];
  const documentFilterStatuses = documentStatusesAvailable.map((status) => ({
    key: status,
    dot: status === 'Đang hoạt động' ? documentStatusDots.active : status === 'Hết hạn' ? documentStatusDots.expired : documentStatusDots.replaced,
    count: matchedDocuments.filter((document) => getCustomerDocumentStatus(document, customerDocuments) === status).length,
  }));
  const visibleDocuments = matchedDocuments.filter((document) =>
    documentStatuses.length === 0 || documentStatuses.includes(getCustomerDocumentStatus(document, customerDocuments)),
  );

  const taskQ = taskQuery.trim().toLowerCase();
  const taskRange = dateRange(taskDate);
  const matchedTasks = ownTasks.filter((task) =>
    (taskDate === 'overdue' ? isOverdue(task) : !taskRange || Boolean(parseDay(task.due) && inRange(parseDay(task.due)!, taskRange)))
    && `${task.title} case ${task.caseNum}`.toLowerCase().includes(taskQ),
  );
  const visibleTasks = matchedTasks.filter((task) => taskStatuses.length === 0 || taskStatuses.includes(task.status));
  const taskFilterStatuses = (Object.keys(taskStatus) as TaskStatus[]).map((status) => ({
    key: status, dot: taskStatus[status].dot, count: matchedTasks.filter((task) => task.status === status).length,
  }));
  const editorValue = editingField ? form?.[editingField] ?? '' : '';

  return (
    <Screen>
      <DetailHeader title="Khách hàng" fallback="/customers" />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 60, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderWidth: 1, borderColor: C.line, borderRadius: 16, backgroundColor: C.white }}>
          <Avatar text={initials(c.name)} tone={avatarTones[(+c.id - 1) % 4]} size={56} />
          <View style={{ flex: 1, gap: 5 }}>
            <T size={18} w={700}>{c.name}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 7, rowGap: 4 }}>
              <Badge label={c.type} tone={tones.blue} />
              <T size={12} w={600} color={C.sub} numberOfLines={1} style={{ flexShrink: 0 }}>{c.cif}</T>
            </View>
            <T size={12} color={C.muted}>Tạo ngày {c.createdAt}</T>
          </View>
          <View style={{ gap: 6 }}>
            {c.phone.trim() !== '' && <ContactButton icon="phone" label="Gọi" tone={tones.green} onPress={() => Linking.openURL(`tel:${c.phone.replace(/\s/g, '')}`)} />}
            {c.email.trim() !== '' && <ContactButton icon="mail" label="Email" tone={tones.blue} onPress={() => Linking.openURL(`mailto:${c.email}`)} />}
          </View>
        </View>

        <Tabs value={tab} onChange={setTab}
          tabs={[
            ['info', 'Thông tin'],
            ['doc', 'Giấy tờ', customerDocs.length],
            ['act', 'Hoạt động'],
            ['case', 'Case', own.length],
            ['task', 'Task', ownTasks.length],
          ]} />

        {tab === 'info' && (
          <View style={{ gap: 10 }}>
            <T size={15} w={700}>Thông tin khách hàng</T>
            <View style={{ paddingHorizontal: 14, paddingVertical: 2, borderWidth: 1, borderColor: C.line, borderRadius: 16 }}>
              {([
                ['phone', 'Điện thoại'],
                ['email', 'Email'],
                ['birthDate', 'Ngày sinh'],
                ['region', 'Khu vực'],
                ['documentType', 'Loại giấy tờ'],
                ['documentNumber', 'Số giấy tờ'],
                ['issuingPlace', 'Nơi cấp'],
                ['issueDate', 'Ngày cấp'],
                ['expiryDate', 'Ngày hết hạn'],
                ['permanentAddress', 'Địa chỉ thường trú'],
                ['contactAddress', 'Địa chỉ liên hệ'],
              ] as [keyof CustomerForm, string][]).map(([field, label], index) => {
                const hasDocument = Boolean(latestDocument || c.documentType);
                const value = field === 'expiryDate' && infoValues[field] === '' && hasDocument ? 'Không thời hạn' : infoValues[field] || '—';
                return (
                  <View key={field} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: index > 0 ? 1 : 0, borderColor: C.lineSoft }}>
                    <T size={12.5} color={C.muted} style={{ width: LABEL_COL }}>{label}</T>
                    <T size={13.5} w={500} style={{ flex: 1 }}>{value}</T>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Chỉnh sửa ${label}`} onPress={() => openEditor(field)} hitSlop={8}
                      style={{ width: 30, height: 30, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="edit" size={15} color={C.green} />
                    </Pressable>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {tab === 'case' && (
          <View style={{ gap: 12 }}>
            <SearchBox value={caseQuery} onChangeText={setCaseQuery} placeholder="Tìm case theo tên hoặc mã" />
            <FilterBar statuses={caseFilterStatuses} selected={caseStatuses} onSelected={setCaseStatuses}
              date={caseDate} onDate={setCaseDate} dateOptions={['all', 'today', 'yesterday', 'last7', 'month']} datePlaceholder="Ngày tạo" />
            {visibleCases.length === 0 ? <Empty text="Không có case nào phù hợp." /> : visibleCases.map((item) => <CaseCard key={item.num} item={item} />)}
          </View>
        )}

        {tab === 'doc' && (
          <View style={{ gap: 12 }}>
            <Pressable accessibilityRole="button" onPress={() => router.push(`/documents?customerId=${c.id}`)}
              style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 12, backgroundColor: C.mint }}>
              <Icon name="plus" size={18} color={C.greenInk} />
              <T size={13} w={600} color={C.greenInk}>Quản lý giấy tờ</T>
            </Pressable>
            <SearchBox value={documentQuery} onChangeText={setDocumentQuery} placeholder="Tìm loại, số giấy tờ, nơi cấp" />
            <FilterBar statuses={documentFilterStatuses} selected={documentStatuses} onSelected={setDocumentStatuses}
              date={documentDate} onDate={setDocumentDate} dateOptions={['all', 'today', 'last7', 'month']} datePlaceholder="Ngày cấp" />
            {visibleDocuments.length === 0 ? <Empty text="Không có giấy tờ nào phù hợp." /> : visibleDocuments.map((document) => {
              const status = getCustomerDocumentStatus(document, customerDocuments);
              const tone = status === 'Đang hoạt động' ? tones.green : status === 'Hết hạn' ? tones.red : tones.gray;
              return (
                <Card key={document.id} onPress={() => router.push(`/documents/${document.id}`)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <T w={600} style={{ flex: 1 }} numberOfLines={1}>{document.documentType}</T>
                    <Badge label={status} tone={tone} />
                  </View>
                  <T size={12.5} color={C.muted} style={{ marginTop: 6 }}>Số: {document.number}</T>
                  <T size={12} color={C.muted} style={{ marginTop: 3 }}>Ngày cấp: {document.issueDate} · Tạo: {new Date(document.createdAt).toLocaleDateString('vi-VN')}</T>
                </Card>
              );
            })}
          </View>
        )}

        {tab === 'task' && (
          <View style={{ gap: 12 }}>
            <SearchBox value={taskQuery} onChangeText={setTaskQuery} placeholder="Tìm task theo tên hoặc case" />
            <FilterBar statuses={taskFilterStatuses} selected={taskStatuses} onSelected={setTaskStatuses}
              date={taskDate} onDate={setTaskDate} dateOptions={['all', 'overdue', 'today', 'tomorrow', 'week', 'month']} datePlaceholder="Hạn" />
            {visibleTasks.length === 0 ? <Empty text="Không có task nào phù hợp." /> : visibleTasks.map((task) => <TaskCard key={task.id} item={task} />)}
          </View>
        )}

        {tab === 'act' && (
          <View style={{ gap: 10 }}>
            {docsHistory.length === 0 && legacyActivity.length === 0 && <Empty text="Chưa có lịch sử cập nhật." />}
            {docsHistory.map((entry) => (
              <Card key={entry.id} style={{ gap: 9 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <T size={13} w={600}>{entry.user} đã cập nhật</T>
                  <T size={12} color={C.muted}>{new Date(entry.updatedAt).toLocaleString('vi-VN')}</T>
                </View>
                {entry.changes.map((change, index) => (
                  <View key={`${entry.id}-${index}`} style={{ gap: 3, paddingTop: 7, borderTopWidth: 1, borderColor: C.lineSoft }}>
                    <T size={12} w={600} color={C.sub}>{change.field}</T>
                    <T size={12} color={C.muted}>{change.oldValue || '—'} → {change.newValue || '—'}</T>
                  </View>
                ))}
              </Card>
            ))}
            {legacyActivity.length > 0 && <ActivityList items={legacyActivity} />}
          </View>
        )}
      </ScrollView>

      <Modal visible={form !== null && editingField !== null} transparent animationType="slide" onRequestClose={() => { setForm(null); setEditingField(null); }}>
        <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <View style={{ maxHeight: '90%', backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20 }}>
            <View style={{ gap: 12, paddingBottom: 14 }}>
              <T size={20} w={700}>Chỉnh sửa {editingField ? CUSTOMER_FIELD_LABELS[editingField] : 'thông tin'}</T>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <FormButton label="Hủy" onPress={() => { setForm(null); setEditingField(null); setFormError(''); }} />
                <FormButton label="Lưu thay đổi" primary onPress={saveCustomer} />
              </View>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 13, paddingBottom: 12 }}>
              {editingField === 'region' ? (
                <View style={{ gap: 7 }}>
                  <T size={13} w={600}>Tìm tỉnh/thành phố</T>
                  <SearchableDropdown value={editorValue} placeholder="Chọn tỉnh/thành phố" searchPlaceholder="Tìm tỉnh/thành phố"
                    options={VIETNAM_REGIONS.map((region) => ({ value: region, label: region }))} onChange={updateEditorValue} />
                </View>
              ) : editingField === 'documentType' ? (
                <View style={{ gap: 7 }}>
                  <T size={13} w={600}>Chọn loại giấy tờ</T>
                  <SearchableDropdown value={editorValue} placeholder="Chọn loại giấy tờ" searchPlaceholder="Tìm loại giấy tờ"
                    options={(c.type === 'Doanh nghiệp' ? businessTypes : individualTypes).map((type) => ({ value: type, label: type }))}
                    onChange={updateEditorValue} />
                </View>
              ) : editingField && ['birthDate', 'issueDate', 'expiryDate'].includes(editingField) ? (
                <View style={{ gap: 7 }}>
                  <T size={13} w={600}>{CUSTOMER_FIELD_LABELS[editingField]}</T>
                  <CalendarDateField value={editorValue} onChangeText={updateEditorValue} />
                </View>
              ) : editingField ? (
                <FormField label={CUSTOMER_FIELD_LABELS[editingField]} value={editorValue} onChangeText={updateEditorValue} />
              ) : null}
              {formError !== '' && <T size={12.5} color={C.red}>{formError}</T>}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function ContactButton({ icon, label, tone, onPress }: { icon: IconName; label: string; tone: { bg: string; fg: string }; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={{ width: 82, height: 34, borderRadius: 10, backgroundColor: tone.bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
      <Icon name={icon} size={14} color={tone.fg} />
      <T size={12} w={600} color={tone.fg}>{label}</T>
    </Pressable>
  );
}

function FormField({ label, value, onChangeText, placeholder }: { label: string; value: string; onChangeText: (value: string) => void; placeholder?: string }) {
  return (
    <View style={{ gap: 7 }}>
      <T size={13} w={600}>{label}</T>
      <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder ?? `Nhập ${label.toLowerCase()}`}
        placeholderTextColor={C.muted} style={[font(), { minHeight: 44, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, color: C.ink, fontSize: 13 }]} />
    </View>
  );
}

function FormButton({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={{ flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: primary ? C.mint : C.soft }}>
      <T size={13.5} w={600} color={primary ? C.greenInk : C.sub}>{label}</T>
    </Pressable>
  );
}
