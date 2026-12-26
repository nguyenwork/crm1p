import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { type FilterField } from '../../components/AdvancedFilter';
import { CaseCard } from '../../components/cards';
import { CaseFormSheet } from '../../components/forms';
import { dateMatch, ListView, type SortOption } from '../../components/listview';
import { CASE_KINDS, CASE_PRODUCTS, CASE_SOURCES, type Case } from '../../data/mock';
import { useStore } from '../../data/store';
import { parseDay } from '../../dates';
import { caseStatus, priority, type CaseStatus } from '../../theme';

const closed = (s: CaseStatus) => s === 'Closed' || s === 'Cancelled';

export default function Cases() {
  // /cases?active=1: chỉ các case đang xử lý (nút "Xem tất cả" ở trang chủ)
  const activeOnly = useLocalSearchParams<{ active?: string }>().active === '1';
  const { canWriteRecords, loading, cases, departments } = useStore();
  const [adding, setAdding] = useState(false);
  const pool = cases.filter((c) => !activeOnly || !closed(c.status));

  const fields: FilterField<Case, string>[] = [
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

  const sorts: SortOption<Case>[] = [
    { key: 'newest', label: 'Mới nhất', compare: (a, b) => Number(b.num) - Number(a.num) },
    { key: 'oldest', label: 'Cũ nhất', compare: (a, b) => Number(a.num) - Number(b.num) },
  ];

  return (
    <ListView
      app="cases"
      title={activeOnly ? 'Case đang xử lý' : undefined}
      items={pool}
      loading={loading}
      keyOf={(c) => c.num}
      searchText={(c) => `${c.title} ${c.customer} ${c.num}`}
      fields={fields}
      quick={{
        options: (Object.keys(caseStatus) as CaseStatus[]).filter((s) => !activeOnly || !closed(s)).map((s) => ({ key: s, dot: caseStatus[s].dot })),
        keyOf: (c) => c.status,
      }}
      date={{ options: ['all', 'today', 'yesterday', 'last7', 'month'], placeholder: 'Thời gian', matches: (c, v) => dateMatch(v, parseDay(c.created)) }}
      sorts={sorts}
      renderRow={(c) => <CaseCard item={c} />}
      onAdd={canWriteRecords ? () => setAdding(true) : undefined}
      sheet={<CaseFormSheet visible={adding} onClose={() => setAdding(false)} />}
    />
  );
}
