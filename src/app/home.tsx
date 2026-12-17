import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { BottomNav } from '../components/BottomNav';
import { CaseCard } from '../components/cards';
import { DateFilter, type DateValue } from '../components/DateFilter';
import { Icon } from '../components/Icon';
import { Badge, Card, HomeHeader, Popover, Screen, T, usePopover } from '../components/ui';
import { ME } from '../data/mock';
import { useStore } from '../data/store';
import { PRESETS, rangeText } from '../dates';
import { C, caseStatus, chartColors, R, tones } from '../theme';
import { GUTTER } from '../layout';

// Số liệu mẫu của 1 tuần; khoảng ngày khác được quy đổi theo tỷ lệ (giống thiết kế)
const METRICS = {
  Case: [['New', 1, chartColors[0]], ['Assigned', 2, caseStatus.Assigned.dot], ['In Progress', 5, chartColors[2]], ['On Hold', 1, chartColors[3]], ['Closed', 5, chartColors[4]], ['Waiting with customer', 3, caseStatus['Waiting with customer'].dot], ['Cancelled', 1, caseStatus.Cancelled.dot]],
  Task: [['Not Started', 3, chartColors[0]], ['Started', 4, chartColors[2]], ['Completed', 7, chartColors[4]], ['Deferred', 1, chartColors[3]], ['Canceled', 1, chartColors[5]]],
  Call: [['Answered', 14, chartColors[2]], ['Missed', 2, chartColors[1]], ['Abandoned', 1, chartColors[0]]],
} satisfies Record<string, [string, number, string][]>;
type Metric = keyof typeof METRICS;

const STATS = [
  { value: 12, label: 'Case đang xử lý', tone: tones.green },
  { value: 8, label: 'Task được giao', tone: tones.blue },
  { value: 17, label: 'Cuộc gọi thực hiện', tone: tones.purple, today: true },
  { value: 5, label: 'Chat đang mở', tone: tones.yellow, today: true },
];

export default function Home() {
  const { cases } = useStore();
  const [metric, setMetric] = useState<Metric>('Case');
  const [date, setDate] = useState<DateValue>('week');
  const datePop = usePopover();
  const menu = usePopover();

  const preset = typeof date === 'string' ? PRESETS[date as keyof typeof PRESETS] : null;
  const range = preset ?? (date as { from: Date; to: Date });
  const days = date === 'month' ? 31 : Math.round((range.to.getTime() - range.from.getTime()) / 86400000) + 1;
  const dateShown = preset ? `${preset.label} · ${rangeText(range)}` : rangeText(range);
  const rows = METRICS[metric].map(([label, n, color]) => ({ label, color, count: Math.round((n * days) / 7) }));
  const max = Math.max(1, ...rows.map((r) => r.count));
  const active = cases.filter((c) => c.status !== 'Closed' && c.status !== 'Cancelled').slice(0, 3);

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        <HomeHeader />

        <View style={{ gap: 3 }}>
          <T color={C.muted}>Chào buổi sáng,</T>
          <T size={21} w={700} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ letterSpacing: -0.4 }}>{ME}</T>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {STATS.map((x) => (
            <View key={x.label} style={[s.stat, { backgroundColor: x.tone.bg }]}>
              <View style={{ minWidth: 34 }}>
                {x.today && <T size={12} w={600} color={x.tone.fg}>Hôm nay</T>}
                <T size={30} w={700} style={{ letterSpacing: -0.5 }}>{x.value}</T>
              </View>
              <T size={12.5} w={500} color={x.tone.fg} style={{ flex: 1 }}>{x.label}</T>
            </View>
          ))}
        </View>

        <View style={s.panel}>
          <View style={s.between}>
            <View style={{ alignItems: 'flex-start', gap: 4 }}>
              <T size={15} w={600}>Hiệu suất xử lý</T>
              <View ref={datePop.ref} collapsable={false}>
                <Pressable accessibilityLabel="Lọc theo ngày" onPress={datePop.open} style={s.datePill}>
                  <Icon name="calendar" size={14} color={C.sub} />
                  <T size={12} w={500} color={C.sub}>{dateShown}</T>
                  <Icon name="down" size={12} color={C.sub} />
                </Pressable>
              </View>
            </View>
            <View ref={menu.ref} collapsable={false}>
              <Pressable accessibilityLabel="Chọn loại dữ liệu" onPress={menu.open} style={s.metricPill}>
                <T size={13} w={600} color={C.greenDark}>{metric}</T>
                <Icon name="down" size={14} color={C.greenDark} />
              </Pressable>
            </View>
          </View>
          <View style={{ gap: 12, marginTop: 14 }}>
            {rows.map((r) => (
              <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T size={12} color={C.sub} style={{ width: 118 }} numberOfLines={1}>{r.label}</T>
                <View style={s.track}>
                  <View style={{ height: '100%', borderRadius: 6, backgroundColor: r.color, width: `${r.count ? Math.max(8, (r.count / max) * 100) : 0}%` }} />
                </View>
                <T size={13} w={600} style={{ width: 28, textAlign: 'right' }}>{r.count}</T>
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: 10 }}>
          <View style={s.between}>
            <T size={15} w={600}>Case đang xử lý</T>
            <T size={13} w={600} color={C.green} onPress={() => router.push('/cases?active=1')}>Xem tất cả</T>
          </View>
          {active.map((c) => <CaseCard key={c.num} item={c} />)}
        </View>
      </ScrollView>
      <BottomNav />

      <Popover top={datePop.top} onClose={datePop.close}>
        <DateFilter options={['today', 'yesterday', 'last7', 'week', 'month']} value={date} onChange={(v) => { setDate(v); datePop.close(); }} />
      </Popover>

      <Popover top={menu.top} onClose={menu.close} width={148}>
        {(Object.keys(METRICS) as Metric[]).map((k) => (
          <Pressable key={k} onPress={() => { setMetric(k); menu.close(); }} style={[s.menuItem, k === metric && { backgroundColor: C.mintSoft }]}>
            <T w={k === metric ? 700 : 500}>{k}</T>
          </Pressable>
        ))}
      </Popover>

    </Screen>
  );
}

const s = StyleSheet.create({
  content: { gap: 16, paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: 130 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  stat: { flexBasis: '45%', flexGrow: 1, minHeight: 76, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 12, borderRadius: R.card },
  panel: { padding: 16, borderWidth: 1, borderColor: C.lineSoft, borderRadius: R.card, backgroundColor: C.white, shadowColor: C.ink, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 1, boxShadow: '0 3px 12px rgba(29,36,29,0.05)' },
  datePill: { height: 28, paddingHorizontal: 8, borderRadius: R.pill, backgroundColor: C.soft, flexDirection: 'row', alignItems: 'center', gap: 6 },
  metricPill: { height: 36, paddingLeft: 14, paddingRight: 10, borderRadius: R.button, backgroundColor: C.mintSoft, flexDirection: 'row', alignItems: 'center', gap: 6 },
  track: { flex: 1, height: 12, borderRadius: R.pill, backgroundColor: C.soft, overflow: 'hidden' },
  menuItem: { height: 40, paddingHorizontal: 12, borderRadius: R.control, justifyContent: 'center' },
});
