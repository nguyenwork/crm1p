import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { SearchableDropdown } from '../../components/FieldControls';
import { Icon, type IconName } from '../../components/Icon';
import {
  ActivityList, Badge, BottomBar, BottomSheet, Button, Card, Chip, CommentOrEditBar,
  ActionRow, DetailFieldTable, DetailHeader, EditDialog, Empty, Popover, Screen, T, Tabs, font, usePopover,
} from '../../components/ui';
import { CASE_KINDS, CASE_PRODUCTS, CASE_SOURCES, ME, type Case, type CaseEmailRecord } from '../../data/mock';
import { useStore } from '../../data/store';
import { GUTTER } from '../../layout';
import { C, caseStatus, priority, taskStatus, tones, type CaseStatus } from '../../theme';

type CaseTab = 'act' | 'email' | 'call' | 'task';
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
    setCaseStatus, updateCase, updateTask, deleteCase, logCaseEmail, logCaseCall, addComment, caseActivity,
  } = useStore();
  const [tab, setTab] = useState<CaseTab>('act');
  const [form, setForm] = useState<CaseForm | null>(null);
  const [editingField, setEditingField] = useState<CaseEditField | null>(null);
  const [editingAll, setEditingAll] = useState(false);
  const [formError, setFormError] = useState('');
  const [relinking, setRelinking] = useState(false);
  const [relinkId, setRelinkId] = useState('');
  const [previewEmail, setPreviewEmail] = useState<CaseEmailRecord | null>(null);
  const statusMenu = usePopover();
  const assigneeMenu = usePopover();

  const item = cases.find((c) => c.num === num);
  if (!item) return <Screen><DetailHeader title="Case" fallback="/cases" /><Empty text="Không tìm thấy case." /></Screen>;

  const related = tasks.filter((t) => t.caseNum === item.num);
  const customer = customers.find((c) => c.name === item.customer);
  const department = departments.find((d) => d.id === item.departmentId);
  const emails = caseEmails.filter((e) => e.parentCaseNum === item.num);
  const calls = caseCalls.filter((c) => c.parentCaseNum === item.num);
  const { tone } = caseStatus[item.status];
  const currentAssignee = item.assignee || ME;

  const baseForm = (): CaseForm => ({
    title: item.title,
    status: item.status,
    assignee: currentAssignee,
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
      assignee: form.assignee,
      departmentId: form.departmentId,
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
    updateCase(item.num, { customer: next.name });
    tasks.filter((t) => t.caseNum === item.num).forEach((t) => updateTask(t.id, { customer: next.name }));
    setRelinking(false);
  };

  const handleCall = () => {
    const phone = customer?.phone?.trim();
    if (!phone) return;
    logCaseCall(item.num, phone, item.customer);
    Linking.openURL(`tel:${phone.replace(/\s/g, '')}`);
  };

  const handleSendEmail = () => {
    const email = customer?.email?.trim();
    if (!email) return;
    logCaseEmail(item.num, email, item.title);
    Linking.openURL(`mailto:${email}`);
  };

  const phoneValue = customer?.phone?.trim() ?? '';
  const emailValue = customer?.email?.trim() ?? '';

  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <DetailHeader title={`Case ${item.num}`} fallback="/cases" />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 28, gap: 14 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="Chỉnh sửa tiêu đề case" onPress={() => openFieldEditor('title')}>
            <T size={20} w={700} style={{ lineHeight: 26 }}>{item.title}</T>
          </Pressable>

          {/* Khung nhỏ bên dưới tên case: Thời gian tạo (trái) & Tạo bởi (phải) */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 14, paddingVertical: 10, borderWidth: 1, borderColor: C.lineSoft, borderRadius: 12, backgroundColor: C.white }}>
            <View style={{ gap: 2 }}>
              <T size={11.5} color={C.muted}>Thời gian tạo</T>
              <T size={13} w={600}>{item.created}</T>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <T size={11.5} color={C.muted}>Tạo bởi</T>
              <T size={13} w={600}>{item.by}</T>
            </View>
          </View>

          {/* Khung Trạng thái (trái) & Người xử lý (phải, click để chọn người dùng) */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: C.line, borderRadius: 14, backgroundColor: C.white }}>
            <View style={{ gap: 4, alignItems: 'flex-start' }}>
              <View ref={statusMenu.ref} collapsable={false}>
                <Pressable accessibilityRole="button" accessibilityLabel="Đổi trạng thái case" onPress={statusMenu.open}
                  style={{ height: 34, paddingLeft: 12, paddingRight: 10, borderRadius: 17, backgroundColor: tone.bg, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <T size={12.5} w={600} color={tone.fg}>{item.status}</T>
                  <Icon name="down" size={14} color={tone.fg} />
                </Pressable>
              </View>
            </View>

            <View style={{ gap: 4, alignItems: 'flex-end', flex: 1 }}>
              <View ref={assigneeMenu.ref} collapsable={false}>
                <Pressable accessibilityRole="button" accessibilityLabel="Chọn người xử lý" onPress={assigneeMenu.open}
                  style={{ height: 34, paddingLeft: 12, paddingRight: 10, borderRadius: 17, backgroundColor: C.soft, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <T size={12.5} w={600} color={C.ink} numberOfLines={1}>{currentAssignee}</T>
                  <Icon name="down" size={14} color={C.sub} />
                </Pressable>
              </View>
            </View>
          </View>

          {/* Khung đầu tiên: Khách hàng, SĐT (+ nút Gọi), Email (+ nút Gửi) */}
          <DetailFieldTable rows={[
            {
              key: 'customer',
              label: 'Khách hàng',
              value: item.customer,
              onPress: customer ? () => router.push(`/customers/${customer.id}`) : undefined,
              locked: !customer,
              rightAction: <InlineActionButton icon="edit" label="Sửa" tone={{ bg: C.soft, fg: C.ink }} onPress={openRelink} />,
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
          ]} />

          <ActionRow
            phone={phoneValue} email={emailValue} onCall={handleCall} onEmail={handleSendEmail}
            menu={{
              confirmTitle: `Xóa Case ${item.num}?`,
              confirmMessage: 'Case sẽ bị xóa khỏi danh sách. Thao tác không thể hoàn tác.',
              onDelete: () => { deleteCase(item.num); router.dismissTo('/cases'); },
            }}
          />

          {/* Khung tiếp theo: Bộ phận, Nguồn tiếp nhận, Loại, Mức độ ưu tiên, Sản phẩm, Lý do liên hệ, Nội dung xử lý, Ghi chú, File đính kèm */}
          <DetailFieldTable rows={[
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

          <Tabs
            value={tab}
            onChange={setTab}
            tabs={[
              ['act', 'Hoạt động'],
              ['email', 'Email', emails.length],
              ['call', 'Call', calls.length],
              ['task', 'Task', related.length],
            ]}
          />

          {tab === 'act' && <ActivityList items={caseActivity(item.num)} />}

          {tab === 'email' && (
            <View style={{ gap: 10 }}>
              {emails.length === 0 ? (
                <Empty text="Chưa có email nào được ghi nhận cho case này." />
              ) : (
                emails.map((email) => (
                  <Card key={email.id} onPress={() => setPreviewEmail(email)} style={{ gap: 6 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <T size={13} w={700} numberOfLines={1} style={{ flex: 1 }}>{email.subject}</T>
                      <T size={11.5} color={C.muted}>{email.sentAt}</T>
                    </View>
                    <T size={12} color={C.sub} numberOfLines={1}>Từ: {email.from}</T>
                    <T size={12} color={C.sub} numberOfLines={1}>Đến: {email.to}</T>
                    <T size={12.5} color={C.muted} numberOfLines={2} style={{ lineHeight: 18, marginTop: 2 }}>{email.body}</T>
                  </Card>
                ))
              )}
            </View>
          )}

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
        </ScrollView>

        <BottomBar>
          <CommentOrEditBar
            onEdit={openFullEditor}
            onSend={(text) => { addComment(`case:${item.num}`, text); setTab('act'); }}
          />
        </BottomBar>
      </KeyboardAvoidingView>

      <Popover top={statusMenu.top} onClose={statusMenu.close} width={240}>
        {(Object.keys(caseStatus) as CaseStatus[]).map((s) => (
          <Pressable key={s} onPress={() => { setCaseStatus(item.num, s); statusMenu.close(); }}
            style={{ height: 40, paddingHorizontal: 12, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: s === item.status ? C.mintSoft : 'transparent' }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: caseStatus[s].dot }} />
            <T w={s === item.status ? 700 : 500}>{s}</T>
          </Pressable>
        ))}
      </Popover>

      <Popover top={assigneeMenu.top} onClose={assigneeMenu.close} width={260}>
        {users.map((u) => (
          <Pressable key={u.id} onPress={() => { updateCase(item.num, { assignee: u.name }); assigneeMenu.close(); }}
            style={{ minHeight: 42, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: u.name === currentAssignee ? C.mintSoft : 'transparent' }}>
            <View style={{ flex: 1 }}>
              <T size={13} w={u.name === currentAssignee ? 700 : 500}>{u.name}</T>
              <T size={11.5} color={C.muted}>{u.position}</T>
            </View>
            {u.name === currentAssignee && <Icon name="check" size={16} color={C.green} />}
          </Pressable>
        ))}
      </Popover>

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
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CASE_SOURCES.map((opt) => (
              <Chip key={opt} label={opt} active={form?.source === opt} onPress={() => setField('source', opt)} />
            ))}
          </View>
        ) : editingField === 'kind' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {CASE_KINDS.map((opt) => (
              <Chip key={opt} label={opt} active={form?.kind === opt} onPress={() => setField('kind', opt)} />
            ))}
          </View>
        ) : editingField === 'priority' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(Object.keys(priority) as (keyof typeof priority)[]).map((k) => (
              <Chip key={k} label={priority[k].label} active={form?.priority === k} onPress={() => setField('priority', k)} />
            ))}
          </View>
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
            <SearchableDropdown value={form?.assignee ?? ''} placeholder="Chọn người xử lý" searchPlaceholder="Tìm người dùng"
              options={users.map((u) => ({ value: u.name, label: u.name }))}
              onChange={(v) => setField('assignee', v)} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Bộ phận</T>
            <SearchableDropdown value={form?.departmentId ?? ''} placeholder="Chọn bộ phận" searchPlaceholder="Tìm bộ phận"
              options={departments.map((d) => ({ value: d.id, label: d.name }))}
              onChange={(v) => setField('departmentId', v)} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Nguồn tiếp nhận</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {CASE_SOURCES.map((opt) => (
                <Chip key={opt} label={opt} active={form?.source === opt} onPress={() => setField('source', opt)} />
              ))}
            </View>
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Loại</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {CASE_KINDS.map((opt) => (
                <Chip key={opt} label={opt} active={form?.kind === opt} onPress={() => setField('kind', opt)} />
              ))}
            </View>
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Mức độ ưu tiên</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
              {(Object.keys(priority) as (keyof typeof priority)[]).map((k) => (
                <Chip key={k} label={priority[k].label} active={form?.priority === k} onPress={() => setField('priority', k)} />
              ))}
            </View>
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

      {/* Xem chi tiết email khi bấm vào thẻ email */}
      <Modal visible={previewEmail !== null} transparent animationType="fade" onRequestClose={() => setPreviewEmail(null)} statusBarTranslucent navigationBarTranslucent>
        <View style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.32)' }}>
          <Pressable accessibilityLabel="Đóng" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }} onPress={() => setPreviewEmail(null)} />
          <View style={{ width: '100%', maxWidth: 460, maxHeight: '80%', alignSelf: 'center', backgroundColor: C.white, borderRadius: 20, padding: 18, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
              <T size={16} w={700} style={{ flex: 1 }}>{previewEmail?.subject}</T>
              <Pressable accessibilityRole="button" onPress={() => setPreviewEmail(null)} style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="close" size={16} color={C.sub} />
              </Pressable>
            </View>
            <T size={12} color={C.sub}>Từ: {previewEmail?.from}</T>
            <T size={12} color={C.sub}>Đến: {previewEmail?.to}</T>
            <T size={12} color={C.muted}>Ngày gửi: {previewEmail?.sentAt}</T>
            <ScrollView style={{ marginTop: 4, borderTopWidth: 1, borderColor: C.lineSoft, paddingTop: 10 }}>
              <T size={13.5} style={{ lineHeight: 20 }}>{previewEmail?.body}</T>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </Screen>
  );
}

function InlineActionButton({ icon, label, tone, onPress }: { icon: IconName; label: string; tone: { bg: string; fg: string }; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={{ height: 30, paddingHorizontal: 10, borderRadius: 9, backgroundColor: tone.bg, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <Icon name={icon} size={13} color={tone.fg} />
      <T size={12} w={600} color={tone.fg}>{label}</T>
    </Pressable>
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
