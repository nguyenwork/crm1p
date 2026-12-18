import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { TODAY, type Case, type Task } from '../data/mock';
import { parseDay } from '../dates';
import { C, caseStatus, priority, taskStatus } from '../theme';
import { Badge, Card, T } from './ui';

export const isOverdue = (t: Task) => {
  if (t.status === 'Completed' || t.status === 'Canceled') return false;
  const due = parseDay(t.due);
  return Boolean(due && due < TODAY);
};

export function CaseCard({ item: c }: { item: Case }) {
  return (
    <Card onPress={() => router.push(`/cases/${c.num}`)}>
      <View style={s.row}>
        <T w={600} numberOfLines={1} style={{ flex: 1 }}>{c.title}</T>
        <T w={600}>{c.num}</T>
      </View>
      <View style={[s.row, { marginTop: 6 }]}>
        <T size={12.5} color={C.muted}>{c.customer}</T>
        <Badge label={c.status} tone={caseStatus[c.status].tone} />
      </View>
      <View style={s.foot}>
        <T size={12} color={C.muted}>Tạo: {c.created}</T>
        <T size={12} color={C.muted}>Tạo bởi: <T size={12} w={500} color={C.sub}>{c.by}</T></T>
      </View>
    </Card>
  );
}

export function TaskCard({ item: t }: { item: Task }) {
  const overdue = isOverdue(t);
  return (
    <Card onPress={() => router.push(`/tasks/${t.id}`)}>
      <View style={s.row}>
        <T w={600} numberOfLines={1} style={{ flex: 1 }}>{t.title}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: priority[t.prio].dot }} />
          <T size={12} w={600} color={C.sub}>{priority[t.prio].label}</T>
        </View>
      </View>
      <View style={[s.row, { marginTop: 6 }]}>
        <T size={12.5} color={C.muted} numberOfLines={1} style={{ flex: 1 }}>Case {t.caseNum} · {t.customer}</T>
        <Badge label={t.status} tone={taskStatus[t.status].tone} />
      </View>
      <View style={s.foot}>
        <T size={12} w={overdue ? 600 : 400} color={overdue ? C.red : C.muted}>Hạn: {t.due}</T>
        <T size={12} color={C.muted}>Giao bởi: <T size={12} w={500} color={C.sub}>{t.by}</T></T>
      </View>
    </Card>
  );
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  foot: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 8, marginTop: 10, paddingTop: 10, borderTopWidth: 1, borderColor: C.lineSoft },
});
