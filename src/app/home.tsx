import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { CaseCard } from '../components/cards';
import { DateFilter, type DateValue } from '../components/DateFilter';
import { Icon } from '../components/Icon';
import { HomeHeader, Popover, Screen, T, usePopover } from '../components/ui';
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
const METRIC_KEYS = Object.keys(METRICS) as Metric[];

const STATS = [
  { value: 12, label: 'Case đang xử lý', tag: 'Đang mở', tone: tones.green },
  { value: 8, label: 'Task được giao', tag: 'Hiện tại', tone: tones.blue },
  { value: 17, label: 'Cuộc gọi thực hiện', tag: 'Hôm nay', tone: tones.purple },
  { value: 5, label: 'Chat đang mở', tag: 'Hôm nay', tone: tones.yellow },
];

const greetingFor = (hour: number) => {
  if (hour >= 5 && hour < 11) return 'Chào buổi sáng,';
  if (hour >= 11 && hour < 13) return 'Chào buổi trưa,';
  if (hour >= 13 && hour < 18) return 'Chào buổi chiều,';
  return 'Chào buổi tối,';
};

export default function Home() {
  const { cases, currentUser } = useStore();
  const { width: windowWidth } = useWindowDimensions();
  const [slideIndex, setSlideIndex] = useState(0);
  const [pagerWidth, setPagerWidth] = useState(0);
  const [date, setDate] = useState<DateValue>('week');
  const datePop = usePopover();
  const pagerRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const programmaticScrollUntil = useRef(0);

  const preset = typeof date === 'string' ? PRESETS[date as keyof typeof PRESETS] : null;
  const range = preset ?? (date as { from: Date; to: Date });
  const days = date === 'month' ? 31 : Math.round((range.to.getTime() - range.from.getTime()) / 86400000) + 1;
  const dateShown = preset ? `${preset.label} · ${rangeText(range)}` : rangeText(range);
  const active = cases.filter((c) => c.status !== 'Closed' && c.status !== 'Cancelled').slice(0, 3);
  const greeting = greetingFor(new Date().getHours());
  const slideWidth = pagerWidth > 0 ? pagerWidth : Math.max(260, Math.floor(windowWidth * 0.89) - 34);

  const goToSlide = (index: number) => {
    programmaticScrollUntil.current = Date.now() + 450;
    setSlideIndex(index);
    pagerRef.current?.scrollTo({ x: index * slideWidth, animated: true });
  };

  const syncSlideFromOffset = (offsetX: number, force = false) => {
    if (!force && Date.now() < programmaticScrollUntil.current) return;
    if (slideWidth <= 0) return;
    const idx = Math.max(0, Math.min(METRIC_KEYS.length - 1, Math.round(offsetX / slideWidth)));
    setSlideIndex((current) => (current === idx ? current : idx));
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={s.content}>
        <HomeHeader />

        <View style={{ gap: 3 }}>
          <T color={C.muted}>{greeting}</T>
          <T size={21} w={700} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ letterSpacing: -0.4 }}>{currentUser?.name ?? ME}</T>
        </View>

        <View style={{ gap: 10 }}>
          {[STATS.slice(0, 2), STATS.slice(2, 4)].map((row, rowIndex) => (
            <View key={rowIndex} style={{ flexDirection: 'row', gap: 10 }}>
              {row.map((x) => (
                <View key={x.label} style={[s.stat, { backgroundColor: x.tone.bg }]}>
                  <View style={s.statTop}>
                    <View style={[s.statDot, { backgroundColor: x.tone.fg }]} />
                    <T size={11.5} w={600} color={x.tone.fg} style={{ opacity: 0.85 }}>{x.tag}</T>
                  </View>
                  <View style={s.statBottom}>
                    <T size={28} w={700} style={{ letterSpacing: -0.5, minWidth: 34 }}>{x.value}</T>
                    <T size={12.5} w={500} color={x.tone.fg} style={{ flex: 1, lineHeight: 17 }}>{x.label}</T>
                  </View>
                </View>
              ))}
            </View>
          ))}
        </View>

        <View style={s.panel}>
          <View style={s.between}>
            <T size={15} w={600} style={{ flexShrink: 0 }}>Hiệu suất xử lý</T>
            {/* Trên mobile hẹp: pill ngày rút gọn bằng "…" thay vì đẩy tiêu đề xuống dòng. */}
            <View ref={datePop.ref} collapsable={false} style={{ flexShrink: 1, alignItems: 'flex-end' }}>
              <Pressable accessibilityLabel="Lọc theo ngày" onPress={datePop.open} style={[s.datePill, { maxWidth: '100%' }]}>
                <Icon name="calendar" size={14} color={C.sub} />
                <T size={12} w={500} color={C.sub} numberOfLines={1} style={{ flexShrink: 1, minWidth: 0 }}>{dateShown}</T>
                <Icon name="down" size={12} color={C.sub} />
              </Pressable>
            </View>
          </View>

          <View
            onLayout={(e) => {
              const nextW = Math.floor(e.nativeEvent.layout.width);
              if (nextW > 0 && nextW !== pagerWidth) setPagerWidth(nextW);
            }}
            style={{ marginTop: 14, width: '100%', overflow: 'hidden' }}
          >
            <ScrollView
              ref={pagerRef}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              style={{ width: slideWidth }}
              contentContainerStyle={{ width: slideWidth * METRIC_KEYS.length }}
              onScroll={(e) => syncSlideFromOffset(e.nativeEvent.contentOffset.x)}
              onMomentumScrollEnd={(e) => syncSlideFromOffset(e.nativeEvent.contentOffset.x, true)}
              onScrollEndDrag={(e) => syncSlideFromOffset(e.nativeEvent.contentOffset.x, true)}
            >
              {METRIC_KEYS.map((key) => {
                const rows = METRICS[key].map(([label, n, color]) => ({ label, color, count: Math.round((n * days) / 7) }));
                const max = Math.max(1, ...rows.map((r) => r.count));
                return (
                  <View key={key} style={{ width: slideWidth, paddingHorizontal: 2, gap: 12 }}>
                    {rows.map((r) => (
                      <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <T size={12} color={C.sub} style={{ width: 128 }} numberOfLines={1}>{r.label}</T>
                        <View style={s.track}>
                          <View style={{ height: '100%', borderRadius: 6, backgroundColor: r.color, width: `${r.count ? Math.max(8, (r.count / max) * 100) : 0}%` }} />
                        </View>
                        <T size={13} w={600} style={{ width: 28, textAlign: 'right' }}>{r.count}</T>
                      </View>
                    ))}
                  </View>
                );
              })}
            </ScrollView>
          </View>

          <View style={s.pagerDots}>
            {METRIC_KEYS.map((key, idx) => {
              const activeSlide = idx === slideIndex;
              return (
                <Pressable key={key} accessibilityRole="button" accessibilityLabel={`Xem hiệu suất ${key}`} onPress={() => goToSlide(idx)}
                  style={[s.dotPill, activeSlide && s.dotPillActive]}>
                  <View style={[s.dot, activeSlide && s.dotActive]} />
                  <T size={11.5} w={activeSlide ? 700 : 500} color={activeSlide ? C.greenInk : C.muted}>{key}</T>
                </Pressable>
              );
            })}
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

      <Popover top={datePop.top} onClose={datePop.close}>
        <DateFilter options={['today', 'yesterday', 'last7', 'week', 'month']} value={date} onChange={(v) => { setDate(v); datePop.close(); }} />
      </Popover>
    </Screen>
  );
}

const s = StyleSheet.create({
  content: { gap: 16, paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: 130 },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  stat: { flex: 1, minHeight: 88, justifyContent: 'space-between', gap: 8, paddingHorizontal: 14, paddingVertical: 12, borderRadius: R.card },
  statTop: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statDot: { width: 6, height: 6, borderRadius: 3 },
  statBottom: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  panel: { padding: 16, borderWidth: 1, borderColor: C.lineSoft, borderRadius: R.card, backgroundColor: C.white, shadowColor: C.ink, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 1, boxShadow: '0 3px 12px rgba(29,36,29,0.05)' },
  datePill: { height: 32, paddingHorizontal: 10, borderRadius: R.pill, backgroundColor: C.soft, flexDirection: 'row', alignItems: 'center', gap: 6 },
  track: { flex: 1, height: 12, borderRadius: R.pill, backgroundColor: C.soft, overflow: 'hidden' },
  pagerDots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderColor: C.lineSoft },
  dotPill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: R.pill, backgroundColor: C.soft },
  dotPillActive: { backgroundColor: C.mint },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: C.muted },
  dotActive: { backgroundColor: C.greenInk },
});
