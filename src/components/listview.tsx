// Khung danh sách dùng chung cho mọi app (xem docs/APP_TYPES.md, mục Khung danh sách).
// Thứ tự cố định: header → tìm kiếm + bộ lọc nâng cao → chip lọc nhanh → số kết quả + lọc ngày + sắp xếp → dòng → nút +.
import { useState, type ReactNode } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { getApp, type AppId } from '../apps/registry';
import type { AppDef } from '../apps/types';
import { inRange, PRESETS, rangeText, type PresetKey } from '../dates';
import { GUTTER } from '../layout';
import { C, R } from '../theme';
import { matchesCriteria, SearchWithFilter, type Criterion, type FilterField } from './AdvancedFilter';
import { DateFilter, type DateValue } from './DateFilter';
import { Icon, type IconName } from './Icon';
import { SearchableDropdown } from './FieldControls';
import { Chip, Empty, Fab, ListHeader, Popover, Screen, SkeletonList, T, usePopover } from './ui';

export type QuickOption = { key: string; dot?: string };
export type SortOption<I> = { key: string; label: string; compare: (a: I, b: I) => number };
type DateOptionKey = PresetKey | 'all' | 'overdue';

/** So ngày của bản ghi với giá trị bộ lọc ngày. `overdue` chỉ dùng cho lọc "Quá hạn". */
export function dateMatch(value: DateValue, day: Date | null, overdue = false) {
  if (value === 'all') return true;
  if (value === 'overdue') return overdue;
  const range = typeof value !== 'string' ? value : PRESETS[value as PresetKey];
  return !range || (!!day && inRange(day, range));
}

const dateLabel = (d: DateValue, placeholder: string) =>
  typeof d !== 'string' ? rangeText(d) : d === 'all' ? placeholder : d === 'overdue' ? 'Quá hạn' : PRESETS[d].label;

type Props<I> = {
  /** App có sẵn (theo id) hoặc app tùy chỉnh đã chuyển thành AppDef. */
  app: AppId | AppDef;
  /** Ghi đè tiêu đề (ví dụ "Case đang xử lý"). Mặc định là nhãn của app. */
  title?: string;
  items: I[];
  /** Tập bản ghi dùng để đếm tổng ở header; mặc định là items. */
  total?: number;
  loading: boolean;
  keyOf: (item: I) => string;
  /** Chuỗi để ô tìm kiếm khớp. */
  searchText: (item: I) => string;
  fields: FilterField<I, string>[];
  /** Chip lọc nhanh một lựa chọn, có số đếm (giống Primary filter của EspoCRM). */
  quick?: { options: QuickOption[]; keyOf: (item: I) => string };
  /** Lọc ngày (chỉ Phiếu việc dùng). */
  date?: { options: DateOptionKey[]; placeholder: string; matches: (item: I, value: DateValue) => boolean };
  sorts?: SortOption<I>[];
  renderRow: (item: I, index: number) => ReactNode;
  onAdd?: () => void;
  /** Form tạo mới, hiển thị cùng khung. */
  sheet?: ReactNode;
};

export function ListView<I>({ app, title, items, total, loading, keyOf, searchText, fields, quick, date, sorts, renderRow, onAdd, sheet }: Props<I>) {
  const def = typeof app === 'string' ? getApp(app) : app;
  const [query, setQuery] = useState('');
  const [criteria, setCriteria] = useState<Criterion<string>[]>([]);
  const [quickKey, setQuickKey] = useState<string | null>(null);
  const [dateValue, setDateValue] = useState<DateValue>('all');
  const [sortKey, setSortKey] = useState<string | undefined>(sorts?.[0]?.key);
  const dp = usePopover();


  const q = query.trim().toLowerCase();
  const matched = items.filter((i) =>
    searchText(i).toLowerCase().includes(q)
    && matchesCriteria(i, fields, criteria)
    && (!date || date.matches(i, dateValue)),
  );
  const sort = sorts?.find((o) => o.key === sortKey);
  const filtered = quick && quickKey ? matched.filter((i) => quick.keyOf(i) === quickKey) : matched;
  const list = sort ? [...filtered].sort(sort.compare) : filtered;

  return (
    <Screen>
      <ListHeader title={title ?? def.label} subtitle={`${total ?? items.length} ${def.list.unit}`} addLabel={def.list.addLabel} />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 12 }}>
        <SearchWithFilter query={query} onQueryChange={setQuery} placeholder={def.list.searchPlaceholder} fields={fields} criteria={criteria} onCriteriaChange={setCriteria} />
        {quick && (quick.options.length > 4 ? (
          <SearchableDropdown value={quickKey ?? ''} onChange={v=>setQuickKey(v||null)}
            placeholder="Tất cả" searchPlaceholder="Tìm giá trị lọc"
            options={[{value:'',label:'Tất cả ('+matched.length+')'}, ...quick.options.map(o=>({
              value:o.key,label:o.key+' ('+matched.filter(i=>quick.keyOf(i)===o.key).length+')'
            }))]}/>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }} accessibilityLabel={def.list.quickLabel}>
            <Chip label="Tất cả" count={matched.length} active={quickKey === null} onPress={() => setQuickKey(null)} />
            {quick.options.map((o) => (
              <Chip key={o.key} label={o.key} count={matched.filter((i) => quick.keyOf(i) === o.key).length} active={quickKey === o.key} onPress={() => setQuickKey(quickKey === o.key ? null : o.key)} />
            ))}
          </ScrollView>
        ))}
        <View style={s.resultRow}>
          <T size={12.5} color={C.muted} style={{ flex: 1 }}>{list.length} kết quả</T>
          {date && (
            <View ref={dp.ref} collapsable={false}>
              <Pressable accessibilityRole="button" onPress={dp.open} style={[s.pill, dateValue !== 'all' && s.on]}>
                <Icon name={'calendar' as IconName} size={14} color={dateValue !== 'all' ? C.greenInk : C.ink} />
                <T size={12.5} w={600} color={dateValue !== 'all' ? C.greenInk : C.ink} numberOfLines={1}>{dateLabel(dateValue, date.placeholder)}</T>
              </Pressable>
            </View>
          )}
          {sorts && sort && (
            <SearchableDropdown value={sort.key} onChange={setSortKey} placeholder="Sắp xếp" searchPlaceholder="Tìm cách sắp xếp"
              options={sorts.map(o=>({value:o.key,label:o.label}))}
              trigger={open=><Pressable accessibilityRole="button" accessibilityLabel="Sắp xếp" onPress={open} style={s.pill}>
                <T size={12.5} w={600} color={C.ink} numberOfLines={1}>{sort.label}</T>
                <Icon name="down" size={14} color={C.ink} />
              </Pressable>}/>

          )}
        </View>
      </View>
      <FlatList
        data={loading ? [] : list}
        keyExtractor={keyOf}
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 4, paddingBottom: 130, gap: 10 }}
        ListEmptyComponent={loading ? <SkeletonList /> : <Empty text={def.list.emptyText} />}
        renderItem={({ item, index }) => <>{renderRow(item, index)}</>}
      />
      {def.create && onAdd && <Fab label={def.list.addLabel} onPress={onAdd} />}
      {sheet}
      {date && (
        <Popover top={dp.top} onClose={dp.close}>
          <DateFilter options={date.options} value={dateValue} onChange={(v) => { setDateValue(v); dp.close(); }} />
        </Popover>
      )}
    </Screen>
  );
}

const s = StyleSheet.create({
  resultRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pill: { height: 32, paddingHorizontal: 10, borderWidth: 1, borderColor: C.line, borderRadius: R.button, flexDirection: 'row', alignItems: 'center', gap: 6 },
  on: { backgroundColor: C.mintSoft, borderColor: C.mint },
  option: { height: 44, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
});
