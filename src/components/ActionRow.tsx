import { Pressable, View } from 'react-native';
import { T } from './ui';
import { C } from '../theme';

// Nút hành động chung cho màn chi tiết. Hiện chỉ có "Sửa" (form sửa/xóa nằm trong màn danh sách).
export function ActionRow({ onEdit }: { onEdit: () => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Pressable accessibilityRole="button" onPress={onEdit}
        style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: 12, backgroundColor: C.mint }}>
        <T size={14} w={600} color={C.greenInk}>Sửa / xóa</T>
      </Pressable>
    </View>
  );
}
