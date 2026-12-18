import { canCreate } from '../../apps/permissions';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, View } from 'react-native';
import { matchesCriteria, SearchWithFilter, type Criterion, type FilterField } from '../../components/AdvancedFilter';
import { DepartmentFormSheet } from '../../components/forms';
import { Card, Empty, ListHeader, Screen, T, Fab, SkeletonList } from '../../components/ui';
import { useStore } from '../../data/store';
import type { Department } from '../../data/mock';
import { C } from '../../theme';
import { GUTTER } from '../../layout';

type DepartmentFieldId = 'name' | 'description';

export default function Departments() {
  const { loading, departments, users, cases } = useStore();
  const [query, setQuery] = useState('');
  const [criteria, setCriteria] = useState<Criterion<DepartmentFieldId>[]>([]);
  const [adding, setAdding] = useState(false);

  const fields: FilterField<Department, DepartmentFieldId>[] = [
    { id: 'name', label: 'Tên bộ phận', kind: 'text', getValue: (d) => d.name },
    { id: 'description', label: 'Mô tả', kind: 'text', getValue: (d) => d.description },
  ];

  const q = query.trim().toLowerCase();
  const list = departments.filter((department) =>
    `${department.name} ${department.description}`.toLowerCase().includes(q)
    && matchesCriteria(department, fields, criteria),
  );
  return (
    <Screen>
      <ListHeader title="Bộ phận" subtitle={`${list.length} bộ phận`} addLabel="Thêm bộ phận" onAdd={() => setAdding(true)} />
      <View style={{ paddingHorizontal: GUTTER, paddingTop: 14, gap: 10 }}>
        <SearchWithFilter query={query} onQueryChange={setQuery} placeholder="Tìm tên hoặc mô tả bộ phận" fields={fields} criteria={criteria} onCriteriaChange={setCriteria} />
      </View>
      <FlatList
        data={loading ? [] : list}
        keyExtractor={(department) => department.id}
        contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 14, paddingBottom: 130, gap: 10 }}
        ListEmptyComponent={loading ? <SkeletonList /> : <Empty text="Không tìm thấy bộ phận nào." />}
        renderItem={({ item: department }) => {
          const memberCount = users.filter((user) => user.departmentIds.includes(department.id)).length;
          const caseCount = cases.filter((item) => item.departmentId === department.id).length;
          return (
            <Card onPress={() => router.push(`/departments/${department.id}`)} style={{ gap: 6 }}>
              <T w={600}>{department.name}</T>
              <T size={12.5} color={C.muted} style={{ lineHeight: 18 }}>{department.description || 'Chưa có mô tả.'}</T>
              <T size={12} color={C.sub}>{memberCount} người dùng · {caseCount} case</T>
            </Card>
          );
        }}
      />
      {canCreate('departments') && <Fab label="Thêm bộ phận" onPress={() => setAdding(true)} />}

      <DepartmentFormSheet visible={adding} onClose={() => setAdding(false)} />
    </Screen>
  );
}

