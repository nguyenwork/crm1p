import { API_ENABLED } from '../../api/client';
import { WorkItemDetail } from '../../components/layouts';
import { LayoutTable } from '../../components/layouttable';
import { getApp } from '../../apps/registry';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Pressable, ScrollView, TextInput, View } from 'react-native';
import { CalendarDateField, SearchableDropdown } from '../../components/FieldControls';
import { Icon } from '../../components/Icon';
import {
  ActivityList, BottomBar, BottomSheet, Button, Chip, CommentOrEditBar,
  ActionRow, RelationEditButton, DetailFieldTable, DetailHeader, EditDialog, Empty, Popover, Screen, T, Tabs, font, usePopover,
} from '../../components/ui';
import { ME, type Task } from '../../data/mock';
import { useStore } from '../../data/store';
import { parseDay } from '../../dates';
import { GUTTER } from '../../layout';
import { C, priority, taskStatus, tones, type TaskStatus } from '../../theme';

type TaskEditField = 'title' | 'prio' | 'due' | 'description';
type TaskForm = {
  title: string;
  status: TaskStatus;
  assignee: string;
  prio: keyof typeof priority;
  due: string;
  description: string;
};

const TASK_FIELD_LABELS: Record<TaskEditField, string> = {
  title: 'Tiêu đề task',
  prio: 'Mức độ ưu tiên',
  due: 'Hạn hoàn thành',
  description: 'Mô tả',
};

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { canDeleteRecords, canWriteRecords, canAssignRecords, tasks, cases, customers, users, departments, setTaskStatus, updateTask, deleteTask, addComment, taskActivity, auditOf, startCall, composeEmail } = useStore();
  const [tab, setTab] = useState<'info' | 'desc' | 'act'>('info');
  const [form, setForm] = useState<TaskForm | null>(null);
  const [editingField, setEditingField] = useState<TaskEditField | null>(null);
  const [editingAll, setEditingAll] = useState(false);
  const [formError, setFormError] = useState('');
  const [relation, setRelation] = useState<'case' | 'customer' | null>(null);
  const [relationId, setRelationId] = useState('');
  const statusMenu = usePopover();
  const assigneeMenu = usePopover();

  const item = tasks.find((t) => t.id === id);
  if (!item) return <Screen><DetailHeader title="Task" fallback="/tasks" /><Empty text="Không tìm thấy task." /></Screen>;

  const customer = customers.find((c) => item.customerId ? c.id === item.customerId : c.name === item.customer);
  const { tone } = taskStatus[item.status];
  const currentAssignee = item.assignee || (API_ENABLED ? 'Chưa giao' : ME);

  const openRelation = (kind: 'case' | 'customer') => {
    setRelationId(kind === 'case' ? item.caseNum : customer?.id ?? '');
    setRelation(kind);
  };
  const saveRelation = () => {
    if (relation === 'case') {
      const c = cases.find((x) => x.num === relationId);
      if (c) updateTask(item.id, { caseNum: c.num, customer: c.customer });
    } else {
      const c = customers.find((x) => x.id === relationId);
      if (c) updateTask(item.id, { customer: c.name });
    }
    setRelation(null);
  };

  const baseForm = (): TaskForm => ({
    title: item.title,
    status: item.status,
    assignee: API_ENABLED ? item.assigneeId ?? '' : currentAssignee,
    prio: item.prio,
    due: item.due,
    description: item.description ?? '',
  });

  const openFieldEditor = (field: TaskEditField) => {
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

  const setField = <K extends keyof TaskForm>(key: K, value: TaskForm[K]) =>
    setForm((current) => current ? { ...current, [key]: value } : current);

  const saveSingleField = () => {
    if (!form || !editingField) return;
    if (editingField === 'title' && !form.title.trim()) {
      setFormError('Tiêu đề task không được để trống.');
      return;
    }
    if (editingField === 'due' && form.due.trim() && !parseDay(form.due.trim())) {
      setFormError('Hạn hoàn thành cần kết thúc bằng ngày dd/mm/yyyy.');
      return;
    }
    const val = form[editingField];
    updateTask(item.id, { [editingField]: typeof val === 'string' ? val.trim() : val } as Partial<Task>);
    closeEditor();
  };

  const saveAll = () => {
    if (!form) return;
    if (!form.title.trim()) {
      setFormError('Tiêu đề task không được để trống.');
      return;
    }
    if (form.due.trim() && !parseDay(form.due.trim())) {
      setFormError('Hạn hoàn thành cần kết thúc bằng ngày dd/mm/yyyy.');
      return;
    }
    updateTask(item.id, {
      title: form.title.trim(),
      status: form.status,
      ...(API_ENABLED ? (form.assignee !== item.assigneeId ? {assigneeId:form.assignee} : {}) : {assignee:form.assignee}),
      prio: form.prio,
      due: form.due.trim(),
      description: form.description.trim(),
    });
    closeEditor();
  };

  return (
    <WorkItemDetail
      app={getApp('tasks')}
      headerTitle="Task"
      title={
        <Pressable accessibilityRole="button" accessibilityLabel="Chỉnh sửa tiêu đề task" onPress={() => openFieldEditor('title')}>
          <T size={20} w={700} style={{ lineHeight: 26 }}>{item.title}</T>
        </Pressable>
      }
      audit={auditOf('task', item.id)}
      statusSlot={
        <View ref={statusMenu.ref} collapsable={false}>
          <Pressable accessibilityRole="button" accessibilityLabel="Đổi trạng thái task" disabled={!canWriteRecords} onPress={statusMenu.open}
            style={{ height: 34, maxWidth: '100%', paddingLeft: 12, paddingRight: 10, borderRadius: 17, backgroundColor: tone.bg, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T size={12.5} w={600} color={tone.fg} numberOfLines={1} style={{ flexShrink: 1, minWidth: 0 }}>{item.status}</T>
            <Icon name="down" size={14} color={tone.fg} />
          </Pressable>
        </View>
      }
      assigneeSlot={
        <View ref={assigneeMenu.ref} collapsable={false}>
          <Pressable accessibilityRole="button" accessibilityLabel="Chọn người xử lý" disabled={!canAssignRecords} onPress={assigneeMenu.open}
            style={{ height: 34, paddingLeft: 12, paddingRight: 10, borderRadius: 17, backgroundColor: C.soft, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <T size={12.5} w={600} color={C.ink} numberOfLines={1} style={{ flexShrink: 1, minWidth: 0 }}>{currentAssignee}</T>
            <Icon name="down" size={14} color={C.sub} />
          </Pressable>
        </View>
      }
      highlight={
          <Pressable accessibilityRole="button" onPress={() => openFieldEditor('due')}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: tones.yellow.bg }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="clock" color={tones.yellow.fg} />
            </View>
            <View style={{ flex: 1 }}>
              <T size={12} color={tones.yellow.fg}>Hạn hoàn thành</T>
              <T size={15} w={700}>{item.due}</T>
            </View>
          </Pressable>
      }
      contact={customer ? {
        phone: customer.phone, email: customer.email,
        onCall: () => startCall(customer.phone, customer.name),
        onEmail: () => composeEmail({ to: customer.email, vars: { 'customer.name': customer.name, 'customer.email': customer.email, 'customer.phone': customer.phone, 'case.num': item.caseNum ?? '', 'case.title': item.title } }),
      } : undefined}
      menu={{ hidden: !canDeleteRecords,
        confirmTitle: `Xóa Task "${item.title}"?`,
        confirmMessage: 'Task sẽ bị xóa khỏi danh sách. Thao tác không thể hoàn tác.',
        onDelete: () => { deleteTask(item.id); router.dismissTo(getApp('tasks').route); },
      }}
      bottom={!canWriteRecords ? null :
          <CommentOrEditBar
            onEdit={openFullEditor}
            onSend={(text) => { addComment(`task:${item.id}`, text); setTab('act'); }}
          />
}
      overlays={
        <>

      <Popover top={statusMenu.top} onClose={statusMenu.close} width={220}>
        {(Object.keys(taskStatus) as TaskStatus[]).map((s) => (
          <Pressable key={s} onPress={() => { setTaskStatus(item.id, s); statusMenu.close(); }}
            style={{ height: 40, paddingHorizontal: 12, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: s === item.status ? C.mintSoft : 'transparent' }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: taskStatus[s].dot }} />
            <T w={s === item.status ? 700 : 500}>{s}</T>
          </Pressable>
        ))}
      </Popover>

      <Popover top={assigneeMenu.top} onClose={assigneeMenu.close} width={260}>
        {users.map((u) => (
          <Pressable key={u.id} onPress={() => { updateTask(item.id, API_ENABLED ? {assigneeId:u.id} : {assignee:u.name}); assigneeMenu.close(); }}
            style={{ minHeight: 42, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: u.name === currentAssignee ? C.mintSoft : 'transparent' }}>
            <View style={{ flex: 1 }}>
              <T size={13} w={u.name === currentAssignee ? 700 : 500}>{u.name}</T>
              <T size={11.5} color={C.muted}>{u.position}</T>
            </View>
            {u.name === currentAssignee && <Icon name="check" size={16} color={C.green} />}
          </Pressable>
        ))}
      </Popover>

      <EditDialog visible={relation !== null} title={relation === 'case' ? 'Đổi case liên quan' : 'Đổi khách hàng'} onCancel={() => setRelation(null)} onSave={saveRelation}>
        {relation === 'case' ? (
          <SearchableDropdown value={relationId} placeholder="Chọn case" searchPlaceholder="Tìm theo số case hoặc tiêu đề"
            options={cases.map((c) => ({ value: c.num, label: `Case ${c.num} · ${c.title}`, searchText: `${c.num} ${c.title} ${c.customer}` }))}
            onChange={setRelationId} />
        ) : (
          <SearchableDropdown value={relationId} placeholder="Chọn khách hàng" searchPlaceholder="Tìm theo tên hoặc số điện thoại"
            options={customers.map((c) => ({ value: c.id, label: `${c.name} · ${c.phone}`, searchText: `${c.name} ${c.phone}` }))}
            onChange={setRelationId} />
        )}
      </EditDialog>

      <EditDialog
        visible={form !== null && editingField !== null}
        title={`Chỉnh sửa ${editingField ? TASK_FIELD_LABELS[editingField] : ''}`}
        onCancel={closeEditor}
        onSave={saveSingleField}
        error={formError}
      >
        {editingField === 'prio' ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {(Object.keys(priority) as (keyof typeof priority)[]).map((k) => (
              <Chip key={k} label={priority[k].label} active={form?.prio === k} onPress={() => setField('prio', k)} />
            ))}
          </View>
        ) : editingField === 'due' ? (
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Hạn hoàn thành (dd/mm/yyyy)</T>
            <CalendarDateField value={form?.due ?? ''} onChangeText={(v) => setField('due', v)} />
          </View>
        ) : editingField ? (
          <FormField
            label={TASK_FIELD_LABELS[editingField]}
            value={String(form?.[editingField] ?? '')}
            multiline={editingField === 'description'}
            onChangeText={(v) => setField(editingField, v as never)}
          />
        ) : null}
      </EditDialog>

      <BottomSheet visible={form !== null && editingAll} onClose={closeEditor} maxHeight="90%" padding={18}>
        <View style={{ gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderColor: C.lineSoft }}>
          <T size={19} w={700}>Chỉnh sửa Task</T>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Hủy" onPress={closeEditor} />
            <Button variant="primary" label="Lưu" onPress={saveAll} />
          </View>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, paddingTop: 14, paddingBottom: 20 }}>
          <FormField label="Tiêu đề task *" value={form?.title ?? ''} onChangeText={(v) => setField('title', v)} />
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Trạng thái</T>
            <SearchableDropdown value={form?.status ?? ''} placeholder="Chọn trạng thái" searchPlaceholder="Tìm trạng thái"
              options={(Object.keys(taskStatus) as TaskStatus[]).map((s) => ({ value: s, label: s }))}
              onChange={(v) => setField('status', v as TaskStatus)} />
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Người xử lý</T>
            {canAssignRecords ? <SearchableDropdown value={form?.assignee ?? ''} placeholder="Chọn người xử lý" searchPlaceholder="Tìm người dùng"
              options={users.filter(u=>u.active).map(u=>({value:API_ENABLED ? u.id : u.name,label:API_ENABLED ? u.name+' · '+u.username : u.name}))}
              onChange={(v) => setField('assignee', v)} /> : <T>{currentAssignee}</T>}
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Mức độ ưu tiên</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {(Object.keys(priority) as (keyof typeof priority)[]).map((k) => (
                <Chip key={k} label={priority[k].label} active={form?.prio === k} onPress={() => setField('prio', k)} />
              ))}
            </View>
          </View>
          <View style={{ gap: 7 }}>
            <T size={13} w={600}>Hạn hoàn thành</T>
            <CalendarDateField value={form?.due ?? ''} onChangeText={(v) => setField('due', v)} />
          </View>
          <FormField label="Mô tả" value={form?.description ?? ''} multiline onChangeText={(v) => setField('description', v)} />
          {formError !== '' && <T size={12.5} color={C.red}>{formError}</T>}
        </ScrollView>
      </BottomSheet>
        </>
      }
    >


          <Tabs value={tab} onChange={setTab} tabs={[['info', 'Thông tin'], ['desc', 'Mô tả'], ['act', 'Hoạt động']]} />

          {tab === 'info' && (
            <LayoutTable app="tasks" recordId={item.id} rows={[
              { key: 'case', label: 'Liên quan', value: `Case ${item.caseNum}`, onPress: () => router.push(`/cases/${item.caseNum}`), rightAction: <RelationEditButton onPress={() => openRelation('case')} label="Đổi case liên quan" /> },
              { key: 'customer', label: 'Khách hàng', value: item.customer, onPress: customer ? () => router.push(`/customers/${customer.id}`) : undefined, locked: !customer, rightAction: API_ENABLED ? undefined : <RelationEditButton onPress={() => openRelation('customer')} label="Đổi khách hàng" /> },
              { key: 'prio', label: 'Mức độ ưu tiên', value: priority[item.prio].label, editable: true, onPress: () => openFieldEditor('prio') },
              { key: 'due', label: 'Hạn hoàn thành', value: item.due, editable: true, onPress: () => openFieldEditor('due') },
            ]} />
          )}

          {tab === 'desc' && (
            <Pressable accessibilityRole="button" onPress={() => openFieldEditor('description')}>
              <T color={C.sub} style={{ lineHeight: 22 }}>{item.description || 'Chưa có mô tả.'}</T>
            </Pressable>
          )}
          {tab === 'act' && <ActivityList items={taskActivity(item.id)} />}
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
