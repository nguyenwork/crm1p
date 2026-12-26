import { router } from 'expo-router';
import { useState } from 'react';
import { type FilterField } from '../../components/AdvancedFilter';
import { UserFormSheet } from '../../components/forms';
import { ListView, type SortOption } from '../../components/listview';
import { ProfileRow } from '../../components/rows';
import { type User } from '../../data/mock';
import { useStore } from '../../data/store';
import { tones } from '../../theme';

const ACTIVE = 'Đang hoạt động';
const INACTIVE = 'Ngừng hoạt động';

export default function Users() {
  const { loading, users, departments } = useStore();
  const [adding, setAdding] = useState(false);
  const deptNames = (user: User) => user.departmentIds.map((id) => departments.find((d) => d.id === id)?.name).filter((name): name is string => !!name);

  const fields: FilterField<User, string>[] = [
    { id: 'name', label: 'Họ và tên', kind: 'text', getValue: (u) => u.name },
    { id: 'email', label: 'Email', kind: 'text', getValue: (u) => u.email },
    { id: 'phone', label: 'Số điện thoại', kind: 'text', getValue: (u) => u.phone },
    { id: 'position', label: 'Chức vụ', kind: 'text', getValue: (u) => u.position },
    { id: 'username', label: 'Tên đăng nhập', kind: 'text', getValue: (u) => u.username },
    { id: 'department', label: 'Bộ phận', kind: 'select', options: departments.map((d) => d.name), getValue: (u) => deptNames(u) },
  ];

  const sorts: SortOption<User>[] = [
    { key: 'name', label: 'Tên A–Z', compare: (a, b) => a.name.localeCompare(b.name, 'vi') },
  ];

  return (
    <ListView
      app="users"
      items={users}
      loading={loading}
      keyOf={(u) => u.id}
      searchText={(u) => `${u.name} ${u.email} ${u.phone} ${u.position} ${u.username} ${deptNames(u).join(', ')}`}
      fields={fields}
      quick={{ options: [{ key: ACTIVE }, { key: INACTIVE }], keyOf: (u) => (u.active ? ACTIVE : INACTIVE) }}
      sorts={sorts}
      renderRow={(u, index) => (
        <ProfileRow name={u.name} index={index} subline={u.email} detail={u.position || deptNames(u).join(', ') || 'Chưa có chức vụ'}
          badge={u.active ? undefined : { label: INACTIVE, tone: tones.gray }}
          onPress={() => router.push(`/users/${u.id}`)} />
      )}
      onAdd={() => setAdding(true)}
      sheet={<UserFormSheet visible={adding} onClose={() => setAdding(false)} />}
    />
  );
}
