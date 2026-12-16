import { Pressable, StyleSheet, View } from 'react-native';
import { PRESETS, rangeText, type PresetKey } from '../dates';
import { C, R } from '../theme';
import { DateFilter, type DateValue } from './DateFilter';
import { Icon, type IconName } from './Icon';
import { Popover, T, usePopover } from './ui';

type Props = {
  statuses: { key: string; dot: string; count: number }[];
  selected: string[];
  onSelected: (s: string[]) => void;
  date: DateValue;
  onDate: (d: DateValue) => void;
  dateOptions: (PresetKey | 'all' | 'overdue')[];
  datePlaceholder: string;
};

const dateLabel = (d: DateValue, placeholder: string) =>
  typeof d !== 'string' ? rangeText(d) : d === 'all' ? placeholder : d === 'overdue' ? 'Quá hạn' : PRESETS[d].label;

export function FilterBar({ statuses, selected, onSelected, date, onDate, dateOptions, datePlaceholder }: Props) {
  const st = usePopover();
  const tm = usePopover();
  const toggle = (k: string) => onSelected(selected.includes(k) ? selected.filter((x) => x !== k) : [...selected, k]);

  const button = (pop: typeof st, icon: IconName, label: string, on: boolean) => (
    <View ref={pop.ref} collapsable={false} style={{ flex: 1 }}>
      <Pressable accessibilityRole="button" onPress={pop.open} style={[s.button, on && s.on]}>
        <Icon name={icon} size={16} color={on ? C.greenInk : C.ink} />
        <T size={13} w={600} color={on ? C.greenInk : C.ink} numberOfLines={1} style={{ flex: 1 }}>{label}</T>
        <Icon name="down" size={14} color={on ? C.greenInk : C.ink} />
      </Pressable>
    </View>
  );

  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      {button(st, 'filter', selected.length === 0 ? 'Trạng thái' : selected.length === 1 ? selected[0] : `Trạng thái · ${selected.length}`, selected.length > 0)}
      {button(tm, 'calendar', dateLabel(date, datePlaceholder), date !== 'all')}
      <Popover top={st.top} onClose={st.close}>
        {statuses.map((o) => {
          const checked = selected.includes(o.key);
          return (
            <Pressable key={o.key} accessibilityRole="checkbox" accessibilityState={{ checked }} onPress={() => toggle(o.key)} style={s.option}>
              <View style={[s.box, checked && { backgroundColor: C.mint, borderColor: C.mint }]}>
                {checked && <Icon name="check" size={14} color={C.greenInk} width={2.4} />}
              </View>
              <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: o.dot }} />
              <T w={500} style={{ flex: 1 }}>{o.key}</T>
              <T size={12.5} color={C.muted}>{o.count}</T>
            </Pressable>
          );
        })}
        <View style={s.footer}>
          <Pressable onPress={() => onSelected([])} style={s.footerButton}><T size={13} w={600} color={C.muted}>Xóa lọc</T></Pressable>
          <Pressable onPress={st.close} style={[s.footerButton, { backgroundColor: C.mint }]}><T size={13} w={600} color={C.greenInk}>Xong</T></Pressable>
        </View>
      </Popover>
      <Popover top={tm.top} onClose={tm.close}>
        <DateFilter options={dateOptions} value={date} onChange={(v) => { onDate(v); tm.close(); }} />
      </Popover>
    </View>
  );
}

const s = StyleSheet.create({
  button: { height: 40, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line, borderRadius: R.button, flexDirection: 'row', alignItems: 'center', gap: 8 },
  on: { backgroundColor: C.mintSoft, borderColor: C.mint },
  option: { height: 44, paddingHorizontal: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  box: { width: 20, height: 20, borderRadius: R.control, borderWidth: 1.5, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6, borderTopWidth: 1, borderColor: C.lineSoft },
  footerButton: { height: 36, paddingHorizontal: 16, borderRadius: R.button, justifyContent: 'center' },
});
