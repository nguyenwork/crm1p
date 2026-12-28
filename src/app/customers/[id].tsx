import { Transactions } from '../../components/Transactions';
import { EmailThreads } from '../../components/EmailThreads';
import { ProfileDetail } from '../../components/layouts';
import { LayoutTable } from '../../components/layouttable';
import { useRelationTabs } from '../../components/relations';
import { getApp } from '../../apps/registry';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Icon, type IconName } from '../../components/Icon';
import { CaseCard, isOverdue, TaskCard } from '../../components/cards';
import { CalendarDateField, SearchableDropdown } from '../../components/FieldControls';
import { FilterBar } from '../../components/FilterBar';
import type { DateValue } from '../../components/DateFilter';
import {
  ActivityList, Avatar, Badge, BottomBar, BottomSheet, Button, Card, CommentOrEditBar,
  ActionRow, DetailFieldTable, DetailHeader, EditDialog, Empty, initials, Screen, SearchBox, T, Tabs, font,
} from '../../components/ui';
import { VIETNAM_REGIONS, type Customer, type IdentityDocumentType } from '../../data/mock';
import { getCustomerDocumentStatus, getLatestCustomerDocument } from '../../data/customerDocuments';
import { useStore } from '../../data/store';
import { inRange, parseDay, PRESETS, type PresetKey } from '../../dates';
import { avatarTones, C, caseStatus, documentStatusDots, taskStatus, tones, type CaseStatus, type TaskStatus } from '../../theme';
import { GUTTER } from '../../layout';

type CustomerTab = 'transactions' | 'email' | 'info' | 'doc' | 'act' | 'case' | 'task' | `rel:${string}`;
type CustomerForm = {
  name: string;
  type: Customer['type'];
  cif: string;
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
  name: 'Tên khách hàng',
  type: 'Loại khách hàng',
  cif: 'Mã CIF',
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
  const {
    caseEmails, customers, cases, tasks, customerDocuments, customerHistory,
    updateCustomer, deleteCustomer, updateCustomerDocument, addComment, customerComments, startCall, composeEmail,
    auditOf,
    canDeleteRecords, canWriteRecords,
  } = useStore();
  const [tab, setTab] = useState<CustomerTab>('info');
  const relTabs = useRelationTabs('customers', id as string);
  const [form, setForm] = useState<CustomerForm | null>(null);
  const [editingField, setEditingField] = useState<keyof CustomerForm | null>(null);
  const [editingAll, setEditingAll] = useState(false);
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
  const own = cases.filter((x) => x.customerId ? x.customerId === c.id : x.customer === c.name);
  const caseIds = new Set(own.map(item=>item.num));
  const emails = caseEmails.filter(e=>caseIds.has(e.parentCaseNum));
  const ownTasks = tasks.filter((task) => task.customerId ? task.customerId === c.id : task.customer === c.name);
  const docsHistory = customerHistory[c.id] ?? [];
  const activityList = customerComments(c.id, c.name);

  const infoValues: CustomerForm = {
    name: c.name,
    type: c.type,
    cif: c.cif,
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
    setForm((current) => {
      if (!current) return current;
      if (key === 'type') {
        const nextType = value as Customer['type'];
        const allowed = nextType === 'Doanh nghiệp' ? businessTypes : individualTypes;
        const nextDocType = current.documentType && !allowed.includes(current.documentType)
          ? allowed[0]
          : current.documentType;
        return { ...current, type: nextType, documentType: nextDocType };
      }
      return { ...current, [key]: value };
    });

  const updateEditorValue = (value: string) => {
    if (!editingField) return;
    if (editingField === 'type') {
      if (value === 'Doanh nghiệp' || value === 'Cá nhân') setFormField('type', value);
      return;
    }
    if (editingField === 'documentType') {
      const allowed = (form?.type ?? c.type) === 'Doanh nghiệp' ? businessTypes : individualTypes;
      const documentType = allowed.find((type) => type === value);
      if (documentType) setFormField('documentType', documentType);
      return;
    }
    setFormField(editingField, value as never);
  };

  const openFieldEditor = (field: keyof CustomerForm) => {
    if (!canWriteRecords) return;
    setForm({ ...infoValues });
    setEditingField(field);
    setEditingAll(false);
    setFormError('');
  };

  const openFullEditor = () => {
    setForm({ ...infoValues });
    setEditingField(null);
    setEditingAll(true);
    setFormError('');
  };

  const closeEditor = () => {
    setForm(null);
    setEditingField(null);
    setEditingAll(false);
    setFormError('');
  };

  const saveSingleField = () => {
    if (!form || !editingField) return;
    const raw = form[editingField];
    const value = typeof raw === 'string' ? raw.trim() : '';
    const dateField = editingField === 'birthDate' || editingField === 'issueDate' || editingField === 'expiryDate';
    if (dateField && value && !parseDay(value)) {
      setFormError('Nhập ngày theo định dạng dd/mm/yyyy.');
      return;
    }
    if (['name', 'type', 'cif', 'documentType', 'documentNumber', 'issuingPlace', 'issueDate'].includes(editingField) && !value) {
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
      const allowed = c.type === 'Doanh nghiệp' ? businessTypes : individualTypes;
      updateCustomerDocument(latestDocument.id, {
        ...latestDocument,
        documentType: form.documentType && allowed.includes(form.documentType) ? form.documentType : latestDocument.documentType,
        number: form.documentNumber.trim(),
        issuingPlace: form.issuingPlace.trim(),
        issueDate: form.issueDate.trim(),
        expiryDate: form.expiryDate.trim(),
        permanentAddress: form.permanentAddress.trim(),
        contactAddress: form.contactAddress.trim(),
      });
    } else {
      switch (editingField) {
        case 'name': updateCustomer(c.id, { name: value }); break;
        case 'type': updateCustomer(c.id, { type: form.type }); break;
        case 'cif': updateCustomer(c.id, { cif: value }); break;
        case 'email': updateCustomer(c.id, { email: value }); break;
        case 'birthDate': updateCustomer(c.id, { birthDate: value || null }); break;
        case 'region': updateCustomer(c.id, { region: value }); break;
        case 'documentType': {
          const allowed = c.type === 'Doanh nghiệp' ? businessTypes : individualTypes;
          const documentType = allowed.find((type) => type === value);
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
    closeEditor();
  };

  const saveAllFields = () => {
    if (!form) return;
    if (!form.name.trim() || !form.cif.trim()) {
      setFormError('Tên khách hàng và mã CIF không được để trống.');
      return;
    }
    if (form.birthDate.trim() && !parseDay(form.birthDate.trim())) {
      setFormError('Ngày sinh phải theo định dạng dd/mm/yyyy.');
      return;
    }
    if (form.issueDate.trim() && !parseDay(form.issueDate.trim())) {
      setFormError('Ngày cấp phải theo định dạng dd/mm/yyyy.');
      return;
    }
    if (form.expiryDate.trim() && !parseDay(form.expiryDate.trim())) {
      setFormError('Ngày hết hạn phải theo định dạng dd/mm/yyyy.');
      return;
    }
    if (form.issueDate.trim() && form.expiryDate.trim() && parseDay(form.expiryDate.trim())! < parseDay(form.issueDate.trim())!) {
      setFormError('Ngày hết hạn không thể trước ngày cấp.');
      return;
    }
    const allowed = form.type === 'Doanh nghiệp' ? businessTypes : individualTypes;
    const nextDocType = form.documentType && allowed.includes(form.documentType) ? form.documentType : undefined;

    updateCustomer(c.id, {
      name: form.name.trim(),
      type: form.type,
      cif: form.cif.trim(),
      email: form.email.trim(),
      birthDate: form.birthDate.trim() || null,
      region: form.region.trim(),
      permanentAddress: form.permanentAddress.trim(),
      contactAddress: form.contactAddress.trim(),
      ...(!latestDocument ? {
        documentType: nextDocType ?? c.documentType,
        documentNumber: form.documentNumber.trim(),
        documentIssuingPlace: form.issuingPlace.trim(),
        documentIssueDate: form.issueDate.trim(),
        documentExpiryDate: form.expiryDate.trim(),
      } : {}),
    });

    if (latestDocument) {
      updateCustomerDocument(latestDocument.id, {
        ...latestDocument,
        documentType: nextDocType ?? latestDocument.documentType,
        number: form.documentNumber.trim() || latestDocument.number,
        issuingPlace: form.issuingPlace.trim() || latestDocument.issuingPlace,
        issueDate: form.issueDate.trim() || latestDocument.issueDate,
        expiryDate: form.expiryDate.trim(),
        permanentAddress: form.permanentAddress.trim(),
        contactAddress: form.contactAddress.trim(),
      });
    }
    closeEditor();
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
  const documentStatusesAvailable = ['Đang hoạt động', 'Hết hạn', 'Thay thế'];
  const documentRank = (status: string) => documentStatusesAvailable.indexOf(status);
  const documentFilterStatuses = documentStatusesAvailable.map((status) => ({
    key: status,
    dot: status === 'Đang hoạt động' ? documentStatusDots.active : status === 'Hết hạn' ? documentStatusDots.expired : documentStatusDots.replaced,
    count: matchedDocuments.filter((document) => getCustomerDocumentStatus(document, customerDocuments) === status).length,
  }));
  // Giấy tờ đang hoạt động xếp trước, rồi hết hạn, thay thế; cùng trạng thái thì mới tạo trước.
  const visibleDocuments = matchedDocuments
    .filter((document) => documentStatuses.length === 0 || documentStatuses.includes(getCustomerDocumentStatus(document, customerDocuments)))
    .sort((a, b) => documentRank(getCustomerDocumentStatus(a, customerDocuments)) - documentRank(getCustomerDocumentStatus(b, customerDocuments))
      || (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));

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

  const editorValue = editingField ? String(form?.[editingField] ?? '') : '';
  const hasDocument = Boolean(latestDocument || c.documentType);
  // Không cộng trực tiếp c.id: khách hàng mới tạo có id dạng "customer-…" → NaN → Avatar lỗi.
  const avatarTone = avatarTones[Math.max(0, customers.findIndex((x) => x.id === c.id)) % avatarTones.length];

  return (
    <ProfileDetail
      app={getApp('customers')}
      audit={auditOf('customer', c.id)}
      identity={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <Avatar text={initials(c.name)} tone={avatarTone} size={56} />
              <View style={{ flex: 1, gap: 5 }}>
                <Pressable accessibilityRole="button" accessibilityLabel="Chỉnh sửa tên khách hàng" onPress={() => openFieldEditor('name')}>
                  <T size={18} w={700}>{c.name}</T>
                </Pressable>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 7, rowGap: 4 }}>
                  <Pressable accessibilityRole="button" accessibilityLabel="Chỉnh sửa loại khách hàng" onPress={() => openFieldEditor('type')}>
                    <Badge label={c.type} tone={tones.blue} />
                  </Pressable>
                  <Pressable accessibilityRole="button" accessibilityLabel="Chỉnh sửa mã CIF" onPress={() => openFieldEditor('cif')}>
                    <T size={12} w={600} color={C.sub} numberOfLines={1} style={{ flexShrink: 0 }}>{c.cif}</T>
                  </Pressable>
                </View>
              </View>
            </View>
      }
      contact={{
        phone: c.phone, email: c.email,
        onCall: () => startCall(c.phone, c.name),
        onEmail: () => composeEmail({ to: c.email, vars: { 'customer.name': c.name, 'customer.email': c.email, 'customer.phone': c.phone, 'customer.cif': c.cif } }),
      }}
      menu={{ hidden: !canDeleteRecords,
        confirmTitle: `Xóa khách hàng ${c.name}?`,
        confirmMessage: 'Khách hàng sẽ bị xóa khỏi danh sách. Thao tác không thể hoàn tác.',
        onDelete: () => { deleteCustomer(c.id); router.dismissTo(getApp('customers').route); },
      }}
      bottom={!canWriteRecords ? null :
          <CommentOrEditBar
            onEdit={openFullEditor}
            onSend={(text) => { addComment(`customer:${c.id}`, text); setTab('act'); }}
          />
}
      overlays={
        <>

      <EditDialog
        visible={form !== null && editingField !== null}
        title={`Chỉnh sửa ${editingField ? CUSTOMER_FIELD_LABELS[editingField] : 'thông tin'}`}
        onCancel={closeEditor}
        onSave={saveSingleField}
        error={formError}
      >
        {editingField === 'type' ? (
          <View style={{ gap: 8 }}>
            <T size={13} w={600}>Loại khách hàng</T>
            <SearchableDropdown value={editorValue} placeholder="Chọn loại khách hàng" searchPlaceholder="Tìm loại khách hàng"
              options={['Cá nhân', 'Doanh nghiệp'].map(value => ({ value, label: value }))} onChange={v => updateEditorValue(v as Customer['type'])} />
          </View>
        ) : editingField === 'region' ? (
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
      </EditDialog>

      <BottomSheet visible={form !== null && editingAll} onClose={closeEditor} maxHeight="92%" padding={18}>
        <View style={{ gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderColor: C.lineSoft }}>
          <T size={19} w={700}>Chỉnh sửa khách hàng</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Hủy" onPress={closeEditor} />
            <Button variant="primary" label="Lưu" onPress={saveAllFields} />
          </View>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, paddingTop: 14, paddingBottom: 20 }}>
          <FormField label="Tên khách hàng *" value={form?.name ?? ''} onChangeText={(v) => setFormField('name', v)} />
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Loại khách hàng</T>
            <SearchableDropdown value={form?.type ?? ''} placeholder="Chọn loại khách hàng" searchPlaceholder="Tìm loại khách hàng"
              options={['Cá nhân', 'Doanh nghiệp'].map(value => ({ value, label: value }))} onChange={v => setFormField('type', v as Customer['type'])} />
          </View>
          <FormField label="Mã CIF *" value={form?.cif ?? ''} onChangeText={(v) => setFormField('cif', v)} />
          <FormField label="Email" value={form?.email ?? ''} onChangeText={(v) => setFormField('email', v)} />
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Ngày sinh</T>
            <CalendarDateField value={form?.birthDate ?? ''} onChangeText={(v) => setFormField('birthDate', v)} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Khu vực</T>
            <SearchableDropdown value={form?.region ?? ''} placeholder="Chọn tỉnh/thành phố" searchPlaceholder="Tìm tỉnh/thành phố"
              options={VIETNAM_REGIONS.map((region) => ({ value: region, label: region }))} onChange={(v) => setFormField('region', v)} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Loại giấy tờ</T>
            <SearchableDropdown value={form?.documentType ?? ''} placeholder="Chọn loại giấy tờ" searchPlaceholder="Tìm loại giấy tờ"
              options={((form?.type ?? c.type) === 'Doanh nghiệp' ? businessTypes : individualTypes).map((type) => ({ value: type, label: type }))}
              onChange={(v) => setFormField('documentType', v as IdentityDocumentType)} />
          </View>
          <FormField label="Số giấy tờ" value={form?.documentNumber ?? ''} onChangeText={(v) => setFormField('documentNumber', v)} />
          <FormField label="Nơi cấp" value={form?.issuingPlace ?? ''} onChangeText={(v) => setFormField('issuingPlace', v)} />
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Ngày cấp</T>
            <CalendarDateField value={form?.issueDate ?? ''} onChangeText={(v) => setFormField('issueDate', v)} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Ngày hết hạn</T>
            <CalendarDateField value={form?.expiryDate ?? ''} onChangeText={(v) => setFormField('expiryDate', v)} />
          </View>
          <FormField label="Địa chỉ thường trú" value={form?.permanentAddress ?? ''} onChangeText={(v) => setFormField('permanentAddress', v)} />
          <FormField label="Địa chỉ liên hệ" value={form?.contactAddress ?? ''} onChangeText={(v) => setFormField('contactAddress', v)} />
          {formError !== '' && <T size={12.5} color={C.red}>{formError}</T>}
        </ScrollView>
      </BottomSheet>
        </>
      }
    >
          <Tabs value={tab} onChange={setTab}
            tabs={[
              ['info', 'Thông tin'],
              ['doc', 'Giấy tờ', customerDocs.length],
              ['act', 'Hoạt động'],
              ['case', 'Case', own.length],
              ['email','Email',emails.length],
              ['task', 'Task', ownTasks.length],
              ['transactions','Giao dịch'],
              ...(relTabs.tabs as [CustomerTab, string, number][]),
            ]} />
          {tab.startsWith('rel:') && relTabs.render(tab)}
          {relTabs.dialog}

          {tab === 'info' && (
            <View style={{ gap: 10 }}>
              <T size={15} w={700}>Thông tin khách hàng</T>
              <LayoutTable app="customers" recordId={c.id} rows={[
                { key: 'name', label: 'Tên khách hàng', value: c.name, editable: true, onPress: () => openFieldEditor('name') },
                { key: 'type', label: 'Loại khách hàng', value: c.type, editable: true, onPress: () => openFieldEditor('type') },
                { key: 'cif', label: 'Mã CIF', value: c.cif, editable: true, onPress: () => openFieldEditor('cif') },
                { key: 'phone', label: 'Điện thoại', value: c.phone || '—', locked: true },
                { key: 'email', label: 'Email', value: infoValues.email || '—', editable: true, onPress: () => openFieldEditor('email') },
                { key: 'birthDate', label: 'Ngày sinh', value: infoValues.birthDate || '—', editable: true, onPress: () => openFieldEditor('birthDate') },
                { key: 'region', label: 'Khu vực', value: infoValues.region || '—', editable: true, onPress: () => openFieldEditor('region') },
                { key: 'documentType', label: 'Loại giấy tờ', value: infoValues.documentType || '—', editable: true, onPress: () => openFieldEditor('documentType') },
                { key: 'documentNumber', label: 'Số giấy tờ', value: infoValues.documentNumber || '—', editable: true, onPress: () => openFieldEditor('documentNumber') },
                { key: 'issuingPlace', label: 'Nơi cấp', value: infoValues.issuingPlace || '—', editable: true, onPress: () => openFieldEditor('issuingPlace') },
                { key: 'issueDate', label: 'Ngày cấp', value: infoValues.issueDate || '—', editable: true, onPress: () => openFieldEditor('issueDate') },
                {
                  key: 'expiryDate',
                  label: 'Ngày hết hạn',
                  value: infoValues.expiryDate === '' && hasDocument ? 'Không thời hạn' : infoValues.expiryDate || '—',
                  editable: true,
                  onPress: () => openFieldEditor('expiryDate'),
                },
                { key: 'permanentAddress', label: 'Địa chỉ thường trú', value: infoValues.permanentAddress || '—', editable: true, onPress: () => openFieldEditor('permanentAddress') },
                { key: 'contactAddress', label: 'Địa chỉ liên hệ', value: infoValues.contactAddress || '—', editable: true, onPress: () => openFieldEditor('contactAddress') },
              ]} />
            </View>
          )}

          {tab==='transactions' && <Transactions customerId={c.id}/>}
          {tab === 'email' && <EmailThreads emails={emails} />}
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
                    <T size={12} color={C.muted} style={{ marginTop: 3 }}>
                      Ngày cấp: {document.issueDate} · Hết hạn: {document.expiryDate || 'Không thời hạn'}
                    </T>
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
            <View style={{ gap: 12 }}>
              {docsHistory.length === 0 && activityList.length === 0 && <Empty text="Chưa có hoạt động hoặc lịch sử cập nhật." />}
              {activityList.length > 0 && <ActivityList items={activityList} />}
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
            </View>
          )}
    </ProfileDetail>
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
