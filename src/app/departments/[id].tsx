import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Avatar, Badge, BottomBar, Button, Card, DetailHeader, Empty, InfoTable, OverflowDeleteMenu, initials, Screen, T } from '../../components/ui';
import { useStore } from '../../data/store';
import { avatarTones, C, caseStatus } from '../../theme';
import { GUTTER } from '../../layout';

export default function DepartmentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { departments, users, cases, deleteDepartment } = useStore();
  const department = departments.find((d) => d.id === id);
  if (!department) return <Screen><DetailHeader title="Bộ phận" fallback="/departments" /><Empty text="Không tìm thấy bộ phận." /></Screen>;

  const members = users.filter((u) => u.departmentId === department.id);
  const related = cases.filter((c) => c.departmentId === department.id);

  return (
    <Screen>
      <DetailHeader title="Bộ phận" fallback="/departments" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 24, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
          <T size={20} w={700} style={{ flex: 1 }}>{department.name}</T>
          <OverflowDeleteMenu
            confirmTitle={`Xóa bộ phận ${department.name}?`}
            confirmMessage={members.length + related.length > 0 ? 'Bộ phận đang có người dùng hoặc case. Bạn sẽ chọn bộ phận thay thế ở bước tiếp theo.' : 'Không thể hoàn tác.'}
            onDelete={() => {
              if (members.length + related.length > 0) router.push(`/departments?edit=${department.id}`);
              else { deleteDepartment(department.id); router.dismissTo('/departments'); }
            }}
          />
        </View>
        <InfoTable rows={[
          { label: 'Mô tả', value: department.description || 'Chưa có mô tả.' },
          { label: 'Người dùng', value: String(members.length) },
          { label: 'Case', value: String(related.length) },
        ]} />
        <T size={13} w={600} color={C.sub}>Thành viên · {members.length}</T>
        <View style={{ gap: 10 }}>
          {members.length === 0 && <Empty text="Chưa có thành viên." />}
          {members.map((u, i) => (
            <Card key={u.id} onPress={() => router.push(`/users/${u.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar text={initials(u.name)} tone={avatarTones[i % avatarTones.length]} size={40} />
              <View style={{ flex: 1 }}>
                <T w={600} numberOfLines={1}>{u.name}</T>
                <T size={12} color={C.muted} numberOfLines={1}>{u.email}</T>
              </View>
            </Card>
          ))}
        </View>
        <T size={13} w={600} color={C.sub}>Case · {related.length}</T>
        <View style={{ gap: 10 }}>
          {related.length === 0 && <Empty text="Chưa có case." />}
          {related.slice(0, 5).map((c) => (
            <Card key={c.num} onPress={() => router.push(`/cases/${c.num}`)}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T w={600} numberOfLines={1} style={{ flex: 1 }}>{c.title}</T>
                <Badge label={c.status} tone={caseStatus[c.status].tone} />
              </View>
              <T size={12} color={C.muted} style={{ marginTop: 6 }}>Case {c.num}</T>
            </Card>
          ))}
        </View>
      </ScrollView>
      <BottomBar>
        <View style={{ flexDirection: 'row' }}>
          <Button variant="primary" label="Sửa" onPress={() => router.push(`/departments?edit=${department.id}`)} />
        </View>
      </BottomBar>
    </Screen>
  );
}
