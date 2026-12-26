import { EmailThreads } from '../../components/EmailThreads';
import { API_ENABLED } from '../../api/client';
import { WorkItemDetail } from '../../components/layouts';
import { LayoutTable } from '../../components/layouttable';
import { getApp } from '../../apps/registry';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SearchableDropdown } from '../../components/FieldControls';
import { Icon, type IconName } from '../../components/Icon';
import {
  ActivityList, Badge, BottomBar, BottomSheet, Button, Card, CommentOrEditBar,
  ActionRow, RelationEditButton, DetailFieldTable, DetailHeader, EditDialog, Empty, Screen, T, Tabs, font,
} from '../../components/ui';
import { CASE_KINDS, CASE_PRODUCTS, CASE_SOURCES, ME, type Case } from '../../data/mock';
import { useStore } from '../../data/store';
import { GUTTER } from '../../layout';
import { C, caseStatus, priority, taskStatus, tones, type CaseStatus } from '../../theme';

type CaseTab = 'info' | 'act' | 'email' | 'call' | 'task';
type CaseEditField =
  | 'title' | 'departmentId' | 'source' | 'kind' | 'priority'
  | 'product' | 'contactReason' | 'resolution' | 'notes' | 'attachmentName';

type CaseForm = {
  title: string;
  status: CaseStatus;
  assignee: string;
  departmentId: string;
  source: string;
  kind: string;
  priority: keyof typeof priority;
  product: string;
  contactReason: string;
  resolution: string;
  notes: string;
  attachmentName: string;
};

const CASE_FIELD_LABELS: Record<CaseEditField, string> = {
  title: 'Tiêu đề case',
  departmentId: 'Bộ phận',
  source: 'Nguồn tiếp nhận',
  kind: 'Loại',
  priority: 'Mức độ ưu tiên',
  product: 'Sản phẩm',
  contactReason: 'Lý do liên hệ',
  resolution: 'Nội dung xử lý',
  notes: 'Ghi chú',
  attachmentName: 'File đính kèm',
};

export default function CaseDetail() {
  const { num } = useLocalSearchParams<{ num: string }>();
  const {
    cases, customers, tasks, departments, users, caseEmails, caseCalls,
    setCaseStatus, updateCase, updateTask, deleteCase, startCall, composeEmail, addComment, caseActivity, currentUser,
    auditOf,
    canDeleteRecords, canWriteRecords, canAssignRecords,
  } = useStore();
  const [tab, setTab] = useState<CaseTab>('info');
  const [form, setForm] = useState<CaseForm | null>(null);
  const [editingField, setEditingField] = useState<CaseEditField | null>(null);
  const [editingAll, setEditingAll] = useState(false);
  const [formError, setFormError] = useState('');
  const [relinking, setRelinking] = useState(false);
  const [relinkId, setRelinkId] = useState('');


  const item = cases.find((c) => c.num === num);
  if (!item) return <Screen><DetailHeader title="Case" fallback="/cases" /><Empty text="Không tìm thấy case." /></Screen>;

  const related = tasks.filter((t) => t.caseNum === item.num);
  const customer = customers.find((c) => item.customerId ? c.id === item.customerId : c.name === item.customer);
  const department = departments.find((d) => d.id === item.departmentId);
  const emails = caseEmails.filter((e) => e.parentCaseNum === item.num);
  const calls = caseCalls.filter((c) => c.parentCaseNum === item.num);
  const { tone } = caseStatus[item.status];
  const currentAssignee = item.assignee || (API_ENABLED ? 'Chưa giao' : ME);

  const baseForm = (): CaseForm => ({
    title: item.title,
    status: item.status,
    assignee: API_ENABLED ? item.assigneeId ?? '' : currentAssignee,
    departmentId: item.departmentId,
    source: item.source ?? '',
    kind: item.kind ?? '',
    priority: item.priority ?? 'Normal',
    product: item.product ?? '',
    contactReason: item.contactReason ?? '',
    resolution: item.resolution ?? '',
    notes: item.notes ?? '',
    attachmentName: item.attachmentName ?? '',
  });

  const openFieldEditor = (field: CaseEditField) => {
    if (!canWriteRecords) return;
    setForm(baseForm());
    setEditingField(field);
    setEditingAll(false);
    setFormError('');
  };

  const openFullEditor = () => {
    setForm(baseForm());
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

  const setField = <K extends keyof CaseForm>(key: K, value: CaseForm[K]) =>
    setForm((current) => current ? { ...current, [key]: value } : current);

  const saveSingleField = () => {
    if (!form || !editingField) return;
    if (editingField === 'title' && !form.title.trim()) {
      setFormError('Tiêu đề case không được để trống.');
      return;
    }
    const val = form[editingField];
    const cleaned = typeof val === 'string' ? val.trim() : val;
    if (editingField === 'attachmentName') {
      updateCase(item.num, { attachmentName: cleaned ? String(cleaned) : null });
    } else {
      updateCase(item.num, { [editingField]: cleaned } as Partial<Case>);
    }
    closeEditor();
  };

  const saveAll = () => {
    if (!form) return;
    if (!form.title.trim()) {
      setFormError('Tiêu đề case không được để trống.');
      return;
    }
    updateCase(item.num, {
      title: form.title.trim(),
      status: form.status,
      ...(API_ENABLED ? (form.assignee !== item.assigneeId ? {assigneeId:form.assignee} : {}) : {assignee:form.assignee}),
      ...(form.departmentId !== item.departmentId ? {departmentId: form.departmentId} : {}),
      source: form.source.trim(),
      kind: form.kind.trim(),
      priority: form.priority,
      product: form.product.trim(),
      contactReason: form.contactReason.trim(),
      resolution: form.resolution.trim(),
      notes: form.notes.trim(),
      attachmentName: form.attachmentName.trim() || null,
    });
    closeEditor();
  };

  const openRelink = () => { setRelinkId(customer?.id ?? ''); setRelinking(true); };
  const saveRelink = () => {
    const next = customers.find((c) => c.id === relinkId);
    if (!next) return;
    updateCase(item.num, { customerId: next.id, customer: next.name });
    if (!API_ENABLED) tasks.filter((t) => t.caseNum === item.num).forEach((t) => updateTask(t.id, { customer: next.name }));
    setRelinking(false);
  };

  const handleCall = () => {
    const phone = customer?.phone?.trim();
    if (!phone) return;
    startCall(phone, item.customer, item.num);
  };

  const handleSendEmail = () => {
    const email = customer?.email?.trim();
    if (!email) return;
    composeEmail({
      to: email, caseNum: item.num,
      vars: { 'customer.name': item.customer, 'customer.email': email, 'customer.phone': customer?.phone ?? '', 'case.num': item.num, 'case.title': item.title },
    });
  };

  const phoneValue = customer?.phone?.trim() ?? '';
  const emailValue = customer?.email?.trim() ?? '';

  return (
    <WorkItemDetail
      app={getApp('cases')}
      headerTitle={`Case ${item.num}`}
      title={
        <Pressable accessibilityRole="button" accessibilityLabel="Chỉnh sửa tiêu đề case" onPress={() => openFieldEditor('title')}>
          <T size={20} w={700} style={{ lineHeight: 26 }}>{item.title}</T>
        </Pressable>
      }
      audit={auditOf('case', item.num)}
      statusSlot={
        <SearchableDropdown value={item.status} options={Object.keys(caseStatus).map(value=>({value,label:value}))}
          placeholder="Chọn trạng thái" searchPlaceholder="Tìm trạng thái" onChange={v=>setCaseStatus(item.num,v as CaseStatus)}
          trigger={open=><Pressable accessibilityRole="button" accessibilityLabel="Đổi trạng thái case" disabled={!canWriteRecords} onPress={open}
            style={{ height: 34, maxWidth: '100%', paddingLeft: 12, paddingRight: 10, borderRadius: 17, backgroundColor: tone.bg, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T size={12.5} w={600} color={tone.fg} numberOfLines={1} style={{ flexShrink: 1, minWidth: 0 }}>{item.status}</T>
            <Icon name="down" size={14} color={tone.fg} />
          </Pressable>}/>
      }
      assigneeSlot={
        <SearchableDropdown value={API_ENABLED ? item.assigneeId ?? '' : currentAssignee}
          options={users.filter(u=>u.active).map(u=>({value:API_ENABLED?u.id:u.name,label:u.name,searchText:u.position+' '+u.email}))}
          placeholder="Chọn người xử lý" searchPlaceholder="Tìm người xử lý"
          onChange={v=>updateCase(item.num,API_ENABLED ? {assigneeId:v} : {assignee:v})}
          trigger={open=><Pressable accessibilityRole="button" accessibilityLabel="Chọn người xử lý" disabled={!canAssignRecords} onPress={open}
            style={{ height: 34, paddingLeft: 12, paddingRight: 10, borderRadius: 17, backgroundColor: C.soft, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T size={12.5} w={600} color={C.ink} numberOfLines={1} style={{ flexShrink: 1, minWidth: 0 }}>{currentAssignee}</T>
            <Icon name="down" size={14} color={C.sub} />
          </Pressable>}/>
      }
      contact={{ phone: phoneValue, email: emailValue, onCall: handleCall, onEmail: handleSendEmail }}
      menu={{ hidden: !canDeleteRecords,
        confirmTitle: `Xóa Case ${item.num}?`,
        confirmMessage: 'Case sẽ bị xóa khỏi danh sách. Thao tác không thể hoàn tác.',
        onDelete: () => { deleteCase(item.num); router.dismissTo(getApp('cases').route); },
      }}
      bottom={!canWriteRecords ? null :
          <CommentOrEditBar
            onEdit={openFullEditor}
            onSend={(text) => { addComment(`case:${item.num}`, text); setTab('act'); }}
          />
}
      overlays={
        <>



      {/* Gắn case với khách hàng khác */}
      <EditDialog visible={relinking} title="Đổi khách hàng của case" onCancel={() => setRelinking(false)} onSave={saveRelink}>
        <SearchableDropdown value={relinkId} placeholder="Chọn khách hàng" searchPlaceholder="Tìm theo tên hoặc số điện thoại"
          options={customers.map((c) => ({ value: c.id, label: `${c.name} · ${c.phone}`, searchText: `${c.name} ${c.phone} ${c.cif}` }))}
          onChange={setRelinkId} />
      </EditDialog>

      {/* Chỉnh sửa từng trường */}
      <EditDialog
        visible={form !== null && editingField !== null}
        title={`Chỉnh sửa ${editingField ? CASE_FIELD_LABELS[editingField] : ''}`}
        onCancel={closeEditor}
        onSave={saveSingleField}
        error={formError}
      >
        {editingField === 'departmentId' ? (
          <SearchableDropdown value={form?.departmentId ?? ''} placeholder="Chọn bộ phận" searchPlaceholder="Tìm bộ phận"
            options={departments.map((d) => ({ value: d.id, label: d.name }))}
            onChange={(v) => setField('departmentId', v)} />
        ) : editingField === 'source' ? (
          <SearchableDropdown value={form?.source ?? ''} placeholder="Chọn nguồn tiếp nhận" searchPlaceholder="Tìm nguồn tiếp nhận"
            options={CASE_SOURCES.map(value => ({ value, label: value }))} onChange={v => setField('source', v as typeof CASE_SOURCES[number])} />
        ) : editingField === 'kind' ? (
          <SearchableDropdown value={form?.kind ?? ''} placeholder="Chọn loại" searchPlaceholder="Tìm loại"
            options={CASE_KINDS.map(value => ({ value, label: value }))} onChange={v => setField('kind', v as typeof CASE_KINDS[number])} />
        ) : editingField === 'priority' ? (
          <SearchableDropdown value={form?.priority ?? ''} placeholder="Chọn mức độ ưu tiên" searchPlaceholder="Tìm mức độ ưu tiên"
            options={(Object.keys(priority) as (keyof typeof priority)[]).map(value => ({ value, label: priority[value].label }))} onChange={v => setField('priority', v as keyof typeof priority)} />
        ) : editingField === 'product' ? (
          <SearchableDropdown value={form?.product ?? ''} placeholder="Chọn sản phẩm" searchPlaceholder="Tìm sản phẩm"
            options={CASE_PRODUCTS.map((p) => ({ value: p, label: p }))}
            onChange={(v) => setField('product', v)} />
        ) : editingField ? (
          <FormField
            label={CASE_FIELD_LABELS[editingField]}
            value={String(form?.[editingField] ?? '')}
            multiline={editingField === 'contactReason' || editingField === 'resolution' || editingField === 'notes'}
            onChangeText={(v) => setField(editingField, v as never)}
          />
        ) : null}
      </EditDialog>

      {/* Sửa toàn bộ trường Case */}
      <BottomSheet visible={form !== null && editingAll} onClose={closeEditor} maxHeight="92%" padding={18}>
        <View style={{ gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderColor: C.lineSoft }}>
          <T size={19} w={700}>Chỉnh sửa Case {item.num}</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Hủy" onPress={closeEditor} />
            <Button variant="primary" label="Lưu" onPress={saveAll} />
          </View>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, paddingTop: 14, paddingBottom: 20 }}>
          <FormField label="Tiêu đề case *" value={form?.title ?? ''} onChangeText={(v) => setField('title', v)} />
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Trạng thái</T>
            <SearchableDropdown value={form?.status ?? ''} placeholder="Chọn trạng thái" searchPlaceholder="Tìm trạng thái"
              options={(Object.keys(caseStatus) as CaseStatus[]).map((s) => ({ value: s, label: s }))}
              onChange={(v) => setField('status', v as CaseStatus)} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Người xử lý</T>
            {canAssignRecords ? <SearchableDropdown value={form?.assignee ?? ''} placeholder="Chọn người xử lý" searchPlaceholder="Tìm người dùng"
              options={users.filter(u=>u.active).map(u=>({value:API_ENABLED ? u.id : u.name,label:API_ENABLED ? u.name+' · '+u.username : u.name}))}
              onChange={(v) => setField('assignee', v)} /> : <T>{currentAssignee}</T>}
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Bộ phận</T>
            <SearchableDropdown value={form?.departmentId ?? ''} placeholder="Chọn bộ phận" searchPlaceholder="Tìm bộ phận"
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
              onChange={(v) => setField('departmentId', v)} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Nguồn tiếp nhận</T>
            <SearchableDropdown value={form?.source ?? ''} placeholder="Chọn nguồn tiếp nhận" searchPlaceholder="Tìm nguồn tiếp nhận"
              options={CASE_SOURCES.map(value => ({ value, label: value }))} onChange={v => setField('source', v as typeof CASE_SOURCES[number])} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Loại</T>
            <SearchableDropdown value={form?.kind ?? ''} placeholder="Chọn loại" searchPlaceholder="Tìm loại"
              options={CASE_KINDS.map(value => ({ value, label: value }))} onChange={v => setField('kind', v as typeof CASE_KINDS[number])} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Mức độ ưu tiên</T>
            <SearchableDropdown value={form?.priority ?? ''} placeholder="Chọn mức độ ưu tiên" searchPlaceholder="Tìm mức độ ưu tiên"
              options={(Object.keys(priority) as (keyof typeof priority)[]).map(value => ({ value, label: priority[value].label }))} onChange={v => setField('priority', v as keyof typeof priority)} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Sản phẩm</T>
            <SearchableDropdown value={form?.product ?? ''} placeholder="Chọn sản phẩm" searchPlaceholder="Tìm sản phẩm"
              options={CASE_PRODUCTS.map((p) => ({ value: p, label: p }))}
              onChange={(v) => setField('product', v)} />
          </View>
          <FormField label="Lý do liên hệ" value={form?.contactReason ?? ''} multiline onChangeText={(v) => setField('contactReason', v)} />
          <FormField label="Nội dung xử lý" value={form?.resolution ?? ''} multiline onChangeText={(v) => setField('resolution', v)} />
          <FormField label="Ghi chú" value={form?.notes ?? ''} multiline onChangeText={(v) => setField('notes', v)} />
          <FormField label="File đính kèm" value={form?.attachmentName ?? ''} onChangeText={(v) => setField('attachmentName', v)} />
          {formError !== '' && <T size={12.5} color={C.red}>{formError}</T>}
        </ScrollView>
      </BottomSheet>

        </>
      }
    >
          {/* Một khung trường duy nhất: trường quan hệ (Khách hàng) chỉ là một dòng có nút sửa */}


          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              ['info', 'Thông tin'],
              ['act', 'Hoạt động'],
              ['email', 'Email', emails.length],
              ['call', 'Call', calls.length],
              ['task', 'Task', related.length],
            ]}
          />

          {tab === 'info' && (
            <LayoutTable app="cases" recordId={item.num} rows={[
              {
                key: 'customer',
                label: 'Khách hàng',
                value: item.customer,
                onPress: customer ? () => router.push(`/customers/${customer.id}`) : undefined,
                locked: !customer,
                rightAction: <RelationEditButton onPress={openRelink} label="Đổi khách hàng" />,
              },
              {
                key: 'phone',
                label: 'SĐT',
                value: phoneValue || '—',
              },
              {
                key: 'email',
                label: 'Email',
                value: emailValue || '—',
              },
              { key: 'department', label: 'Bộ phận', value: department?.name ?? 'Chưa phân công', editable: true, onPress: () => openFieldEditor('departmentId') },
              { key: 'source', label: 'Nguồn tiếp nhận', value: item.source || '—', editable: true, onPress: () => openFieldEditor('source') },
              { key: 'kind', label: 'Loại', value: item.kind || '—', editable: true, onPress: () => openFieldEditor('kind') },
              { key: 'priority', label: 'Mức độ ưu tiên', value: item.priority ? priority[item.priority].label : '—', editable: true, onPress: () => openFieldEditor('priority') },
              { key: 'product', label: 'Sản phẩm', value: item.product || '—', editable: true, onPress: () => openFieldEditor('product') },
              { key: 'contactReason', label: 'Lý do liên hệ', value: item.contactReason || '—', editable: true, onPress: () => openFieldEditor('contactReason') },
              { key: 'resolution', label: 'Nội dung xử lý', value: item.resolution || '—', editable: true, onPress: () => openFieldEditor('resolution') },
              { key: 'notes', label: 'Ghi chú', value: item.notes || '—', editable: true, onPress: () => openFieldEditor('notes') },
              { key: 'attachmentName', label: 'File đính kèm', value: item.attachmentName || 'Chưa có', editable: true, onPress: () => openFieldEditor('attachmentName') },
            ]} />
          )}

          {tab === 'act' && <ActivityList items={caseActivity(item.num)} />}

          {tab === 'email' && <EmailThreads emails={emails} />}

          {tab === 'call' && (
            <View style={{ gap: 10 }}>
              {calls.length === 0 ? (
                <Empty text="Chưa có cuộc gọi nào được ghi nhận từ case này." />
              ) : (
                calls.map((call) => (
                  <Card key={call.id} style={{ gap: 5 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <T size={13.5} w={700}>{call.phone}</T>
                      <Badge label={call.status} tone={tones.green} />
                    </View>
                    <T size={12} color={C.sub}>Người gọi: {call.caller} → {call.callee}</T>
                    <T size={12} color={C.muted}>Thời gian: {call.calledAt} · Thời lượng: {call.duration}</T>
                  </Card>
                ))
              )}
            </View>
          )}

          {tab === 'task' && (
            <View style={{ gap: 10 }}>
              {related.length === 0 && <Empty text="Chưa có task." />}
              {related.map((t) => (
                <Card key={t.id} onPress={() => router.push(`/tasks/${t.id}`)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <T w={600} numberOfLines={1} style={{ flex: 1 }}>{t.title}</T>
                    <Badge label={t.status} tone={taskStatus[t.status].tone} />
                  </View>
                  <T size={12} color={C.muted} style={{ marginTop: 6 }}>Hạn: {t.due}</T>
                </Card>
              ))}
            </View>
          )}
    </WorkItemDetail>
  );
}

function FormField({ label, value, onChangeText, multiline }: { label: string; value: string; onChangeText: (v: string) => void; multiline?: boolean }) {
  return (
    <View style={{ gap: 7 }}>
      <T size={13} w={600}>{label}</T>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        multiline={multiline}
        textAlignVertical={multiline ? 'top' : 'center'}
        placeholder={`Nhập ${label.toLowerCase().replace(' *', '')}`}
        placeholderTextColor={C.muted}
        style={[font(), { minHeight: multiline ? 84 : 44, borderWidth: 1, borderColor: C.line, borderRadius: 12, paddingHorizontal: 12, paddingVertical: multiline ? 10 : 0, color: C.ink, fontSize: 13 }]}
      />
    </View>
  );
}
