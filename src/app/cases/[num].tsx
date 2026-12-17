import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { ActivityList, BottomBar, Card, CommentInput, DetailHeader, Empty, InfoTable, Popover, Screen, T, Tabs, usePopover, Badge } from '../../components/ui';
import { CASE_EXTRA, CUSTOMERS, ME } from '../../data/mock';
import { useStore } from '../../data/store';
import { C, caseStatus, taskStatus, type CaseStatus } from '../../theme';
import { GUTTER } from '../../layout';

export default function CaseDetail() {
  const { num } = useLocalSearchParams<{ num: string }>();
  const { cases, tasks, departments, setCaseStatus, addComment, caseActivity } = useStore();
  const [tab, setTab] = useState<'desc' | 'act' | 'task'>('desc');
  const menu = usePopover();
  const item = cases.find((c) => c.num === num);
  if (!item) return <Screen><DetailHeader title="Case" fallback="/cases" /><Empty text="Không tìm thấy case." /></Screen>;

  const extra = CASE_EXTRA[item.num];
  const related = tasks.filter((t) => t.caseNum === item.num);
  const customer = CUSTOMERS.find((c) => c.name === item.customer);
  const department = departments.find((d) => d.id === item.departmentId);
  const { tone } = caseStatus[item.status];

  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <DetailHeader title={`Case ${item.num}`} fallback="/cases" />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 24, gap: 16 }}>
          <View style={{ gap: 12, alignItems: 'flex-start' }}>
            <T size={20} w={700} style={{ lineHeight: 26 }}>{item.title}</T>
            <View ref={menu.ref} collapsable={false}>
              <Pressable accessibilityLabel="Đổi trạng thái case" onPress={menu.open} style={{ height: 34, paddingLeft: 14, paddingRight: 10, borderRadius: 17, backgroundColor: tone.bg, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <T size={13} w={600} color={tone.fg}>{item.status}</T>
                <Icon name="down" size={14} color={tone.fg} />
              </Pressable>
            </View>
          </View>

          <InfoTable rows={[
            { label: 'Bộ phận', value: department?.name ?? 'Chưa phân công' },
            { label: 'Người xử lý', value: ME },
            { label: 'Thời gian tạo', value: item.created },
            { label: 'Tạo bởi', value: item.by },
            ...(extra ? [{ label: 'Nguồn', value: extra.source }, { label: 'Loại', value: extra.kind }] : []),
          ]} />

          <InfoTable rows={[
            { label: 'Khách hàng', value: item.customer, onPress: customer && (() => router.push(`/customers/${customer.id}`)) },
            { label: 'SĐT', value: customer?.phone ?? '—' },
            { label: 'Email', value: customer?.email ?? '—' },
          ]} />

          <Tabs value={tab} onChange={setTab} tabs={[['desc', 'Mô tả'], ['act', 'Hoạt động'], ['task', 'Task', related.length]]} />

          {tab === 'desc' && <T color={C.sub} style={{ lineHeight: 22 }}>{extra?.description ?? 'Chưa có mô tả.'}</T>}
          {tab === 'act' && <ActivityList items={caseActivity(item.num)} />}
          {tab === 'task' && (
            <View style={{ gap: 10 }}>
              {related.length === 0 && <Empty text="Chưa có task." />}
              {related.map((t) => (
                <Card key={t.id} onPress={() => router.push(`/tasks/${t.id}`)}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <T w={600} numberOfLines={1} style={{ flex: 1 }}>{t.title}</T>
                    <Badge label={t.status} tone={taskStatus[t.status].tone} />
                  </View>
                  <T size={12} color={C.muted} style={{ marginTop: 6 }}>Hạn: {t.due}</T>
                </Card>
              ))}
            </View>
          )}
        </ScrollView>
        <BottomBar>
          <CommentInput onSend={(text) => { addComment(`case:${item.num}`, text); setTab('act'); }} />
        </BottomBar>
      </KeyboardAvoidingView>

      <Popover top={menu.top} onClose={menu.close} width={240}>
        {(Object.keys(caseStatus) as CaseStatus[]).map((s) => (
          <Pressable key={s} onPress={() => { setCaseStatus(item.num, s); menu.close(); }} style={{ height: 40, paddingHorizontal: 12, borderRadius: 10, flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: s === item.status ? C.mintSoft : 'transparent' }}>
            <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: caseStatus[s].dot }} />
            <T w={s === item.status ? 700 : 500}>{s}</T>
          </Pressable>
        ))}
      </Popover>
    </Screen>
  );
}
