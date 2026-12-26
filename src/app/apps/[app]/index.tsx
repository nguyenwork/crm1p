// Danh sách của app tùy chỉnh: dựng từ khai báo CustomApp, dùng chung ListView và dòng theo loại.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { displayValue, rawValue, sortKey, toAppDef, type CustomApp, type CustomField, type CustomRecord } from '../../../apps/custom';
import type { FilterField } from '../../../components/AdvancedFilter';
import { RecordFormSheet } from '../../../components/customforms';
import { ListView, type SortOption } from '../../../components/listview';
import { CatalogRow, FieldsRow, ProfileRow, WorkItemRow } from '../../../components/rows';
import { DetailHeader, Empty, Screen } from '../../../components/ui';
import { useStore } from '../../../data/store';
import { C, tones } from '../../../theme';

const stateTone = (v: string) => (/hoàn thành|hiệu lực|đóng/i.test(v) ? tones.green : /hủy|hết hạn|thanh lý/i.test(v) ? tones.gray : /mới/i.test(v) ? tones.blue : tones.orange);

export default function CustomAppList() {
  const { app: appId } = useLocalSearchParams<{ app: string }>();
  const { loading, customApps, customRecords, departments } = useStore();
  const [adding, setAdding] = useState(false);
  const app = customApps.find((a) => a.id === appId);
  if (!app || !app.active) {
    return <Screen><DetailHeader title="App" fallback="/home" /><Empty text="App không tồn tại hoặc đã tạm dừng." /></Screen>;
  }
  return <Inner key={app.id} app={app} records={customRecords.filter((r) => r.appId === app.id)} loading={loading} departmentName={(id) => departments.find((d) => d.id === id)?.name ?? ''} adding={adding} setAdding={setAdding} departments={departments.map((d) => d.name)} />;
}

function Inner({ app, records, loading, departmentName, adding, setAdding, departments }: {
  app: CustomApp; records: CustomRecord[]; loading: boolean; departmentName: (id: string) => string; adding: boolean; setAdding: (v: boolean) => void; departments: string[];
}) {
  const { canWriteRecords } = useStore();
  const def = toAppDef(app);
  const val = (r: CustomRecord, f: CustomField | undefined) => displayValue(r, f, departmentName);
  const byKind = (kind: CustomField['kind']) => app.fields.find((f) => f.kind === kind && !f.auto && !f.hidden);
  const stateField = app.fields.find((f) => f.id === 'status') ?? app.fields.find((f) => f.kind === 'select');
  const searchFields = app.fields.filter((f) => app.searchFieldIds.includes(f.id));
  const sortField = app.fields.find((f) => f.id === app.sortFieldId);

  const fields: FilterField<CustomRecord, string>[] = app.fields.flatMap((f): FilterField<CustomRecord, string>[] => {
    if (f.kind === 'datetime' || f.kind === 'relation' || f.hidden) return [];
    const kind = f.kind === 'date' ? 'date' : f.kind === 'select' || f.kind === 'department' ? 'select' : 'text';
    const options = f.kind === 'select' ? f.options : f.kind === 'department' ? departments : undefined;
    return [{ id: f.id, label: f.label, kind, options, getValue: (r) => val(r, f) }];
  });

  const first = app.sortOrder;
  const dir = (o: 'desc' | 'asc') => (o === 'desc' ? -1 : 1);
  const order: ('desc' | 'asc')[] = first === 'desc' ? ['desc', 'asc'] : ['asc', 'desc'];
  const sorts: SortOption<CustomRecord>[] = order.map((o) => ({
    key: o, label: o === 'desc' ? 'Mới nhất trước' : 'Cũ nhất trước',
    compare: (a, b) => dir(o) * (sortKey(a, sortField) - sortKey(b, sortField)),
  }));

  const open = (r: CustomRecord) => router.push(`/apps/${app.id}/${r.id}`);
  const lines = (r: CustomRecord) => app.fields
    .filter((f) => !f.auto && !f.hidden && f.kind !== 'relation' && !['name', 'note', 'department', 'status', 'assignee'].includes(f.id) && f.id !== stateField?.id)
    .slice(0, 3).map((f) => ({ label: f.label, value: val(r, f) }));

  const renderRow = (r: CustomRecord, index: number) => {
    const name = rawValue(r, app.fields[0]);
    const state = stateField ? rawValue(r, stateField) : '';
    const badge = state ? { label: state, tone: stateTone(state) } : undefined;
    const dept = val(r, app.fields.find((f) => f.id === 'department'));
    if (app.type === 'profile') {
      const contact = byKind('phone') ?? byKind('email');
      return <ProfileRow name={name} index={index} subline={contact ? val(r, contact) : dept} detail={contact ? dept : undefined} badge={badge} onPress={() => open(r)} />;
    }
    if (app.type === 'workItem') {
      return (
        <WorkItemRow title={name} badge={badge ?? { label: '—', tone: { bg: C.soft, fg: C.muted } }} related={dept || 'Chưa phân bộ phận'}
          createdAt={val(r, app.fields.find((f) => f.id === 'createdAt'))} createdBy={r.createdBy} onPress={() => open(r)} />
      );
    }
    if (app.type === 'catalog') {
      return <CatalogRow name={name} description={rawValue(r, app.fields.find((f) => f.id === 'note'))} meta={lines(r).map((l) => `${l.label}: ${l.value}`).filter((x) => !x.endsWith(': ')).join(' · ') || dept} onPress={() => open(r)} />;
    }
    return <FieldsRow title={name} badge={badge} lines={[...(dept ? [{ label: 'Bộ phận', value: dept }] : []), ...lines(r)]} onPress={() => open(r)} />;
  };

  return (
    <ListView
      app={def}
      items={records}
      loading={loading}
      keyOf={(r) => r.id}
      searchText={(r) => searchFields.map((f) => val(r, f)).join(' ')}
      fields={fields}
      quick={stateField?.options ? { options: stateField.options.map((key) => ({ key })), keyOf: (r) => rawValue(r, stateField) } : undefined}
      sorts={sorts}
      renderRow={renderRow}
      onAdd={canWriteRecords ? () => setAdding(true) : undefined}
      sheet={<RecordFormSheet visible={adding} app={app} onClose={() => setAdding(false)} onSaved={(id) => router.push(`/apps/${app.id}/${id}`)} />}
    />
  );
}
