import { router } from 'expo-router';
import { useState } from 'react';
import { type FilterField } from '../../components/AdvancedFilter';
import { DepartmentFormSheet } from '../../components/forms';
import { ListView, type SortOption } from '../../components/listview';
import { CatalogRow } from '../../components/rows';
import { type Department } from '../../data/mock';
import { useStore } from '../../data/store';

export default function Departments() {
  const { loading, departments, users, cases } = useStore();
  const [adding, setAdding] = useState(false);

  const fields: FilterField<Department, string>[] = [
    { id: 'name', label: 'Tên bộ phận', kind: 'text', getValue: (d) => d.name },
    { id: 'description', label: 'Mô tả', kind: 'text', getValue: (d) => d.description },
  ];

  const sorts: SortOption<Department>[] = [
    { key: 'name', label: 'Tên A–Z', compare: (a, b) => a.name.localeCompare(b.name, 'vi') },
  ];

  return (
    <ListView
      app="departments"
      items={departments}
      loading={loading}
      keyOf={(d) => d.id}
      searchText={(d) => `${d.name} ${d.description}`}
      fields={fields}
      sorts={sorts}
      renderRow={(d) => (
        <CatalogRow name={d.name} description={d.description}
          meta={`${users.filter((u) => u.departmentIds.includes(d.id)).length} người dùng · ${cases.filter((c) => c.departmentId === d.id).length} case`}
          onPress={() => router.push(`/departments/${d.id}`)} />
      )}
      onAdd={() => setAdding(true)}
      sheet={<DepartmentFormSheet visible={adding} onClose={() => setAdding(false)} />}
    />
  );
}
