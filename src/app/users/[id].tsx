import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Avatar, Badge, BottomBar, Button, Card, DetailHeader, Empty, InfoTable, OverflowDeleteMenu, initials, Screen, T } from '../../components/ui';
import { useStore } from '../../data/store';
import { avatarTones, C, caseStatus } from '../../theme';
import { GUTTER } from '../../layout';

export default function UserDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { users, departments, cases, deleteUser } = useStore();
  const user = users.find((u) => u.id === id);
  if (!user) return <Screen><DetailHeader title="Người dùng" fallback="/users" /><Empty text="Không tìm thấy người dùng." /></Screen>;

  const department = departments.find((d) => d.id === user.departmentId);
  const related = cases.filter((c) => c.departmentId === user.departmentId);
  const tone = avatarTones[users.indexOf(user) % avatarTones.length];

  return (
    <Screen>
      <DetailHeader title="Người dùng" fallback="/users" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 24, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <Avatar text={initials(user.name)} tone={tone} size={60} />
          <View style={{ flex: 1, gap: 4 }}>
            <T size={20} w={700}>{user.name}</T>
            <T size={13} color={C.muted}>{department?.name ?? 'Chưa có bộ phận'}</T>
          </View>
          <OverflowDeleteMenu
            confirmTitle={`Xóa ${user.name}?`}
            confirmMessage="Người dùng sẽ bị xóa khỏi danh sách. Không thể hoàn tác."
            onDelete={() => { deleteUser(user.id); router.dismissTo('/users'); }}
          />
        </View>
        <InfoTable rows={[
          { label: 'Email', value: user.email },
          { label: 'Điện thoại', value: user.phone || '—' },
          { label: 'Bộ phận', value: department?.name ?? 'Chưa phân công', onPress: department && (() => router.push(`/departments/${department.id}`)) },
        ]} />
        <T size={13} w={600} color={C.sub}>Case của bộ phận · {related.length}</T>
        <View style={{ gap: 10 }}>
          {related.length === 0 && <Empty text="Chưa có case." />}
          {related.slice(0, 5).map((c) => (
            <Card key={c.num} onPress={() => router.push(`/cases/${c.num}`)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T w={600} numberOfLines={1} style={{ flex: 1 }}>{c.title}</T>
                <Badge label={c.status} tone={caseStatus[c.status].tone} />
              </View>
              <T size={12} color={C.muted} style={{ marginTop: 6 }}>Case {c.num} · {c.customer}</T>
            </Card>
          ))}
        </View>
      </ScrollView>
      <BottomBar>
        <View style={{ flexDirection: 'row' }}>
          <Button variant="primary" label="Sửa" onPress={() => router.push(`/users?edit=${user.id}`)} />
        </View>
      </BottomBar>
    </Screen>
  );
}
