import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { UserFormSheet } from '../../components/forms';
import { ActionRow, Avatar, Badge, BottomBar, Button, DetailHeader, Empty, InfoTable, initials, Screen, T } from '../../components/ui';
import { useStore } from '../../data/store';
import { avatarTones, tones } from '../../theme';
import { GUTTER } from '../../layout';

export default function UserDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { users, departments, deleteUser } = useStore();
  const [editing, setEditing] = useState(false);
  const user = users.find((u) => u.id === id);
  if (!user) return <Screen><DetailHeader title="Người dùng" fallback="/users" /><Empty text="Không tìm thấy người dùng." /></Screen>;

  const names = user.departmentIds.map((d) => departments.find((x) => x.id === d)?.name).filter(Boolean).join(', ');
  const tone = avatarTones[users.indexOf(user) % avatarTones.length];

  return (
    <Screen>
      <DetailHeader title="Người dùng" fallback="/users" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 24, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar text={initials(user.name)} tone={tone} size={60} />
          <View style={{ flex: 1, gap: 6, alignItems: 'flex-start' }}>
            <T size={20} w={700}>{user.name}</T>
            <Badge label={user.active ? 'Hoạt động' : 'Ngừng hoạt động'} tone={user.active ? tones.green : tones.gray} />
          </View>
        </View>
        <ActionRow
          phone={user.phone} email={user.email}
          onCall={() => Linking.openURL(`tel:${user.phone.replace(/\s/g, '')}`)}
          onEmail={() => Linking.openURL(`mailto:${user.email}`)}
          menu={{
            confirmTitle: `Xóa ${user.name}?`,
            confirmMessage: 'Người dùng sẽ bị xóa khỏi danh sách. Không thể hoàn tác. Nếu nhân sự nghỉ việc, hãy tắt "Hoạt động" thay vì xóa.',
            onDelete: () => { deleteUser(user.id); router.dismissTo('/users'); },
          }}
        />
        <InfoTable rows={[
          { label: 'Chức vụ', value: user.position || '—' },
          { label: 'Tên đăng nhập', value: user.username },
          { label: 'Mật khẩu', value: '••••••••' },
          { label: 'Email', value: user.email },
          { label: 'Điện thoại', value: user.phone || '—' },
          { label: 'Bộ phận', value: names || 'Chưa phân công' },
          { label: 'Quyền truy cập', value: user.access },
          { label: 'Hoạt động', value: user.active ? 'Đang hoạt động' : 'Ngừng hoạt động' },
        ]} />
      </ScrollView>
      <BottomBar>
        <View style={{ flexDirection: 'row' }}>
          <Button variant="primary" label="Sửa" onPress={() => setEditing(true)} />
        </View>
      </BottomBar>
      <UserFormSheet visible={editing} user={user} onClose={() => setEditing(false)} />
    </Screen>
  );
}
