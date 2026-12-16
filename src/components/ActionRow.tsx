import { View } from 'react-native';
import { Button } from './ui';

// Nút hành động chung cho màn chi tiết. Hiện chỉ có "Sửa" (form sửa/xóa nằm trong màn danh sách).
export function ActionRow({ onEdit }: { onEdit: () => void }) {
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <Button variant="primary" label="Sửa / xóa" onPress={onEdit} />
    </View>
  );
}
