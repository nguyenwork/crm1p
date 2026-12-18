import { canCreate } from '../../apps/permissions';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { matchesCriteria, SearchWithFilter, type Criterion, type FilterField } from '../../components/AdvancedFilter';
import { isOverdue, TaskCard } from '../../components/cards';
import type { DateValue } from '../../components/DateFilter';
import { FilterBar } from '../../components/FilterBar';
import { Empty, Fab, ListHeader, Screen, SkeletonList } from '../../components/ui';
import type { Task } from '../../data/mock';
import { useStore } from '../../data/store';
import { inRange, parseDay, PRESETS, type PresetKey } from '../../dates';
import { TaskFormSheet } from '../../components/forms';
import { GUTTER } from '../../layout';
import { priority, taskStatus, type TaskStatus } from '../../theme';

type TaskFieldId = 'title' | 'status' | 'prio' | 'due' | 'caseNum' | 'customer' | 'assignee' | 'by' | 'createdAt';

export default function Tasks() {
  const { loading, tasks } = useStore();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const [criteria, setCriteria] = useState<Criterion<TaskFieldId>[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [date, setDate] = useState<DateValue>('all');

  const fields: FilterField<Task, TaskFieldId>[] = [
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

  const q = query.trim().toLowerCase();
  const range = typeof date !== 'string' ? date : date === 'all' || date === 'overdue' ? null : PRESETS[date as PresetKey];
  const matched = tasks.filter((t) =>
    (date === 'overdue' ? isOverdue(t) : !range || inRange(parseDay(t.due)!, range))
    && `${t.title} case ${t.caseNum} ${t.customer}`.toLowerCase().includes(q)
    && matchesCriteria(t, fields, criteria),
  );
  const list = matched.filter((t) => selected.length === 0 || selected.includes(t.status));
  const statuses = (Object.keys(taskStatus) as TaskStatus[]).map((s) => ({ key: s, dot: taskStatus[s].dot, count: matched.filter((t) => t.status === s).length }));

  return (
    <Screen>
      <ListHeader title="Task" subtitle={`${list.length} task`} addLabel="Tạo task mới" />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 12 }}>
        <SearchWithFilter
          query={query}
          onQueryChange={setQuery}
          placeholder="Tìm tên task, case, khách hàng"
          fields={fields}
          criteria={criteria}
          onCriteriaChange={setCriteria}
        />
        <FilterBar statuses={statuses} selected={selected} onSelected={setSelected} date={date} onDate={setDate}
          dateOptions={['all', 'overdue', 'today', 'tomorrow', 'week', 'month']} datePlaceholder="Hạn" />
      </View>
      <FlatList
        data={loading ? [] : list}
        keyExtractor={(t) => t.id}
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 14, paddingBottom: 130, gap: 10 }}
        ListEmptyComponent={loading ? <SkeletonList /> : <Empty text="Không có task nào phù hợp." />}
        renderItem={({ item }) => <TaskCard item={item} />}
      />
      {canCreate('tasks') && <Fab label="Tạo task mới" onPress={() => setAdding(true)} />}
      <TaskFormSheet visible={adding} onClose={() => setAdding(false)} />
    </Screen>
  );
}
