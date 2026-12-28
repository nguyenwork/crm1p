import { Transactions } from '../../../components/Transactions';
// Chi tiết bản ghi của app tùy chỉnh: khung theo loại app, khung trường theo thứ tự layout đã cấu hình.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Linking, View } from 'react-native';
import { displayValue, headerFieldIds, rawValue, toAppDef, type CustomApp, type CustomRecord } from '../../../apps/custom';
import { RecordFormSheet } from '../../../components/customforms';
import { useRelationRows, useRelationTabs } from '../../../components/relations';
import { CatalogDetail, ProfileDetail, RecordDetail, WorkItemDetail } from '../../../components/layouts';
import { ActivityList, Avatar, Badge, Button, CommentOrEditBar, DetailFieldTable, DetailHeader, Empty, initials, Screen, Tabs, T } from '../../../components/ui';
import { useStore } from '../../../data/store';
import { avatarTones, C, tones } from '../../../theme';

type Tab = 'transactions' | 'info' | 'activity' | `rel:${string}`;

export default function CustomRecordDetail() {
  const { app: appId, id } = useLocalSearchParams<{ app: string; id: string }>();
  const { customApps, customRecords, departments } = useStore();
  const app = customApps.find((a) => a.id === appId);
  const record = customRecords.find((r) => r.id === id && r.appId === appId);
  if (!app || !record) return <Screen><DetailHeader title={app?.name ?? 'App'} fallback={app ? `/apps/${app.id}` : '/home'} /><Empty text="Không tìm thấy bản ghi." /></Screen>;
  return <Body app={app} record={record} departmentName={(d) => departments.find((x) => x.id === d)?.name ?? ''} />;
}

function Body({ app, record, departmentName }: { app: CustomApp; record: CustomRecord; departmentName: (id: string) => string }) {
  const { canWriteRecords, canDeleteRecords, deleteCustomRecord, addComment, customActivity, startCall, composeEmail } = useStore();
  const def = toAppDef(app);
  const relation = useRelationRows(record.id);
  const relTabs = useRelationTabs(app.id, record.id);
  const [editing, setEditing] = useState(false);
  const [tab, setTab] = useState<Tab>('info');

  const field = (id: string) => app.fields.find((f) => f.id === id);
  const val = (id: string) => { const f = field(id); return f ? displayValue(record, f, departmentName) : ''; };
  const name = rawValue(record, field('name')!);
  const pinned = headerFieldIds(app.type);
  const rows = app.fields.filter((f) => !pinned.includes(f.id) && !f.hidden && !f.auto).map((f) => (
    f.kind === 'relation' ? relation.rowFor(f) : { key: f.id, label: f.label, value: displayValue(record, f, departmentName), locked: f.auto }
  ));
  const phone = app.fields.find((f) => f.kind === 'phone' && !f.hidden);
  const email = app.fields.find((f) => f.kind === 'email' && !f.hidden);
  const state = field('status') ?? app.fields.find((f) => f.kind === 'select');
  const stateValue = state ? rawValue(record, state) : '';

  const menu = {
    hidden: !canDeleteRecords,
    confirmTitle: `Xóa ${name}?`, confirmMessage: 'Không thể hoàn tác.',
    onDelete: () => { deleteCustomRecord(record.id); router.dismissTo(def.route as never); },
  };
  // Ngày tạo, người tạo, chỉnh sửa lúc, chỉnh sửa bởi: mặc định của mọi app, gom vào một khung riêng.
  const audit = { createdAt: val('createdAt'), createdBy: val('createdBy'), updatedAt: val('updatedAt'), updatedBy: val('updatedBy') };
  const fieldsBlock = <DetailFieldTable rows={rows} />;
  const allTabs: [Tab, string, number?][] = [['info', 'Thông tin'], ...(app.id==='hop-dong' ? [['transactions','Giao dịch'] as [Tab,string]]:[]), ...(relTabs.tabs as [Tab, string, number][]), ...(app.comments ? [['activity', 'Hoạt động'] as [Tab, string]] : [])];
  const content = allTabs.length > 1 ? (
    <>
      <Tabs tabs={allTabs} value={tab} onChange={setTab} />
      {tab==='transactions'?<Transactions contractId={record.id}/>:tab === 'info' ? fieldsBlock : tab === 'activity' ? <ActivityList items={customActivity(record.id)} /> : relTabs.render(tab)}
    </>
  ) : fieldsBlock;
  const bottom = !canWriteRecords ? null : app.comments
    ? <CommentOrEditBar onSend={(text) => addComment(`custom:${record.id}`, text)} onEdit={() => setEditing(true)} />
    : <View style={{ flexDirection: 'row' }}><Button variant="primary" label="Sửa" onPress={() => setEditing(true)} /></View>;
  const overlays = <><RecordFormSheet visible={editing} app={app} record={record} onClose={() => setEditing(false)} />{relation.dialog}{relTabs.dialog}</>;

  if (app.type === 'profile') {
    return (
      <ProfileDetail app={def} headerTitle={app.name} menu={menu} bottom={bottom} overlays={overlays} audit={audit}
        identity={(
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Avatar text={initials(name)} tone={avatarTones[0]} size={56} />
            <View style={{ flex: 1, gap: 5 }}>
              <T size={18} w={700}>{name}</T>
              {!!val('department') && <View style={{ alignItems: 'flex-start' }}><Badge label={val('department')} tone={tones.gray} /></View>}
            </View>
          </View>
        )}
        contact={{
          phone: phone ? rawValue(record, phone) : undefined, email: email ? rawValue(record, email) : undefined,
          onCall: () => phone && startCall(rawValue(record, phone), name),
          onEmail: () => email && composeEmail({ to: rawValue(record, email), vars: { 'customer.name': name, 'customer.email': rawValue(record, email), 'record.name': name } }),
        }}>
        {content}
      </ProfileDetail>
    );
  }
  if (app.type === 'workItem') {
    return (
      <WorkItemDetail app={def} headerTitle={app.name} menu={menu} bottom={bottom} overlays={overlays} audit={audit}
        title={<T size={20} w={700}>{name}</T>}
        statusSlot={stateValue ? <Badge label={stateValue} tone={tones.orange} /> : <T size={13} color={C.muted}>—</T>}
        assigneeSlot={<T size={13} w={600}>{val('assignee') || 'Chưa giao'}</T>}
        contact={{
          phone: phone ? rawValue(record, phone) : undefined, email: email ? rawValue(record, email) : undefined,
          onCall: () => phone && startCall(rawValue(record, phone), name),
          onEmail: () => email && composeEmail({ to: rawValue(record, email), vars: { 'customer.name': name, 'customer.email': rawValue(record, email), 'record.name': name } }),
        }}>
        {content}
      </WorkItemDetail>
    );
  }
  if (app.type === 'catalog') {
    return <CatalogDetail app={def} title={name} menu={menu} bottom={bottom} overlays={overlays} audit={audit}>{content}</CatalogDetail>;
  }
  return (
    <RecordDetail app={def} title={name} menu={menu} bottom={bottom} overlays={overlays} audit={audit}
      badge={stateValue ? <Badge label={stateValue} tone={tones.green} /> : undefined}>
      {content}
    </RecordDetail>
  );
}
