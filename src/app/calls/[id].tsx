import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { LayoutTable } from '../../components/layouttable';
import { AuditFrame, Badge, DetailHeader, Empty, Screen, T } from '../../components/ui';
import { useStore } from '../../data/store';
import { C, tones } from '../../theme';
import { GUTTER } from '../../layout';

export default function CallDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { caseCalls } = useStore();
  const call = caseCalls.find((c) => c.id === id);
  if (!call) return <Screen><DetailHeader title="Cuộc gọi" fallback="/calls" /><Empty text="Không tìm thấy cuộc gọi." /></Screen>;
  const tone = call.status === 'Đang gọi' ? tones.orange : tones.green;

  return (
    <Screen>
      <DetailHeader title="Cuộc gọi" fallback="/calls" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 12, paddingBottom: 40, gap: 14 }}>
        <View style={{ gap: 6, alignItems: 'flex-start' }}>
          <T size={20} w={700} style={{ letterSpacing: -0.3 }}>{call.callee || call.phone}</T>
          <Badge label={call.status} tone={tone} />
        </View>
        <AuditFrame createdAt={call.calledAt} createdBy={call.caller} updatedAt={call.calledAt} updatedBy={call.caller} />
        <LayoutTable app="calls" recordId={call.id} rows={[
          { key: 'callee', label: 'Người nhận', value: call.callee || '—', locked: true },
          { key: 'phone', label: 'Điện thoại', value: call.phone, locked: true },
          { key: 'caller', label: 'Người gọi', value: call.caller, locked: true },
          { key: 'calledAt', label: 'Thời điểm gọi', value: call.calledAt, locked: true },
          { key: 'duration', label: 'Thời lượng', value: call.duration, locked: true },
          { key: 'status', label: 'Trạng thái', value: call.status, locked: true },
          { key: 'case', label: 'Case', value: call.parentCaseNum ? `Case ${call.parentCaseNum}` : '—', onPress: call.parentCaseNum ? () => router.push(`/cases/${call.parentCaseNum}`) : undefined },
        ]} />
        <T size={12} color={C.muted}>Cuộc gọi được ghi nhận khi bấm Gọi trong app; khi nối tổng đài FreePBX sẽ có thêm file ghi âm.</T>
      </ScrollView>
    </Screen>
  );
}
