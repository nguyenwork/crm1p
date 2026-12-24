import { router, useLocalSearchParams } from 'expo-router';
import { LayoutTable } from '../../components/layouttable';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { getApp } from '../../apps/registry';
import { CatalogDetail } from '../../components/layouts';
import { AddMemberSheet, DepartmentFormSheet, DepartmentReplaceSheet } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { Avatar, BottomBar, Button, Card, DetailHeader, Empty, OverflowDeleteMenu, initials, Screen, T } from '../../components/ui';
import { useStore } from '../../data/store';
import { avatarTones, C } from '../../theme';
import { GUTTER } from '../../layout';

export default function DepartmentDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { departments, users, cases, deleteDepartment, removeDepartmentMember, auditOf } = useStore();
  const app = getApp('departments');
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [replacing, setReplacing] = useState(false);
  const department = departments.find((d) => d.id === id);
  if (!department) return <Screen><DetailHeader title={app.label} fallback={app.route} /><Empty text="Không tìm thấy bộ phận." /></Screen>;

  const members = users.filter((u) => u.departmentIds.includes(department.id));
  const caseCount = cases.filter((c) => c.departmentId === department.id).length;
  const inUse = members.length + caseCount > 0;

  return (
    <CatalogDetail
      app={app}
      audit={auditOf('department', department.id)}
      title={department.name}
      menu={{
        confirmTitle: `Xóa bộ phận ${department.name}?`,
        confirmMessage: inUse ? 'Bộ phận đang có người dùng hoặc case. Bạn sẽ chọn bộ phận nhận dữ liệu ở bước tiếp theo.' : 'Không thể hoàn tác.',
        onDelete: () => {
          if (inUse) setReplacing(true);
          else { deleteDepartment(department.id); router.dismissTo(app.route); }
        },
      }}
      bottom={<View style={{ flexDirection: 'row' }}><Button variant="primary" label="Sửa" onPress={() => setEditing(true)} /></View>}
      overlays={
        <>
          <DepartmentFormSheet visible={editing} department={department} onClose={() => setEditing(false)} />
          <AddMemberSheet visible={adding} department={department} onClose={() => setAdding(false)} />
          <DepartmentReplaceSheet visible={replacing} department={department} onClose={() => setReplacing(false)}
            onConfirm={(target) => { if (deleteDepartment(department.id, target)) { setReplacing(false); router.dismissTo(app.route); } }} />
        </>
      }
    >
      <LayoutTable app="departments" recordId={department.id} rows={[
        { key: 'description', label: 'Mô tả', value: department.description || 'Chưa có mô tả.' },
        { key: 'caseCount', label: 'Số lượng case', value: String(caseCount) },
      ]} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <T size={13} w={600} color={C.sub}>Thành viên · {members.length}</T>
        <Pressable accessibilityRole="button" onPress={() => setAdding(true)}
          style={{ height: 34, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="plus" size={15} color={C.white} />
          <T size={12.5} w={600} color={C.white}>Thêm</T>
        </Pressable>
      </View>
      <View style={{ gap: 10 }}>
        {members.length === 0 && <Empty text="Chưa có thành viên." />}
        {members.map((u, i) => (
          <Card key={u.id} onPress={() => router.push(`/users/${u.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar text={initials(u.name)} tone={avatarTones[i % avatarTones.length]} size={40} />
            <View style={{ flex: 1, gap: 2 }}>
              <T w={600} numberOfLines={1}>{u.name}</T>
              <T size={12} color={C.muted} numberOfLines={1}>{u.email}</T>
              <T size={12} color={C.sub} numberOfLines={1}>{u.position || 'Chưa có chức vụ'}</T>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Bỏ ${u.name} khỏi bộ phận`} hitSlop={8}
              onPress={() => removeDepartmentMember(department.id, u.id)}
              style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: C.redSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" size={16} color={C.red} />
            </Pressable>
          </Card>
        ))}
      </View>
    </CatalogDetail>
  );
}
