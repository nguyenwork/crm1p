import { useState, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, TextInput, View } from 'react-native';
import { parseDay } from '../dates';
import { C, R } from '../theme';
import { Icon } from './Icon';
import { SearchBox, T, font } from './ui';

export type SelectOption = { value: string; label: string; searchText?: string };

type DropdownProps = ({ value: string; onChange: (value: string) => void; multiple?: false } |
  { value: string[]; onChange: (value: string[]) => void; multiple: true }) & {
  options: SelectOption[];
  placeholder: string;
  searchPlaceholder: string;
  emptyText?: string;
  clearable?: boolean;
  disabled?: boolean;
  trigger?: (open:()=>void) => ReactNode;
  onApply?: () => void;
};

const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd').trim();

export function SearchableDropdown(props: DropdownProps) {
  const { value, options, placeholder, searchPlaceholder, emptyText } = props;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const selected = new Set(Array.isArray(value) ? value : [value]);
  const labels = options.filter(o => selected.has(o.value)).map(o => o.label);
  const summary = labels.length > 1 ? labels[0] + ' (+' + (labels.length - 1) + ')' : labels[0];
  const needle = normalize(query);
  const matching = !open ? [] : needle ? options.filter(o => normalize(o.label + ' ' + (o.searchText ?? '')).includes(needle)) : options;
  const show = () => { setQuery(''); setOpen(true); };
  const choose = (id: string) => {
    if (props.multiple) {
      props.onChange(selected.has(id) ? props.value.filter(v => v !== id) : [...props.value, id]);
    } else {
      props.onChange(props.clearable && selected.has(id) ? '' : id);
      setOpen(false);
    }
  };

  return (
    <>
      {props.trigger ? props.trigger(show) : <Pressable disabled={props.disabled} accessibilityRole="button" onPress={show}
        style={{ minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line, borderRadius: R.control }}>
        <T size={13} color={summary ? C.ink : C.muted} numberOfLines={1} style={{ flex: 1 }}>{summary ?? placeholder}</T>
        {!props.disabled && <Icon name="down" size={16} color={C.muted} />}
      </Pressable>}
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <View style={{ width: '100%', maxWidth: 420, maxHeight: '80%', alignSelf: 'center', gap: 12, padding: 16, borderRadius: R.card, backgroundColor: C.white }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <T size={16} w={700} style={{ flex: 1 }}>{props.multiple ? 'Đã chọn ' + selected.size : 'Chọn giá trị'}</T>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng danh sách" onPress={() => setOpen(false)} hitSlop={8}>
                <Icon name="close" size={18} color={C.muted} />
              </Pressable>
            </View>
            <SearchBox value={query} onChangeText={setQuery} placeholder={searchPlaceholder} />
            <ScrollView nestedScrollEnabled keyboardShouldPersistTaps="handled" style={{maxHeight: 44 * 5, flexShrink: 1}}>
              {matching.length === 0
                ? <T size={13} color={C.muted} style={{ textAlign: 'center', paddingVertical: 28 }}>{emptyText ?? 'Không tìm thấy kết quả phù hợp'}</T>
                : matching.map((option) => (
                  <Pressable key={option.value} accessibilityRole={props.multiple ? "checkbox" : "button"} accessibilityState={{checked: selected.has(option.value)}} onPress={() => choose(option.value)}
                    style={{ height: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 10, borderRadius: R.control, backgroundColor: selected.has(option.value) ? C.mintSoft : C.white }}>
                    <T numberOfLines={1} size={13} w={selected.has(option.value) ? 600 : 400} style={{ flex: 1 }}>{option.label}</T>
                    {selected.has(option.value) && <Icon name="check" size={16} color={C.green} />}
                  </Pressable>
                ))}
            </ScrollView>
            {!props.multiple && props.clearable && !!value && <Pressable accessibilityRole="button" onPress={()=>choose(props.value)} style={{padding:10,alignItems:'center'}}>
              <T w={600} color={C.greenInk}>Bỏ chọn</T>
            </Pressable>}
            {props.multiple && props.clearable && !!selected.size && <Pressable accessibilityRole="button" onPress={()=>props.onChange([])} style={{padding:8,alignItems:'center'}}>
              <T color={C.greenInk}>Bỏ chọn tất cả</T>
            </Pressable>}
            {props.multiple && <Pressable accessibilityRole="button" onPress={() => {props.onApply?.();setOpen(false);}} style={{padding: 10,alignItems:'center'}}>
              <T w={700} color={C.greenInk}>{props.onApply?'Áp dụng':'Xong'}</T>
            </Pressable>}
          </View>
        </View>
      </Modal>
    </>
  );
}

export function CalendarDateField({ value, placeholder = 'dd/mm/yyyy', onChangeText }: {
  value: string;
  placeholder?: string;
  onChangeText: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [month, setMonth] = useState(() => parseDay(value) ?? new Date());
  const selected = parseDay(value);
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const leadingDays = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (number | null)[] = [
    ...Array.from({ length: leadingDays }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];
  while (cells.length < 42) cells.push(null);
  const pad = (number: number) => String(number).padStart(2, '0');
  const selectDay = (day: number) => {
    onChangeText(`${pad(day)}/${pad(monthIndex + 1)}/${year}`);
    setOpen(false);
  };
  const changeMonth = (amount: number) => setMonth(new Date(year, monthIndex + amount, 1));

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={C.muted}
          keyboardType="numbers-and-punctuation" style={[font(), { flex: 1, minHeight: 44, borderWidth: 1, borderColor: C.line, borderRadius: R.control, paddingHorizontal: 12, color: C.ink, fontSize: 13 }]} />
        <Pressable accessibilityRole="button" accessibilityLabel="Chọn ngày trên lịch" onPress={() => { setMonth(parseDay(value) ?? new Date()); setOpen(true); }}
          style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: C.line, borderRadius: R.button }}>
          <Icon name="calendar" size={18} color={C.green} />
        </Pressable>
      </View>
      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.35)' }}>
          <View style={{ width: '100%', maxWidth: 360, alignSelf: 'center', gap: 14, padding: 16, borderRadius: R.card, backgroundColor: C.white }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Pressable accessibilityRole="button" accessibilityLabel="Tháng trước" onPress={() => changeMonth(-1)} hitSlop={8}>
                <Icon name="back" size={18} color={C.ink} />
              </Pressable>
              <T size={15} w={700}>{month.toLocaleDateString('vi-VN', { month: 'long', year: 'numeric' })}</T>
              <Pressable accessibilityRole="button" accessibilityLabel="Tháng sau" onPress={() => changeMonth(1)} hitSlop={8}>
                <Icon name="arrow" size={18} color={C.ink} />
              </Pressable>
            </View>
            <View style={{ flexDirection: 'row' }}>
              {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((day) => (
                <T key={day} size={12} w={600} color={C.muted} style={{ width: '14.285%', textAlign: 'center' }}>{day}</T>
              ))}
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
              {cells.map((day, index) => {
                const isSelected = Boolean(day && selected && selected.getFullYear() === year && selected.getMonth() === monthIndex && selected.getDate() === day);
                return (
                  <Pressable key={`${year}-${monthIndex}-${index}`} disabled={!day} accessibilityRole={day ? 'button' : undefined}
                    accessibilityLabel={day ? `${day}/${monthIndex + 1}/${year}` : undefined}
                    onPress={() => day && selectDay(day)}
                    style={{ width: '14.285%', height: 38, alignItems: 'center', justifyContent: 'center' }}>
                    {day !== null && <View style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: R.pill, backgroundColor: isSelected ? C.mint : 'transparent' }}>
                      <T size={12.5} w={isSelected ? 700 : 400} color={isSelected ? C.greenInk : C.ink}>{day}</T>
                    </View>}
                  </Pressable>
                );
              })}
            </View>
            <Pressable accessibilityRole="button" onPress={() => {
              const today = new Date();
              onChangeText(`${pad(today.getDate())}/${pad(today.getMonth() + 1)}/${today.getFullYear()}`);
              setOpen(false);
            }}
              style={{ height: 40, alignItems: 'center', justifyContent: 'center', borderRadius: R.button, backgroundColor: C.soft }}>
              <T size={13} w={600} color={C.green}>Hôm nay</T>
            </Pressable>
          </View>
        </View>
      </Modal>
    </>
  );
}
