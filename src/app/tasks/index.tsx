import { useState } from 'react';
import { type FilterField } from '../../components/AdvancedFilter';
import { isOverdue, TaskCard } from '../../components/cards';
import { TaskFormSheet } from '../../components/forms';
import { dateMatch, ListView, type SortOption } from '../../components/listview';
import { type Task } from '../../data/mock';
import { useStore } from '../../data/store';
import { parseDay } from '../../dates';
import { priority, taskStatus, type TaskStatus } from '../../theme';

export default function Tasks() {
  const { canWriteRecords, loading, tasks } = useStore();
  const [adding, setAdding] = useState(false);

  const fields: FilterField<Task, string>[] = [
    { id: 'title', label: 'Tiêu đề task', kind: 'text', getValue: (t) => t.title },
    { id: 'status', label: 'Trạng thái', kind: 'select', options: Object.keys(taskStatus), getValue: (t) => t.status },
    { id: 'prio', label: 'Mức độ ưu tiên', kind: 'select', options: Object.values(priority).map((p) => p.label), getValue: (t) => priority[t.prio].label },
    { id: 'due', label: 'Hạn hoàn thành', kind: 'date', getValue: (t) => t.due },
    { id: 'caseNum', label: 'Số Case', kind: 'text', getValue: (t) => t.caseNum },
    { id: 'customer', label: 'Khách hàng', kind: 'text', getValue: (t) => t.customer },
    { id: 'assignee', label: 'Người xử lý', kind: 'text', getValue: (t) => t.assignee ?? '' },
    { id: 'by', label: 'Tạo bởi', kind: 'text', getValue: (t) => t.by },
    { id: 'createdAt', label: 'Ngày tạo', kind: 'date', getValue: (t) => t.createdAt ?? '' },
  ];

  const sorts: SortOption<Task>[] = [
    { key: 'due', label: 'Hạn gần nhất', compare: (a, b) => parseDay(a.due)!.getTime() - parseDay(b.due)!.getTime() },
    { key: 'prio', label: 'Ưu tiên cao trước', compare: (a, b) => Object.keys(priority).indexOf(a.prio) - Object.keys(priority).indexOf(b.prio) },
  ];

  return (
    <ListView
      app="tasks"
      items={tasks}
      loading={loading}
      keyOf={(t) => t.id}
      searchText={(t) => `${t.title} case ${t.caseNum} ${t.customer}`}
      fields={fields}
      quick={{ options: (Object.keys(taskStatus) as TaskStatus[]).map((s) => ({ key: s, dot: taskStatus[s].dot })), keyOf: (t) => t.status }}
      date={{ options: ['all', 'overdue', 'today', 'tomorrow', 'week', 'month'], placeholder: 'Hạn', matches: (t, v) => dateMatch(v, parseDay(t.due), isOverdue(t)) }}
      sorts={sorts}
      renderRow={(t) => <TaskCard item={t} />}
      onAdd={canWriteRecords ? () => setAdding(true) : undefined}
      sheet={<TaskFormSheet visible={adding} onClose={() => setAdding(false)} />}
    />
  );
}
