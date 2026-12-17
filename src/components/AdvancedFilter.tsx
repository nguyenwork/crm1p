import { useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { parseDay } from '../dates';
import { C } from '../theme';
import { Icon } from './Icon';
import { Chip, Popover, RoundButton, SearchBox, T, font, usePopover } from './ui';

export type Operator =
  | 'startsWith'
  | 'contains'
  | 'equals'
  | 'endsWith'
  | 'like'
  | 'notContains'
  | 'notEquals'
  | 'notLike'
  | 'empty'
  | 'notEmpty'
  | 'before'
  | 'after'
  | 'between';

export type FilterField<T, Id extends string = string> = {
  id: Id;
  label: string;
  kind: 'text' | 'date' | 'select';
  options?: readonly string[];
  getValue: (item: T) => string | null | undefined;
};

export type Criterion<Id extends string = string> = {
  field: Id;
  operator: Operator;
  value: string;
  valueTo: string;
};

const TEXT_OPERATORS: Operator[] = ['startsWith', 'contains', 'equals', 'endsWith', 'like', 'notContains', 'notEquals', 'notLike', 'empty', 'notEmpty'];
const DATE_OPERATORS: Operator[] = ['equals', 'before', 'after', 'between', 'empty', 'notEmpty'];
const SELECT_OPERATORS: Operator[] = ['equals', 'notEquals', 'empty', 'notEmpty'];

const OPERATOR_LABELS: Record<Operator, string> = {
  startsWith: 'Bắt đầu bằng',
  contains: 'Bao gồm',
  equals: 'Bằng chính xác',
  endsWith: 'Kết thúc bằng',
  like: 'Khớp mẫu (%)',
  notContains: 'Không bao gồm',
  notEquals: 'Không bằng',
  notLike: 'Không khớp mẫu (%)',
  empty: 'Để trống',
  notEmpty: 'Không để trống',
  before: 'Trước ngày',
  after: 'Sau ngày',
  between: 'Trong khoảng',
};

const defaultOperator = <T, Id extends string>(field: FilterField<T, Id>): Operator =>
  field.kind === 'date' || field.kind === 'select' ? 'equals' : 'startsWith';

const operatorsFor = <T, Id extends string>(field: FilterField<T, Id>) =>
  field.kind === 'date' ? DATE_OPERATORS : field.kind === 'select' ? SELECT_OPERATORS : TEXT_OPERATORS;

export function matchesCriteria<T, Id extends string>(
  item: T,
  fields: FilterField<T, Id>[],
  criteria: Criterion<Id>[],
) {
  return criteria.every((criterion) => matchesCriterion(item, fields, criterion));
}

function matchesCriterion<T, Id extends string>(
  item: T,
  fields: FilterField<T, Id>[],
  criterion: Criterion<Id>,
) {
  const field = fields.find((f) => f.id === criterion.field);
  if (!field) return true;
  const actual = field.getValue(item)?.trim() ?? '';
  if (criterion.operator === 'empty') return actual === '';
  if (criterion.operator === 'notEmpty') return actual !== '';
  if (field.kind === 'date') return matchesDate(actual, criterion);

  const expected = criterion.value.trim();
  if (!expected) return true;
  if (!actual) return false;
  const value = actual.toLowerCase();
  const search = expected.toLowerCase();
  switch (criterion.operator) {
    case 'startsWith': return value.startsWith(search);
    case 'contains': return value.includes(search);
    case 'equals': return value === search;
    case 'endsWith': return value.endsWith(search);
    case 'like': return matchesLike(value, search);
    case 'notContains': return !value.includes(search);
    case 'notEquals': return value !== search;
    case 'notLike': return !matchesLike(value, search);
    default: return true;
  }
}

function matchesDate<Id extends string>(actual: string, criterion: Criterion<Id>) {
  if (criterion.operator === 'between') {
    if (!criterion.value.trim() && !criterion.valueTo.trim()) return true;
    const date = parseDay(actual);
    if (!date) return false;
    const from = criterion.value.trim() ? parseDay(criterion.value) : null;
    const to = criterion.valueTo.trim() ? parseDay(criterion.valueTo) : null;
    if ((criterion.value.trim() && !from) || (criterion.valueTo.trim() && !to) || (from && to && from > to)) return false;
    return (!from || date >= from) && (!to || date <= to);
  }
  if (!criterion.value.trim()) return true;
  const date = parseDay(actual);
  if (!date) return false;
  const value = parseDay(criterion.value);
  if (!value) return false;
  switch (criterion.operator) {
    case 'before': return date < value;
    case 'after': return date > value;
    default: return date.getTime() === value.getTime();
  }
}

function matchesLike(value: string, pattern: string) {
  const expression = pattern.split('').map((character) => {
    if (character === '%') return '.*';
    if (character === '_') return '.';
    return character.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }).join('');
  return new RegExp(`^${expression}$`, 'i').test(value);
}

export function SearchWithFilter<T, Id extends string>({
  query,
  onQueryChange,
  placeholder,
  fields,
  criteria,
  onCriteriaChange,
}: {
  query: string;
  onQueryChange: (q: string) => void;
  placeholder: string;
  fields: FilterField<T, Id>[];
  criteria: Criterion<Id>[];
  onCriteriaChange: (next: Criterion<Id>[]) => void;
}) {
  const [draftFields, setDraftFields] = useState<Id[]>([]);
  const fieldPopover = usePopover();

  const openFieldPicker = () => {
    setDraftFields(criteria.map((c) => c.field));
    fieldPopover.open();
  };
  const toggleDraftField = (field: Id) => {
    setDraftFields((current) => current.includes(field) ? current.filter((id) => id !== field) : [...current, field]);
  };
  const applyFieldSelection = () => {
    onCriteriaChange(draftFields.map((id) =>
      criteria.find((c) => c.field === id)
      ?? { field: id, operator: defaultOperator(fields.find((f) => f.id === id)!), value: '', valueTo: '' },
    ));
    fieldPopover.close();
  };
  const clearFieldSelection = () => {
    setDraftFields([]);
    onCriteriaChange([]);
    fieldPopover.close();
  };
  const updateCriterion = (updated: Criterion<Id>) =>
    onCriteriaChange(criteria.map((c) => c.field === updated.field ? updated : c));
  const removeCriterion = (field: Id) =>
    onCriteriaChange(criteria.filter((c) => c.field !== field));

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <SearchBox value={query} onChangeText={onQueryChange} placeholder={placeholder} />
        </View>
        <View ref={fieldPopover.ref} collapsable={false}>
          <RoundButton filled={criteria.length > 0} icon="filter" label="Chọn trường lọc" onPress={openFieldPicker} />
        </View>
      </View>

      {criteria.length > 0 && (
        <View style={{ paddingTop: 2, gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <T size={13} w={600} color={C.sub}>{criteria.length} trường lọc</T>
            <Pressable accessibilityRole="button" onPress={() => onCriteriaChange([])}>
              <T size={12.5} w={600} color={C.green}>Xóa tất cả</T>
            </Pressable>
          </View>
          <View style={{ maxHeight: criteria.length > 2 ? 190 : undefined, borderWidth: 1, borderColor: C.line, borderRadius: 14, overflow: 'hidden', backgroundColor: C.white }}>
            <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={criteria.length > 2 ? { maxHeight: 190 } : undefined}
              contentContainerStyle={{ padding: 8, gap: 8 }}>
              {criteria.map((criterion) => {
                const field = fields.find((item) => item.id === criterion.field);
                return field ? (
                  <FilterCriterionRow
                    key={field.id}
                    field={field}
                    criterion={criterion}
                    onChange={updateCriterion}
                    onRemove={removeCriterion}
                  />
                ) : null;
              })}
            </ScrollView>
          </View>
          {criteria.length > 2 && (
            <View accessibilityLabel="Cuộn trong khung để xem thêm điều kiện lọc" style={{ alignItems: 'center', marginTop: -6 }}>
              <Icon name="moreHorizontal" size={18} color={C.muted} />
            </View>
          )}
        </View>
      )}

      <Popover
        top={fieldPopover.top}
        onClose={fieldPopover.close}
        width={320}
        stickyHeader={
          <View style={{ flexDirection: 'row', gap: 8, padding: 8, borderBottomWidth: 1, borderColor: C.lineSoft }}>
            <Pressable accessibilityRole="button" onPress={clearFieldSelection} style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: C.soft }}>
              <T size={13} w={600} color={C.sub}>Xóa tất cả</T>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={applyFieldSelection} style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: C.mint }}>
              <T size={13} w={600} color={C.greenInk}>Áp dụng</T>
            </Pressable>
          </View>
        }
      >
        <View style={{ padding: 8, gap: 4 }}>
          <T size={15} w={700} style={{ paddingHorizontal: 8, paddingVertical: 6 }}>Chọn trường cần lọc</T>
          {fields.map((field) => {
            const checked = draftFields.includes(field.id);
            return (
              <Pressable key={field.id} accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => toggleDraftField(field.id)}
                style={{ minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 8, borderRadius: 10, backgroundColor: checked ? C.mintSoft : 'transparent' }}>
                <View style={{ width: 20, height: 20, borderRadius: 6, borderWidth: 1.5, borderColor: checked ? C.green : C.line, backgroundColor: checked ? C.mint : C.white, alignItems: 'center', justifyContent: 'center' }}>
                  {checked && <Icon name="check" size={14} color={C.greenInk} width={2.4} />}
                </View>
                <T size={13} w={checked ? 600 : 500}>{field.label}</T>
              </Pressable>
            );
          })}
        </View>
      </Popover>
    </>
  );
}

function FilterCriterionRow<T, Id extends string>({ field, criterion, onChange, onRemove }: {
  field: FilterField<T, Id>;
  criterion: Criterion<Id>;
  onChange: (criterion: Criterion<Id>) => void;
  onRemove: (field: Id) => void;
}) {
  const operatorPopover = usePopover();
  const operatorOptions = operatorsFor(field);
  const needsValue = criterion.operator !== 'empty' && criterion.operator !== 'notEmpty';

  return (
    <View style={{ padding: 10, borderWidth: 1, borderColor: C.lineSoft, borderRadius: 12, gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T size={12.5} w={600} color={C.sub}>{field.label}</T>
        <Pressable accessibilityRole="button" accessibilityLabel={`Xóa bộ lọc ${field.label}`} onPress={() => onRemove(field.id)} hitSlop={8}>
          <Icon name="close" size={16} color={C.muted} />
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
        <View ref={operatorPopover.ref} collapsable={false} style={{ flex: needsValue ? 1 : undefined }}>
          <Pressable accessibilityRole="button" onPress={operatorPopover.open}
            style={{ minHeight: 38, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 8, borderWidth: 1, borderColor: C.line, borderRadius: 10, gap: 4 }}>
            <T size={12} color={C.ink} numberOfLines={1} style={{ flex: 1 }}>{OPERATOR_LABELS[criterion.operator]}</T>
            <Icon name="down" size={14} color={C.muted} />
          </Pressable>
        </View>
        {needsValue && field.kind === 'select' && (
          <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
            {(field.options ?? []).map((value) => (
              <Chip key={value} label={value} active={criterion.value === value} onPress={() => onChange({ ...criterion, value })} />
            ))}
          </View>
        )}
        {needsValue && field.kind === 'text' && (
          <TextInput value={criterion.value} onChangeText={(value) => onChange({ ...criterion, value })} placeholder="Giá trị"
            placeholderTextColor={C.muted} autoCapitalize={field.id === 'email' ? 'none' : 'sentences'}
            style={[font(), { flex: 1, minHeight: 38, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 8, color: C.ink, fontSize: 12 }]} />
        )}
        {needsValue && field.kind === 'date' && (
          <View style={{ flex: 1, flexDirection: 'row', gap: 4 }}>
            <DateInput value={criterion.value} onChangeText={(value) => onChange({ ...criterion, value })} />
            {criterion.operator === 'between' && <DateInput value={criterion.valueTo} onChangeText={(value) => onChange({ ...criterion, valueTo: value })} placeholder="Đến ngày" />}
          </View>
        )}
      </View>
      {field.kind === 'date' && needsValue && (criterion.value !== '' && !parseDay(criterion.value) || criterion.valueTo !== '' && !parseDay(criterion.valueTo)) && (
        <T size={12} color={C.red}>Nhập ngày theo định dạng dd/mm/yyyy.</T>
      )}
      <Popover top={operatorPopover.top} onClose={operatorPopover.close} width={240}>
        {operatorOptions.map((operator) => (
          <Pressable key={operator} accessibilityRole="button" onPress={() => {
            onChange({ ...criterion, operator, value: '', valueTo: '' });
            operatorPopover.close();
          }} style={{ minHeight: 40, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8, backgroundColor: criterion.operator === operator ? C.mintSoft : C.white }}>
            <T size={12.5} w={criterion.operator === operator ? 600 : 400} color={criterion.operator === operator ? C.greenInk : C.ink}>{OPERATOR_LABELS[operator]}</T>
          </Pressable>
        ))}
      </Popover>
    </View>
  );
}

function DateInput({ value, onChangeText, placeholder = 'dd/mm/yyyy' }: { value: string; onChangeText: (value: string) => void; placeholder?: string }) {
  return (
    <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={C.muted} keyboardType="numbers-and-punctuation"
      style={[font(), { flex: 1, minHeight: 38, borderWidth: 1, borderColor: C.line, borderRadius: 10, paddingHorizontal: 8, color: C.ink, fontSize: 12 }]} />
  );
}
