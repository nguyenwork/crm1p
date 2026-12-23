import { router, useLocalSearchParams } from 'expo-router';
import { LayoutTable } from '../../components/layouttable';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { getApp } from '../../apps/registry';
import { UserFormSheet } from '../../components/forms';
import { ProfileDetail } from '../../components/layouts';
import { Avatar, Badge, Button, DetailHeader, Empty, initials, Screen, T } from '../../components/ui';
import { useStore } from '../../data/store';
import { avatarTones, C, tones } from '../../theme';

export default function UserDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { users, departments, deleteUser, auditOf, startCall, composeEmail } = useStore();
  const [editing, setEditing] = useState(false);
  const app = getApp('users');
  const user = users.find((u) => u.id === id);
  if (!user) return <Screen><DetailHeader title={app.label} fallback={app.route} /><Empty text="Không tìm thấy người dùng." /></Screen>;

  const names = user.departmentIds.map((d) => departments.find((x) => x.id === d)?.name).filter(Boolean).join(', ');
  const tone = avatarTones[users.indexOf(user) % avatarTones.length];

  return (
    <ProfileDetail
      app={app}
      audit={auditOf('user', user.id)}
      identity={
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Avatar text={initials(user.name)} tone={tone} size={56} />
          <View style={{ flex: 1, gap: 5 }}>
            <T size={18} w={700}>{user.name}</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 7, rowGap: 4 }}>
              <Badge label={user.active ? 'Hoạt động' : 'Ngừng hoạt động'} tone={user.active ? tones.green : tones.gray} />
              <T size={12} w={600} color={C.sub} style={{ flexShrink: 0 }}>{user.username}</T>
            </View>
          </View>
        </View>
      }
      contact={{
        phone: user.phone, email: user.email,
        onCall: () => startCall(user.phone, user.name),
        onEmail: () => composeEmail({ to: user.email, vars: { 'customer.name': user.name, 'customer.email': user.email, 'customer.phone': user.phone } }),
      }}
      menu={{
        confirmTitle: `Xóa ${user.name}?`,
        confirmMessage: 'Người dùng sẽ bị xóa khỏi danh sách. Không thể hoàn tác. Nếu nhân sự nghỉ việc, hãy tắt "Hoạt động" thay vì xóa.',
        onDelete: () => { deleteUser(user.id); router.dismissTo(app.route); },
      }}
      bottom={<View style={{ flexDirection: 'row' }}><Button variant="primary" label="Sửa" onPress={() => setEditing(true)} /></View>}
      overlays={<UserFormSheet visible={editing} user={user} onClose={() => setEditing(false)} />}
    >
      <LayoutTable app="users" recordId={user.id} rows={[
        { key: 'position', label: 'Chức vụ', value: user.position || '—' },
        { key: 'username', label: 'Tên đăng nhập', value: user.username },
        { key: 'password', label: 'Mật khẩu', value: '••••••••' },
        { key: 'email', label: 'Email', value: user.email },
        { key: 'phone', label: 'Điện thoại', value: user.phone || '—' },
        { key: 'department', label: 'Bộ phận', value: names || 'Chưa phân công' },
        { key: 'access', label: 'Quyền truy cập', value: user.access },
        { key: 'active', label: 'Hoạt động', value: user.active ? 'Đang hoạt động' : 'Ngừng hoạt động' },
      ]} />
    </ProfileDetail>
  );
}
