import { canCreate } from '../../apps/permissions';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { matchesCriteria, SearchWithFilter, type Criterion, type FilterField } from '../../components/AdvancedFilter';
import { UserFormSheet } from '../../components/forms';
import { Avatar, Badge, Card, Empty, initials, ListHeader, Screen, T, Fab, SkeletonList } from '../../components/ui';
import { useStore } from '../../data/store';
import type { User } from '../../data/mock';
import { avatarTones, C, tones } from '../../theme';
import { GUTTER } from '../../layout';

type UserFieldId = 'name' | 'email' | 'phone' | 'position' | 'username' | 'department';

export default function Users() {
  const { loading, users, departments } = useStore();
  const [query, setQuery] = useState('');
  const [criteria, setCriteria] = useState<Criterion<UserFieldId>[]>([]);
  const [adding, setAdding] = useState(false);
  const deptNames = (user: User) => user.departmentIds.map((id) => departments.find((d) => d.id === id)?.name).filter(Boolean).join(', ');

  const fields: FilterField<User, UserFieldId>[] = [
    { id: 'name', label: 'Họ và tên', kind: 'text', getValue: (u) => u.name },
    { id: 'email', label: 'Email', kind: 'text', getValue: (u) => u.email },
    { id: 'phone', label: 'Số điện thoại', kind: 'text', getValue: (u) => u.phone },
    { id: 'position', label: 'Chức vụ', kind: 'text', getValue: (u) => u.position },
    { id: 'username', label: 'Tên đăng nhập', kind: 'text', getValue: (u) => u.username },
    { id: 'department', label: 'Bộ phận', kind: 'select', options: departments.map((d) => d.name), getValue: (u) => deptNames(u) },
  ];

  const q = query.trim().toLowerCase();
  const list = users.filter((user) => {
    return `${user.name} ${user.email} ${user.phone} ${user.position} ${user.username} ${deptNames(user)}`.toLowerCase().includes(q)
      && matchesCriteria(user, fields, criteria);
  });

  return (
    <Screen>
      <ListHeader title="Người dùng" subtitle={`${list.length} người dùng`} addLabel="Thêm người dùng" onAdd={() => setAdding(true)} />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 10 }}>
        <SearchWithFilter query={query} onQueryChange={setQuery} placeholder="Tìm tên, email, chức vụ, bộ phận" fields={fields} criteria={criteria} onCriteriaChange={setCriteria} />
      </View>
      <FlatList
        data={loading ? [] : list}
        keyExtractor={(user) => user.id}
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 14, paddingBottom: 130, gap: 10 }}
        ListEmptyComponent={loading ? <SkeletonList /> : <Empty text="Không tìm thấy người dùng nào." />}
        renderItem={({ item: user, index }) => (
          <Card onPress={() => router.push(`/users/${user.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar text={initials(user.name)} tone={avatarTones[index % avatarTones.length]} size={44} />
            <View style={{ flex: 1, gap: 3 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <T w={600} numberOfLines={1} style={{ flexShrink: 1 }}>{user.name}</T>
                {!user.active && <Badge label="Ngừng hoạt động" tone={tones.gray} />}
              </View>
              <T size={12.5} color={C.muted} numberOfLines={1}>{user.email}</T>
              <T size={12} color={C.sub} numberOfLines={1}>{user.position || deptNames(user) || 'Chưa có chức vụ'}</T>
            </View>
          </Card>
        )}
      />
      {canCreate('users') && <Fab label="Thêm người dùng" onPress={() => setAdding(true)} />}

      <UserFormSheet visible={adding} onClose={() => setAdding(false)} />
    </Screen>
  );
}
