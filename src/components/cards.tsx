import { router } from 'expo-router';
import { View } from 'react-native';
import { TODAY, type Case, type Task } from '../data/mock';
import { parseDay } from '../dates';
import { C, caseStatus, priority, taskStatus } from '../theme';
import { WorkItemRow } from './rows';
import { T } from './ui';

export const isOverdue = (t: Task) => {
  if (t.status === 'Completed' || t.status === 'Canceled') return false;
  const due = parseDay(t.due);
  return Boolean(due && due < TODAY);
};

export function CaseCard({ item: c }: { item: Case }) {
  return (
    <WorkItemRow code={c.num} title={c.title} badge={{ label: c.status, tone: caseStatus[c.status].tone }}
      related={c.customer} createdAt={c.created} createdBy={c.by} onPress={() => router.push(`/cases/${c.num}`)} />
  );
}

export function TaskCard({ item: t }: { item: Task }) {
  const overdue = isOverdue(t);
  return (
    <WorkItemRow title={t.title} badge={{ label: t.status, tone: taskStatus[t.status].tone }}
      related={`Case ${t.caseNum} · ${t.customer}`} dateLabel="Hạn" createdAt={t.due} byLabel="Giao bởi" createdBy={t.by}
      dateTone={{ color: overdue ? C.red : C.muted, bold: overdue }}
      trailing={(
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: priority[t.prio].dot }} />
          <T size={12} w={600} color={C.sub}>{priority[t.prio].label}</T>
        </View>
      )}
      onPress={() => router.push(`/tasks/${t.id}`)} />
  );
}
