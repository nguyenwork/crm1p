import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { parseDay, PRESETS, type PresetKey, type Range } from '../dates';
import { C, R } from '../theme';
import { Chip, font, T } from './ui';

export type DateValue = PresetKey | 'all' | 'overdue' | Range;

/** Nội dung bộ lọc ngày: chọn nhanh hoặc nhập khoảng ngày dd/mm/yyyy. */
export function DateFilter({ options, value, onChange }: { options: (PresetKey | 'all' | 'overdue')[]; value: DateValue; onChange: (v: DateValue) => void }) {
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [error, setError] = useState('');

  const apply = () => {
    const a = parseDay(from);
    const b = to.trim() ? parseDay(to) : a;
    if (!a || !b) return setError('Nhập ngày theo dạng dd/mm/yyyy.');
    setError('');
    onChange(a <= b ? { from: a, to: b } : { from: b, to: a });
  };

  const input = (label: string, v: string, set: (s: string) => void) => (
    <View style={{ flex: 1, gap: 4 }}>
      <T size={11.5} color={C.muted}>{label}</T>
      <TextInput value={v} onChangeText={set} placeholder="dd/mm/yyyy" placeholderTextColor={C.muted} keyboardType="numbers-and-punctuation"
        style={[font(), { height: 40, paddingHorizontal: 10, borderWidth: 1, borderColor: C.line, borderRadius: R.control, fontSize: 13, color: C.ink }]} />
    </View>
  );

  return (
    <View style={{ padding: 6 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {options.map((k) => (
          <Chip key={k} label={k === 'all' ? 'Tất cả' : k === 'overdue' ? 'Quá hạn' : PRESETS[k].label} active={value === k} onPress={() => onChange(k)} />
        ))}
      </View>
      <T size={12} w={600} color={C.muted} style={{ marginTop: 14, marginBottom: 8 }}>Chọn ngày hoặc khoảng ngày</T>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {input('Từ ngày', from, setFrom)}
        {input('Đến ngày', to, setTo)}
      </View>
      <T size={11.5} color={error ? C.red : C.muted} style={{ marginTop: 6 }}>{error || 'Để trống “Đến ngày” nếu chỉ lọc một ngày.'}</T>
      <Pressable accessibilityRole="button" onPress={apply} style={{ marginTop: 12, height: 44, borderRadius: R.button, backgroundColor: C.mint, alignItems: 'center', justifyContent: 'center' }}>
        <T size={14} w={600} color={C.greenInk}>Áp dụng</T>
      </Pressable>
    </View>
  );
}
