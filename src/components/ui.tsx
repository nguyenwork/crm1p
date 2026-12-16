import { router, type Href } from 'expo-router';
import { useRef, useState, type ComponentRef, type ReactNode } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, useWindowDimensions, View, type TextInputProps, type TextProps, type ViewStyle, type StyleProp } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACTIVE_THEME, avatarTones, C, R, type Tone } from '../theme';
import { ME, NOTIFICATIONS, type Activity } from '../data/mock';
import { Icon, type IconName } from './Icon';
import { useStore } from '../data/store';

const fonts = ACTIVE_THEME === 'classic'
  ? { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold' }
  : { 400: 'BeVietnamPro_400Regular', 500: 'BeVietnamPro_500Medium', 600: 'BeVietnamPro_600SemiBold', 700: 'BeVietnamPro_700Bold' };
export type Weight = keyof typeof fonts;
export const font = (w: Weight = 400) => ({ fontFamily: fonts[w] });

export function T({ size = 14, w = 400, color = C.ink, style, ...rest }: TextProps & { size?: number; w?: Weight; color?: string }) {
  return <Text {...rest} style={[font(w), { fontSize: size, color }, style]} />;
}

export function Screen({ children }: { children: ReactNode }) {
  return <SafeAreaView edges={['top']} style={s.screen}>{children}</SafeAreaView>;
}

export function RoundButton({ icon, label, onPress, filled, disabled }: { icon: IconName; label: string; onPress?: () => void; filled?: boolean; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} style={[s.round, filled && { backgroundColor: C.mint, borderColor: C.mint }, disabled && { opacity: 0.45 }]}>
      <Icon name={icon} color={filled ? C.greenInk : C.ink} size={19} />
    </Pressable>
  );
}

export function ListHeader({ title, subtitle, addLabel, onAdd }: { title: string; subtitle: string; addLabel: string; onAdd?: () => void }) {
  return (
    <View style={s.header}>
      <RoundButton icon="back" label="Quay lại" onPress={() => goBack('/home')} />
      <View style={{ flex: 1 }}>
        <T size={16} w={600} numberOfLines={1}>{title}</T>
        <T size={11.5} color={C.muted} numberOfLines={1}>{subtitle}</T>
      </View>
      <RoundButton filled icon="plus" label={addLabel} onPress={onAdd} disabled={!onAdd} />
      <HeaderActions />
    </View>
  );
}

export function goBack(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function DetailHeader({ title, fallback }: { title: string; fallback: Href }) {
  return (
    <View style={s.header}>
      <RoundButton icon="back" label="Quay lại" onPress={() => goBack(fallback)} />
      <View style={{ flex: 1 }}>
        <T size={16} w={600} numberOfLines={1}>{title}</T>
      </View>
      <RoundButton filled icon="plus" label="Tạo bản ghi" disabled />
      <HeaderActions />
    </View>
  );
}

export function HomeHeader() {
  return (
    <View style={s.header}>
      <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7 }}>
        <T size={26} w={700} style={{ letterSpacing: -1 }}>1P</T>
        <T size={12} w={700} color={C.muted}>CRM</T>
      </View>
      <HeaderActions />
    </View>
  );
}

function HeaderActions({ addLabel, onAdd }: { addLabel?: string; onAdd?: () => void }) {
  const { notifRead, markNotifRead } = useStore();
  const notification = usePopover();
  const profile = usePopover();
  return (
    <>
      {addLabel && <RoundButton filled icon="plus" label={addLabel} onPress={onAdd} disabled={!onAdd} />}
      <View ref={notification.ref} collapsable={false}>
        <Pressable accessibilityRole="button" accessibilityLabel="Thông báo" onPress={notification.open} style={s.round}>
          <Icon name="bell" size={18} />
          {!notifRead && <View style={s.notificationDot} />}
        </Pressable>
      </View>
      <View ref={profile.ref} collapsable={false}>
        <Pressable accessibilityRole="button" accessibilityLabel="Tài khoản người dùng" onPress={profile.open}
          style={[s.round, { backgroundColor: C.soft, borderColor: C.line }]}>
          <T size={12} w={700}>{ME.split(' ').map((part) => part[0]).slice(-2).join('')}</T>
        </Pressable>
      </View>
      <Popover top={notification.top} onClose={notification.close} width={320}>
        <View style={[s.between, { padding: 8 }]}>
          <T size={15} w={700}>Thông báo</T>
          <Pressable accessibilityRole="button" onPress={markNotifRead}>
            <T size={11.5} w={600} color={C.sub}>Đánh dấu đã đọc</T>
          </Pressable>
        </View>
        {NOTIFICATIONS.map((item) => (
          <View key={item.text} style={{ flexDirection: 'row', gap: 9, paddingVertical: 11, paddingHorizontal: 8, borderTopWidth: 1, borderColor: C.lineSoft }}>
            <View style={{ width: 7, height: 7, marginTop: 6, borderRadius: R.pill, backgroundColor: notifRead ? C.line : C.ink }} />
            <View style={{ flex: 1, gap: 5 }}>
              <T size={12} style={{ lineHeight: 18 }}>{item.text}</T>
              <T size={10.5} color={C.muted}>{item.time}</T>
            </View>
          </View>
        ))}
      </Popover>
      <Popover top={profile.top} onClose={profile.close} width={190}>
        <T size={11} w={600} color={C.muted} style={{ paddingHorizontal: 10, paddingVertical: 8 }}>{ME}</T>
        <View style={[s.accountMenuItem, { opacity: 0.6 }]}>
          <T size={12.5} color={C.muted}>Tùy chỉnh · Sắp ra mắt</T>
        </View>
        <Pressable accessibilityRole="button" onPress={() => { profile.close(); router.replace('/'); }} style={s.accountMenuItem}>
          <T size={12.5} w={600}>Đăng xuất</T>
        </Pressable>
      </Popover>
    </>
  );
}

export function SearchBox(props: TextInputProps) {
  return (
    <View style={s.search}>
      <Icon name="search" size={18} color={C.muted} />
      <TextInput placeholderTextColor={C.muted} {...props} style={[font(), s.searchInput]} />
    </View>
  );
}

export function Chip({ label, count, active, onPress }: { label: string; count?: number; active: boolean; onPress: () => void }) {
  const color = active ? C.greenInk : C.sub;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.chip, { backgroundColor: active ? C.mint : C.soft }]}>
      <T size={12.5} w={600} color={color}>{label}</T>
      {count !== undefined && <T size={12.5} w={600} color={color} style={{ opacity: 0.65 }}>{count}</T>}
    </Pressable>
  );
}

export function Badge({ label, tone }: { label: string; tone: Tone }) {
  return (
    <View style={[s.badge, { backgroundColor: tone.bg }]}>
      <T size={11} w={600} color={tone.fg}>{label}</T>
    </View>
  );
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable disabled={!onPress} onPress={onPress} style={({ pressed }) => [s.card, style, pressed && { backgroundColor: C.soft }]}>
      {children}
    </Pressable>
  );
}

export function Empty({ text }: { text: string }) {
  return <T color={C.muted} style={{ textAlign: 'center', paddingVertical: 48 }}>{text}</T>;
}

export const initials = (name: string) => {
  if (name === 'System') return 'SY';
  if (name.startsWith('Khách hàng ')) return 'KH' + name.split(' ').pop();
  if (name === 'Trần Hải Nguyên') return 'Ng';
  return name.split(' ').slice(-2).map((w) => w[0]).join('').toUpperCase();
};

export function Avatar({ text, tone, size }: { text: string; tone: Tone; size: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tone.bg, alignItems: 'center', justifyContent: 'center' }}>
      <T size={Math.round(size / 3)} w={700} color={tone.fg}>{text}</T>
    </View>
  );
}

export function ActivityList({ items }: { items: Activity[] }) {
  if (items.length === 0) return <Empty text="Chưa có hoạt động." />;
  return (
    <View style={{ gap: 16 }}>
      {items.map((a, i) => (
        <View key={i} style={{ flexDirection: 'row', gap: 10 }}>
          <Avatar text={initials(a.name)} tone={avatarTones[i % 4]} size={32} />
          <View style={{ flex: 1 }}>
            <View style={s.between}>
              <T size={13} w={600}>{a.name}</T>
              <T size={11.5} color={C.muted}>{a.time}</T>
            </View>
            <T size={13} color={C.sub} style={{ lineHeight: 19, marginTop: 2 }}>{a.text}</T>
          </View>
        </View>
      ))}
    </View>
  );
}

export function InfoTable({ rows }: { rows: { label: string; value: string; onPress?: () => void }[] }) {
  return (
    <View style={s.table}>
      {rows.map((r, i) => (
        <View key={r.label} style={[s.tableRow, i > 0 && { borderTopWidth: 1, borderColor: C.lineSoft }]}>
          <T size={12.5} color={C.muted} style={{ width: 104 }}>{r.label}</T>
          <T size={13.5} w={r.onPress ? 600 : 500} color={r.onPress ? C.green : C.ink} onPress={r.onPress} style={{ flex: 1 }}>{r.value}</T>
        </View>
      ))}
    </View>
  );
}

export function Tabs<K extends string>({ tabs, value, onChange, scrollable = false }: { tabs: [K, string][]; value: K; onChange: (k: K) => void; scrollable?: boolean }) {
  const { width: screenWidth } = useWindowDimensions();
  const scrollTabWidth = Math.max(96, (screenWidth - 40) / 3);
  const items = tabs.map(([k, label]) => (
    <Pressable key={k} accessibilityRole="tab" onPress={() => onChange(k)}
      style={[s.tab, scrollable && { flex: 0, width: scrollTabWidth, minWidth: scrollTabWidth }, k === value && { borderColor: C.green }]}>
      <T size={13} w={600} color={k === value ? C.ink : C.muted} numberOfLines={1}>{label}</T>
    </Pressable>
  ));
  return (
    <View style={{ width: '100%', borderBottomWidth: 1, borderColor: C.lineSoft }}>
      {scrollable
        ? <ScrollView horizontal style={{ width: '100%', height: 40 }} showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ flexDirection: 'row', width: scrollTabWidth * tabs.length }}>{items}</ScrollView>
        : <View style={{ flexDirection: 'row' }}>{items}</View>}
    </View>
  );
}

export function CommentInput({ onSend }: { onSend: (text: string) => void }) {
  const [draft, setDraft] = useState('');
  const send = () => {
    if (!draft.trim()) return;
    onSend(draft.trim());
    setDraft('');
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={send} placeholder="Viết bình luận…" placeholderTextColor={C.muted} style={[font(), s.comment]} />
      <RoundButton filled icon="send" label="Gửi bình luận" onPress={send} />
    </View>
  );
}

/** Thanh cố định dưới đáy màn hình chi tiết. */
export function BottomBar({ children }: { children: ReactNode }) {
  const { bottom } = useSafeAreaInsets();
  return <View style={[s.bottomBar, { paddingBottom: Math.max(bottom, 16) }]}>{children}</View>;
}

/** Hộp thả xuống đặt ngay dưới một nút: gắn `ref` vào nút rồi gọi `open()`. */
export function usePopover() {
  const ref = useRef<ComponentRef<typeof View>>(null);
  const [top, setTop] = useState<number | null>(null);
  return {
    ref,
    top,
    open: () => ref.current?.measureInWindow((_x, y, _w, h) => setTop(y + h + 6)),
    close: () => setTop(null),
  };
}

export function Popover({ top, onClose, children, width, stickyHeader }: { top: number | null; onClose: () => void; children: ReactNode; width?: number; stickyHeader?: ReactNode }) {
  const lastTop = useRef(0);
  if (top !== null) lastTop.current = top;
  return (
    <Modal visible={top !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable accessibilityLabel="Đóng" style={s.scrim} onPress={onClose} />
      <View style={[s.popover, { top: top ?? lastTop.current }, width ? { width } : { left: 20 }]}>
        {stickyHeader}
        <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: stickyHeader ? 380 : 460 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 14, paddingTop: 8 },
  round: { width: 38, height: 38, borderRadius: R.button, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', shadowColor: C.ink, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 1, boxShadow: '0 2px 8px rgba(29,36,29,0.06)' },
  notificationDot: { position: 'absolute', top: 7, right: 7, width: 7, height: 7, borderRadius: R.pill, backgroundColor: C.ink },
  accountMenuItem: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 10, borderRadius: R.control },
  search: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: C.line, borderRadius: R.control, backgroundColor: C.white },
  searchInput: { flex: 1, fontSize: 14, color: C.ink, height: 46 },
  chip: { height: 32, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, borderRadius: R.pill },
  badge: { paddingHorizontal: 9, paddingVertical: 3, borderRadius: R.control },
  card: { padding: 14, borderWidth: 1, borderColor: C.lineSoft, borderRadius: R.card, backgroundColor: C.white, shadowColor: C.ink, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 1, boxShadow: '0 3px 12px rgba(29,36,29,0.05)' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  table: { paddingHorizontal: 14, paddingVertical: 2, borderWidth: 1, borderColor: C.line, borderRadius: R.card },
  tableRow: { flexDirection: 'row', gap: 12, paddingVertical: 11 },
  tab: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: 'transparent' },
  comment: { flex: 1, height: 44, paddingHorizontal: 16, borderWidth: 1, borderColor: C.line, borderRadius: R.pill, fontSize: 14, color: C.ink },
  bottomBar: { paddingHorizontal: 20, paddingTop: 12, borderTopWidth: 1, borderColor: C.lineSoft, backgroundColor: C.white },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.12)' },
  popover: { position: 'absolute', right: 14, padding: 8, borderWidth: 1, borderColor: C.lineSoft, borderRadius: R.card, backgroundColor: C.white, boxShadow: '0 10px 28px rgba(29,36,29,0.12)' },
});
