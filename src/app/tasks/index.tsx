import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { BottomNav } from '../../components/BottomNav';
import { isOverdue, TaskCard } from '../../components/cards';
import type { DateValue } from '../../components/DateFilter';
import { FilterBar } from '../../components/FilterBar';
import { Empty, ListHeader, Screen, SearchBox, SkeletonList } from '../../components/ui';
import { useStore } from '../../data/store';
import { inRange, parseDay, PRESETS, type PresetKey } from '../../dates';
import { taskStatus, type TaskStatus } from '../../theme';
import { GUTTER } from '../../layout';

export default function Tasks() {
  const { loading, tasks } = useStore();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [date, setDate] = useState<DateValue>('all');

  const q = query.trim().toLowerCase();
  const range = typeof date !== 'string' ? date : date === 'all' || date === 'overdue' ? null : PRESETS[date as PresetKey];
  const matched = tasks.filter((t) =>
    (date === 'overdue' ? isOverdue(t) : !range || inRange(parseDay(t.due)!, range)) &&
    `${t.title} case ${t.caseNum} ${t.customer}`.toLowerCase().includes(q));
  const list = matched.filter((t) => selected.length === 0 || selected.includes(t.status));
  const statuses = (Object.keys(taskStatus) as TaskStatus[]).map((s) => ({ key: s, dot: taskStatus[s].dot, count: matched.filter((t) => t.status === s).length }));

  return (
    <Screen>
      <ListHeader title="Task" subtitle={`${list.length} task`} addLabel="Tạo task mới" />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 12 }}>
        <SearchBox value={query} onChangeText={setQuery} placeholder="Tìm tên task, case, khách hàng" />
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
      <BottomNav />
    </Screen>
  );
}
