import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { ActivityList, BottomBar, CommentInput, DetailHeader, Empty, InfoTable, Screen, T, Tabs } from '../../components/ui';
import { CUSTOMERS, ME, TASK_EXTRA } from '../../data/mock';
import { useStore } from '../../data/store';
import { C, priority, taskStatus, tones, type TaskStatus } from '../../theme';
import { GUTTER } from '../../layout';

const NEXT: Partial<Record<TaskStatus, { to: TaskStatus; label: string }>> = {
  'Not Started': { to: 'Started', label: 'Bắt đầu làm' },
  'Started': { to: 'Completed', label: 'Đánh dấu hoàn thành' },
};

export default function TaskDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { tasks, setTaskStatus, addComment, taskActivity } = useStore();
  const [tab, setTab] = useState<'desc' | 'act'>('desc');
  const item = tasks.find((t) => t.id === id);
  if (!item) return <Screen><DetailHeader title="Task" fallback="/tasks" /><Empty text="Không tìm thấy task." /></Screen>;

  const extra = TASK_EXTRA[item.id];
  const customer = CUSTOMERS.find((c) => c.name === item.customer);
  const next = NEXT[item.status];
  const { tone } = taskStatus[item.status];

  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <DetailHeader title="Task" fallback="/tasks" />
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 24, gap: 16 }}>
          <View style={{ gap: 12 }}>
            <T size={20} w={700} style={{ lineHeight: 26 }}>{item.title}</T>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ height: 34, paddingHorizontal: 14, borderRadius: 17, justifyContent: 'center', backgroundColor: tone.bg }}>
                <T size={13} w={600} color={tone.fg}>{item.status}</T>
              </View>
              <View style={{ height: 34, paddingHorizontal: 12, borderRadius: 17, backgroundColor: C.soft, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: priority[item.prio].dot }} />
                <T size={12.5} w={600} color={C.sub}>Ưu tiên {priority[item.prio].label.toLowerCase()}</T>
              </View>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 16, backgroundColor: tones.yellow.bg }}>
            <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="clock" color={tones.yellow.fg} />
            </View>
            <View>
              <T size={12} color={tones.yellow.fg}>Hạn hoàn thành</T>
              <T size={15} w={700}>{item.due}</T>
            </View>
          </View>

          <InfoTable rows={[
            { label: 'Liên quan', value: `Case ${item.caseNum}`, onPress: () => router.push(`/cases/${item.caseNum}`) },
            { label: 'Khách hàng', value: item.customer, onPress: customer && (() => router.push(`/customers/${customer.id}`)) },
            { label: 'Giao cho', value: ME },
            { label: 'Giao bởi', value: item.by },
            ...(extra ? [{ label: 'Thời gian tạo', value: extra.createdAt }] : []),
          ]} />

          <Tabs value={tab} onChange={setTab} tabs={[['desc', 'Mô tả'], ['act', 'Hoạt động']]} />

          {tab === 'desc' && <T color={C.sub} style={{ lineHeight: 22 }}>{extra?.description ?? 'Chưa có mô tả.'}</T>}
          {tab === 'act' && (
            <View style={{ gap: 16 }}>
              <CommentInput onSend={(text) => addComment(`task:${item.id}`, text)} />
              <ActivityList items={taskActivity(item.id)} />
            </View>
          )}
        </ScrollView>
        <BottomBar>
          <Pressable accessibilityRole="button" disabled={!next} onPress={() => next && setTaskStatus(item.id, next.to)}
            style={{ height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: next ? C.mint : tones.gray.bg }}>
            <T size={16} w={600} color={next ? C.greenInk : C.muted}>{next?.label ?? (item.status === 'Completed' ? 'Đã hoàn thành' : item.status)}</T>
          </Pressable>
        </BottomBar>
      </KeyboardAvoidingView>
    </Screen>
  );
}
