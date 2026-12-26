import { Pressable, StyleSheet, View } from 'react-native';
import { PRESETS, rangeText, type PresetKey } from '../dates';
import { C, R } from '../theme';
import { DateFilter, type DateValue } from './DateFilter';
import { Icon, type IconName } from './Icon';
import { SearchableDropdown } from './FieldControls';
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
  const tm = usePopover();
  const button = (pop: typeof tm, icon: IconName, label: string, on: boolean) => (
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
      <View style={{flex:1}}>
        <SearchableDropdown multiple clearable value={selected} onChange={onSelected}
          placeholder="Trạng thái" searchPlaceholder="Tìm trạng thái"
          options={statuses.map(o=>({value:o.key,label:o.key+' ('+o.count+')'}))}/>
      </View>
      {button(tm, 'calendar', dateLabel(date, datePlaceholder), date !== 'all')}
      <Popover top={tm.top} onClose={tm.close}>
        <DateFilter options={dateOptions} value={date} onChange={(v) => { onDate(v); tm.close(); }} />
      </Popover>
    </View>
  );
}

const s = StyleSheet.create({
  button: { height: 40, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line, borderRadius: R.button, flexDirection: 'row', alignItems: 'center', gap: 8 },
  on: { backgroundColor: C.mintSoft, borderColor: C.mint },
});
