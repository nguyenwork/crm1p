import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { BottomNav } from '../../components/BottomNav';
import { CaseCard } from '../../components/cards';
import type { DateValue } from '../../components/DateFilter';
import { FilterBar } from '../../components/FilterBar';
import { Empty, ListHeader, Screen, SearchBox, SkeletonList } from '../../components/ui';
import { useStore } from '../../data/store';
import { inRange, parseDay, PRESETS, type PresetKey } from '../../dates';
import { caseStatus, type CaseStatus } from '../../theme';
import { GUTTER } from '../../layout';

export default function Cases() {
  // /cases?active=1: chỉ các case đang xử lý (nút "Xem tất cả" ở trang chủ)
  const activeOnly = useLocalSearchParams<{ active?: string }>().active === '1';
  const { loading, cases } = useStore();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [date, setDate] = useState<DateValue>('all');

  const q = query.trim().toLowerCase();
  const closed = (s: CaseStatus) => s === 'Closed' || s === 'Cancelled';
  const pool = cases.filter((c) => !activeOnly || !closed(c.status));
  const range = typeof date !== 'string' ? date : date === 'all' || date === 'overdue' ? null : PRESETS[date as PresetKey];
  const matched = pool.filter((c) => (!range || inRange(parseDay(c.created)!, range)) && `${c.title} ${c.customer} ${c.num}`.toLowerCase().includes(q));
  const list = matched.filter((c) => selected.length === 0 || selected.includes(c.status));
  const statuses = (Object.keys(caseStatus) as CaseStatus[])
    .filter((s) => !activeOnly || !closed(s))
    .map((s) => ({ key: s, dot: caseStatus[s].dot, count: matched.filter((c) => c.status === s).length }));

  return (
    <Screen>
      <ListHeader title={activeOnly ? 'Case đang xử lý' : 'Case'} subtitle={`${list.length} case`} addLabel="Tạo case mới" />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 12 }}>
        <SearchBox value={query} onChangeText={setQuery} placeholder="Tìm tên case, khách hàng, số case" />
        <FilterBar statuses={statuses} selected={selected} onSelected={setSelected} date={date} onDate={setDate}
          dateOptions={['all', 'today', 'yesterday', 'last7', 'month']} datePlaceholder="Thời gian" />
      </View>
      <FlatList
        data={loading ? [] : list}
        keyExtractor={(c) => c.num}
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 14, paddingBottom: 130, gap: 10 }}
        ListEmptyComponent={loading ? <SkeletonList /> : <Empty text="Không có case nào phù hợp." />}
        renderItem={({ item }) => <CaseCard item={item} />}
      />
      <BottomNav />
    </Screen>
  );
}
