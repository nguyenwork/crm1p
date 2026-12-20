// Dòng trường dùng ở các màn Trường và Layout trong Cài đặt → Quản lý app.
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import type { CustomField } from '../apps/custom';
import { C, R } from '../theme';
import { Icon } from './Icon';
import { T } from './ui';

export function IconButton({ name, label, onPress, disabled, danger }: { name: 'edit' | 'close' | 'down' | 'up'; label: string; onPress: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} hitSlop={4} onPress={onPress}
      style={{ width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: danger ? C.redSoft : C.soft, opacity: disabled ? 0.3 : 1 }}>
      <Icon name={name} size={15} color={danger ? C.red : C.sub} />
    </Pressable>
  );
}

export function FieldRow({ field, subtitle, actions, dim }: { field: CustomField; subtitle: string; actions?: ReactNode; dim?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 8, paddingVertical: 8, minHeight: 56, borderWidth: 1, borderColor: C.line, borderRadius: R.control, backgroundColor: C.white, opacity: dim ? 0.55 : 1 }}>
      <View style={{ flex: 1, gap: 3 }}>
        <T size={13.5} w={600} numberOfLines={1}>{field.label}</T>
        <T size={12} color={C.muted} numberOfLines={1}>{subtitle}</T>
      </View>
      {actions}
      {field.system && !actions && <Icon name="lock" size={15} color={C.muted} />}
    </View>
  );
}
