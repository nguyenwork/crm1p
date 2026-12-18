import { canCreate } from '../../apps/permissions';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { matchesCriteria, SearchWithFilter, type Criterion, type FilterField } from '../../components/AdvancedFilter';
import { CaseCard } from '../../components/cards';
import type { DateValue } from '../../components/DateFilter';
import { FilterBar } from '../../components/FilterBar';
import { Empty, Fab, ListHeader, Screen, SkeletonList } from '../../components/ui';
import { CASE_KINDS, CASE_PRODUCTS, CASE_SOURCES, type Case } from '../../data/mock';
import { useStore } from '../../data/store';
import { inRange, parseDay, PRESETS, type PresetKey } from '../../dates';
import { CaseFormSheet } from '../../components/forms';
import { GUTTER } from '../../layout';
import { caseStatus, priority, type CaseStatus } from '../../theme';

type CaseFieldId =
  | 'num' | 'title' | 'customer' | 'status' | 'department' | 'assignee'
  | 'by' | 'created' | 'source' | 'kind' | 'priority' | 'product';

export default function Cases() {
  // /cases?active=1: chỉ các case đang xử lý (nút "Xem tất cả" ở trang chủ)
  const activeOnly = useLocalSearchParams<{ active?: string }>().active === '1';
  const { loading, cases, departments } = useStore();
  const [adding, setAdding] = useState(false);
  const [query, setQuery] = useState('');
  const [criteria, setCriteria] = useState<Criterion<CaseFieldId>[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [date, setDate] = useState<DateValue>('all');

  const fields: FilterField<Case, CaseFieldId>[] = [
    { id: 'num', label: 'Số case', kind: 'text', getValue: (c) => c.num },
    { id: 'title', label: 'Tiêu đề case', kind: 'text', getValue: (c) => c.title },
    { id: 'customer', label: 'Khách hàng', kind: 'text', getValue: (c) => c.customer },
    { id: 'status', label: 'Trạng thái', kind: 'select', options: Object.keys(caseStatus), getValue: (c) => c.status },
    { id: 'department', label: 'Bộ phận', kind: 'select', options: departments.map((d) => d.name), getValue: (c) => departments.find((d) => d.id === c.departmentId)?.name ?? '' },
    { id: 'assignee', label: 'Người xử lý', kind: 'text', getValue: (c) => c.assignee ?? '' },
    { id: 'by', label: 'Tạo bởi', kind: 'text', getValue: (c) => c.by },
    { id: 'created', label: 'Ngày tạo', kind: 'date', getValue: (c) => c.created },
    { id: 'source', label: 'Nguồn tiếp nhận', kind: 'select', options: CASE_SOURCES, getValue: (c) => c.source ?? '' },
    { id: 'kind', label: 'Loại', kind: 'select', options: CASE_KINDS, getValue: (c) => c.kind ?? '' },
    { id: 'priority', label: 'Mức độ ưu tiên', kind: 'select', options: Object.values(priority).map((p) => p.label), getValue: (c) => c.priority ? priority[c.priority].label : '' },
    { id: 'product', label: 'Sản phẩm', kind: 'select', options: CASE_PRODUCTS, getValue: (c) => c.product ?? '' },
  ];

  const q = query.trim().toLowerCase();
  const closed = (s: CaseStatus) => s === 'Closed' || s === 'Cancelled';
  const pool = cases.filter((c) => !activeOnly || !closed(c.status));
  const range = typeof date !== 'string' ? date : date === 'all' || date === 'overdue' ? null : PRESETS[date as PresetKey];
  const matched = pool.filter((c) =>
    (!range || inRange(parseDay(c.created)!, range))
    && `${c.title} ${c.customer} ${c.num}`.toLowerCase().includes(q)
    && matchesCriteria(c, fields, criteria),
  );
  const list = matched.filter((c) => selected.length === 0 || selected.includes(c.status));
  const statuses = (Object.keys(caseStatus) as CaseStatus[])
    .filter((s) => !activeOnly || !closed(s))
    .map((s) => ({ key: s, dot: caseStatus[s].dot, count: matched.filter((c) => c.status === s).length }));

  return (
    <Screen>
      <ListHeader title={activeOnly ? 'Case đang xử lý' : 'Case'} subtitle={`${list.length} case`} addLabel="Tạo case mới" />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 12 }}>
        <SearchWithFilter
          query={query}
          onQueryChange={setQuery}
          placeholder="Tìm tên case, khách hàng, số case"
          fields={fields}
          criteria={criteria}
          onCriteriaChange={setCriteria}
        />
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
      {canCreate('cases') && <Fab label="Tạo case mới" onPress={() => setAdding(true)} />}
      <CaseFormSheet visible={adding} onClose={() => setAdding(false)} />
    </Screen>
  );
}
