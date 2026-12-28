import { GUTTER, HEADER_GUTTER, LABEL_COL } from '../layout';
import { router, type Href } from 'expo-router';
import { useEffect, useRef, useState, useSyncExternalStore, type ComponentProps, type ComponentRef, type ReactNode } from 'react';
import { Animated, KeyboardAvoidingView, useWindowDimensions, Easing, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps, type TextProps, type ViewStyle, type StyleProp } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ACTIVE_THEME, avatarTones, C, R, tones, type Tone } from '../theme';
import { ME, NOTIFICATIONS, type Activity } from '../data/mock';
import { Icon, type IconName } from './Icon';
import { useStore } from '../data/store';

const fonts = ACTIVE_THEME === 'classic'
  ? { 400: 'Inter_400Regular', 500: 'Inter_500Medium', 600: 'Inter_600SemiBold', 700: 'Inter_700Bold' }
  : { 400: 'BeVietnamPro_400Regular', 500: 'BeVietnamPro_500Medium', 600: 'BeVietnamPro_600SemiBold', 700: 'BeVietnamPro_700Bold' };
export type Weight = keyof typeof fonts;
export const font = (w: Weight = 400) => ({ fontFamily: fonts[w] });

// Web không có native driver của Animated; dùng JS driver để không bị cảnh báo.
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function T({ size = 14, w = 400, color = C.ink, style, ...rest }: TextProps & { size?: number; w?: Weight; color?: string }) {
  return <Text maxFontSizeMultiplier={1.3} {...rest} style={[font(w), { fontSize: size, color }, style]} />;
}

export function Screen({ children }: { children: ReactNode }) {
  return <SafeAreaView edges={['top']} style={s.screen}>{children}</SafeAreaView>;
}

export function usePressScale(to = 0.96) {
  const scale = useRef(new Animated.Value(1)).current;
  const go = (v: number) => Animated.timing(scale, { toValue: v, duration: 110, easing: Easing.out(Easing.quad), useNativeDriver: USE_NATIVE_DRIVER }).start();
  return { scale, onPressIn: () => go(to), onPressOut: () => go(1) };
}

export function RoundButton({ icon, label, onPress, filled, disabled }: { icon: IconName; label: string; onPress?: () => void; filled?: boolean; disabled?: boolean }) {
  const { scale, onPressIn, onPressOut } = usePressScale(0.92);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut} hitSlop={4}>
      <Animated.View style={[s.round, filled && { backgroundColor: C.mint, borderColor: C.mint }, disabled && { opacity: 0.45 }, { transform: [{ scale }] }]}>
        <Icon name={icon} color={filled ? C.greenInk : C.ink} size={19} />
      </Animated.View>
    </Pressable>
  );
}

export function ListHeader({ title, subtitle, addLabel, onAdd }: { title: string; subtitle: string; addLabel: string; onAdd?: () => void }) {
  return (
    <View style={[s.header, s.pinnedHeader]}>
      <RoundButton icon="back" label="Quay lại" onPress={() => goBack('/home')} />
      <View style={{ flex: 1 }}>
        <T size={16} w={600} numberOfLines={1}>{title}</T>
        <T size={12} color={C.muted} numberOfLines={1}>{subtitle}</T>
      </View>
      <HeaderActions showHome />
    </View>
  );
}

export function goBack(fallback: Href) {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

export function DetailHeader({ title, fallback }: { title: string; fallback: Href }) {
  return (
    <View style={[s.header, s.pinnedHeader]}>
      <RoundButton icon="back" label="Quay lại" onPress={() => goBack(fallback)} />
      <View style={{ flex: 1 }}>
        <T size={16} w={600} numberOfLines={1}>{title}</T>
      </View>
      <HeaderActions showHome />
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

function HeaderActions({ addLabel, onAdd, showHome }: { addLabel?: string; onAdd?: () => void; showHome?: boolean }) {
  const { notifRead, markNotifRead, currentUser, signOut } = useStore();
  const meName = currentUser?.name ?? ME;
  const notification = usePopover();
  const profile = usePopover();
  return (
    <>
      {addLabel && <RoundButton filled icon="plus" label={addLabel} onPress={onAdd} disabled={!onAdd} />}
      {showHome && <RoundButton icon="home" label="Về trang chủ" onPress={() => router.replace('/home')} />}
      <View ref={notification.ref} collapsable={false}>
        <Pressable accessibilityRole="button" accessibilityLabel="Thông báo" onPress={notification.open} style={s.round}>
          <Icon name="bell" size={18} />
          {!notifRead && <View style={s.notificationDot} />}
        </Pressable>
      </View>
      <View ref={profile.ref} collapsable={false}>
        <Pressable accessibilityRole="button" accessibilityLabel="Tài khoản người dùng" onPress={profile.open}
          style={[s.round, { backgroundColor: C.soft, borderColor: C.line }]}>
          <T size={12} w={700}>{meName.split(' ').map((part) => part[0]).slice(-2).join('')}</T>
        </Pressable>
      </View>
      <Popover top={notification.top} onClose={notification.close} width={320}>
        <View style={[s.between, { padding: 8 }]}>
          <T size={15} w={700}>Thông báo</T>
          <Pressable accessibilityRole="button" onPress={markNotifRead}>
            <T size={12} w={600} color={C.sub}>Đánh dấu đã đọc</T>
          </Pressable>
        </View>
        {NOTIFICATIONS.map((item) => (
          <View key={item.text} style={{ flexDirection: 'row', gap: 9, paddingVertical: 11, paddingHorizontal: 8, borderTopWidth: 1, borderColor: C.lineSoft }}>
            <View style={{ width: 7, height: 7, marginTop: 6, borderRadius: R.pill, backgroundColor: notifRead ? C.line : C.ink }} />
            <View style={{ flex: 1, gap: 5 }}>
              <T size={12} style={{ lineHeight: 18 }}>{item.text}</T>
              <T size={12} color={C.muted}>{item.time}</T>
            </View>
          </View>
        ))}
      </Popover>
      <Popover top={profile.top} onClose={profile.close} width={190}>
        <T size={12} w={600} color={C.muted} style={{ paddingHorizontal: 10, paddingVertical: 8 }}>{meName}</T>
        <View style={[s.accountMenuItem, { opacity: 0.6 }]}>
          <T size={12.5} color={C.muted}>Tùy chỉnh · Sắp ra mắt</T>
        </View>
        <Pressable accessibilityRole="button" onPress={() => { profile.close(); signOut(); router.replace('/'); }} style={s.accountMenuItem}>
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
  const color = active ? C.accentInk : C.sub;
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: active }} onPress={onPress}
      style={[s.chip, { backgroundColor: active ? C.accentSoft : C.white, borderWidth: 1, borderColor: active ? C.accent : C.lineSoft }]}>
      <T size={12.5} w={600} color={color}>{label}</T>
      {count !== undefined && <T size={12.5} w={600} color={color} style={{ opacity: 0.65 }}>{count}</T>}
    </Pressable>
  );
}

export function Badge({ label, tone }: { label: string; tone: Tone }) {
  return (
    <View style={[s.badge, { backgroundColor: tone.bg }]}>
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tone.fg }} />
      <T size={12} w={600} color={tone.fg}>{label}</T>
    </View>
  );
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle> }) {
  const { scale, onPressIn, onPressOut } = usePressScale(0.98);
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable disabled={!onPress} onPress={onPress}
      onPressIn={() => { setPressed(true); onPressIn(); }} onPressOut={() => { setPressed(false); onPressOut(); }}>
      <Animated.View style={[s.card, style, pressed && { backgroundColor: C.soft }, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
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
              <T size={12} color={C.muted}>{a.time}</T>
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
          <T size={12.5} color={C.muted} style={{ width: LABEL_COL }}>{r.label}</T>
          <T size={13.5} w={r.onPress ? 600 : 500} color={r.onPress ? C.green : C.ink} onPress={r.onPress} style={{ flex: 1 }}>{r.value}</T>
        </View>
      ))}
    </View>
  );
}

/**
 * Tab: tối đa 3 tab hiện cùng lúc trên điện thoại (mỗi tab = 1/3 chiều rộng khung).
 * Nhiều hơn 3 thì vuốt ngang để xem tiếp, không hiện thanh cuộn. Số đếm nhỏ hơn, trong ngoặc đơn.
 */
export function Tabs<K extends string>({ tabs, value, onChange }: { tabs: [K, string, number?][]; value: K; onChange: (k: K) => void }) {
  const [width, setWidth] = useState(0);
  // Hơn 3 tab: lộ một phần tab kế tiếp để người dùng biết có thể vuốt ngang.
  const visible = tabs.length > 3 ? 3.4 : tabs.length;
  const tabWidth = width ? Math.max(tabs.length > 3 ? 108 : 90, width / visible) : undefined;
  return (
    <View style={{ width: '100%', borderBottomWidth: 1, borderColor: C.lineSoft }} onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} scrollEnabled>
        {tabs.map(([k, label, count]) => (
          <Pressable key={k} accessibilityRole="tab" accessibilityState={{ selected: k === value }} onPress={() => onChange(k)}
            style={[s.tab, { flexGrow: 0, flexShrink: 0, flexBasis: 'auto', width: tabWidth ?? `${100 / Math.min(3, tabs.length)}%` }, k === value && { borderColor: C.accent }]}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
              <T size={13} w={600} color={k === value ? C.ink : C.muted} numberOfLines={1}>{label}</T>
              {count !== undefined && <T size={12} w={500} color={C.muted}>({count})</T>}
            </View>
          </Pressable>
        ))}
      </ScrollView>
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

/** Thanh bình luận kiêm nút Sửa ở đáy màn chi tiết: mặc định hiện Sửa, khi bấm nhập bình luận đổi thành Gửi. */
export function CommentOrEditBar({ onSend, onEdit, placeholder = 'Viết bình luận…' }: { onSend: (text: string) => void; onEdit: () => void; placeholder?: string }) {
  const [draft, setDraft] = useState('');
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const isCommentMode = focused || draft.trim().length > 0;

  const send = () => {
    if (!draft.trim()) return;
    onSend(draft.trim());
    setDraft('');
    setFocused(false);
    inputRef.current?.blur();
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
      <TextInput
        ref={inputRef}
        value={draft}
        onChangeText={setDraft}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        onSubmitEditing={send}
        placeholder={placeholder}
        placeholderTextColor={C.muted}
        style={[font(), s.comment, focused && { borderColor: C.green }]}
      />
      {isCommentMode ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Gửi bình luận"
          onPress={send}
          {...(Platform.OS === 'web' ? { onMouseDown: (e: { preventDefault: () => void }) => e.preventDefault() } : {})}
          style={{ height: 44, paddingHorizontal: 16, borderRadius: R.pill, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}
        >
          <Icon name="send" size={16} color={C.white} />
          <T size={13.5} w={600} color={C.white}>Gửi</T>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Sửa"
          onPress={onEdit}
          style={{ height: 44, paddingHorizontal: 16, borderRadius: R.pill, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}
        >
          <Icon name="edit" size={16} color={C.white} />
          <T size={13.5} w={600} color={C.white}>Sửa</T>
        </Pressable>
      )}
    </View>
  );
}

/** Nút 3 chấm ngang mở menu hành động ẩn (tạm thời chứa nút Xóa + hộp thoại xác nhận). */
export function OverflowDeleteMenu({ hidden, onDelete, confirmTitle, confirmMessage }: { hidden?: boolean; onDelete: () => void; confirmTitle: string; confirmMessage?: string }) {
  const menu = usePopover();
  const [asking, setAsking] = useState(false);
  if (hidden) return null;

  return (
    <>
      <View ref={menu.ref} collapsable={false}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Tùy chọn khác"
          onPress={menu.open}
          hitSlop={6}
          style={{ width: 34, height: 34, borderRadius: R.button, backgroundColor: C.soft, borderWidth: 1, borderColor: C.lineSoft, alignItems: 'center', justifyContent: 'center' }}
        >
          <Icon name="moreHorizontal" size={18} color={C.sub} />
        </Pressable>
      </View>
      <Popover top={menu.top} onClose={menu.close} width={160}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Xóa"
          onPress={() => {
            menu.close();
            setAsking(true);
          }}
          style={{ minHeight: 42, paddingHorizontal: 12, borderRadius: R.control, flexDirection: 'row', alignItems: 'center', gap: 8 }}
        >
          <T size={13.5} w={600} color={C.red}>Xóa</T>
        </Pressable>
      </Popover>
      <ConfirmDialog
        visible={asking}
        title={confirmTitle}
        message={confirmMessage}
        onCancel={() => setAsking(false)}
        onConfirm={() => {
          setAsking(false);
          onDelete();
        }}
      />
    </>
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
  const { width: screenWidth, height } = useWindowDimensions();
  const lastTop = useRef(0);
  if (top !== null) lastTop.current = top;
  const y = Math.min(top ?? lastTop.current, Math.max(12, height - 240));
  return (
    <Modal visible={top !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Pressable accessibilityLabel="Đóng" style={s.scrim} onPress={onClose} />
      <View style={[s.popover, { top: y, maxHeight: height - y - 20 }, width ? { width: Math.min(width, screenWidth - 28) } : { left: 20 }]}>
        {stickyHeader}
        <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: stickyHeader ? 380 : 460 }}>{children}</ScrollView>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: { flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: HEADER_GUTTER, paddingTop: 8 },
  pinnedHeader: {
    paddingBottom: 12,
    backgroundColor: 'rgba(247, 246, 243, 0.90)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(29, 36, 29, 0.08)',
    zIndex: 10,
    boxShadow: '0 4px 16px rgba(29, 36, 29, 0.05)',
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(12px)' } as object) : {}),
  },
  round: { width: 38, height: 38, borderRadius: R.button, borderWidth: 1, borderColor: C.line, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', shadowColor: C.ink, shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.05, shadowRadius: 6, elevation: 1, boxShadow: '0 2px 8px rgba(29,36,29,0.06)' },
  notificationDot: { position: 'absolute', top: 7, right: 7, width: 7, height: 7, borderRadius: R.pill, backgroundColor: C.ink },
  accountMenuItem: { minHeight: 40, justifyContent: 'center', paddingHorizontal: 10, borderRadius: R.control },
  search: { height: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 14, borderWidth: 1, borderColor: C.line, borderRadius: R.control, backgroundColor: C.white },
  searchInput: { flex: 1, fontSize: 14, color: C.ink, height: 46 },
  chip: { height: 32, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, borderRadius: R.pill },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 9, paddingVertical: 3, borderRadius: R.control },
  card: { padding: 14, borderWidth: 1, borderColor: C.lineSoft, borderRadius: R.card, backgroundColor: C.white, shadowColor: C.ink, shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.05, shadowRadius: 10, elevation: 1, boxShadow: '0 3px 12px rgba(29,36,29,0.05)' },
  between: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  table: { paddingHorizontal: 14, paddingVertical: 2, borderWidth: 1, borderColor: C.line, borderRadius: R.card },
  tableRow: { flexDirection: 'row', gap: 12, paddingVertical: 11 },
  tab: { flex: 1, height: 40, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: 'transparent' },
  comment: { flex: 1, minWidth: 0, height: 44, paddingHorizontal: 16, borderWidth: 1, borderColor: C.line, borderRadius: R.pill, fontSize: 14, color: C.ink },
  bottomBar: { paddingHorizontal: GUTTER, paddingTop: 12, borderTopWidth: 1, borderColor: C.lineSoft, backgroundColor: C.white },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.12)' },
  popover: { position: 'absolute', right: 14, padding: 8, borderWidth: 1, borderColor: C.lineSoft, borderRadius: R.card, backgroundColor: C.white, boxShadow: '0 10px 28px rgba(29,36,29,0.12)' },
});


// ---- Nút: 3 mức nhấn mạnh (chính / phụ / nguy hiểm) ----
export function Button({ label, onPress, variant = 'secondary', style }: { label: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'dangerOutline'; style?: StyleProp<ViewStyle> }) {
  const { scale, onPressIn, onPressOut } = usePressScale(0.97);
  // Viên thuốc; nút chính nền màu nhấn (accent), nút phụ viền mảnh.
  const look = {
    primary: { bg: C.accent, fg: C.white, border: C.accent },
    secondary: { bg: C.white, fg: C.ink, border: C.ink },
    danger: { bg: C.red, fg: '#FFFFFF', border: C.red },
    dangerOutline: { bg: C.white, fg: C.red, border: C.red },
  }[variant];
  return (
    <Pressable accessibilityRole="button" onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut} style={[{ flex: 1 }, style]}>
      <Animated.View style={{ height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 999, borderWidth: 1.5, backgroundColor: look.bg, borderColor: look.border, transform: [{ scale }] }}>
        <T size={14} w={600} color={look.fg}>{label}</T>
      </Animated.View>
    </Pressable>
  );
}

// ---- Nút sửa (chỉ icon) cạnh các trường quan hệ 1-n như Khách hàng, Case ----
export function RelationEditButton({ onPress, label = 'Sửa' }: { onPress: () => void; label?: string }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6}
      style={{ width: 30, height: 30, borderRadius: 10, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name="edit" size={14} color={C.ink} />
    </Pressable>
  );
}

// ---- Hàng nút Gọi / Email / ⋯ của màn chi tiết: Gọi & Email giãn đều, nút ⋯ giữ cỡ cũ ----
export function ContactButton({ icon, label, tone, onPress }: { icon: IconName; label: string; tone: { bg: string; fg: string }; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress}
      style={{ flex: 1, height: 34, borderRadius: 10, backgroundColor: tone.bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5 }}>
      <Icon name={icon} size={14} color={tone.fg} />
      <T size={12} w={600} color={tone.fg}>{label}</T>
    </Pressable>
  );
}
export function ActionRow({ phone, email, onCall, onEmail, menu }: {
  phone?: string; email?: string; onCall?: () => void; onEmail?: () => void;
  menu: ComponentProps<typeof OverflowDeleteMenu>;
}) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {Boolean(phone?.trim()) && onCall && <ContactButton icon="phone" label="Gọi" tone={tones.green} onPress={onCall} />}
      {Boolean(email?.trim()) && onEmail && <ContactButton icon="mail" label="Email" tone={tones.blue} onPress={onEmail} />}
      {!(phone?.trim() && onCall) && !(email?.trim() && onEmail) && <View style={{ flex: 1 }} />}
      <OverflowDeleteMenu {...menu} />
    </View>
  );
}

// ---- Nút nổi (hành động chính của màn danh sách), nằm trên thanh điều hướng, gần ngón cái ----
// Màn nào có nút nổi thì đăng ký ở đây để các thành phần nổi khác (bong bóng chat) tự xếp phía trên nút đó.
let fabCount = 0;
const fabListeners = new Set<() => void>();
const setFabCount = (n: number) => { fabCount = n; fabListeners.forEach((l) => l()); };
export function useHasFab() {
  return useSyncExternalStore((cb) => { fabListeners.add(cb); return () => { fabListeners.delete(cb); }; }, () => fabCount > 0, () => false);
}
export const FAB_SIZE = 56;

export function Fab({ label, onPress }: { label: string; onPress: () => void }) {
  const { bottom } = useSafeAreaInsets();
  useEffect(() => { setFabCount(fabCount + 1); return () => setFabCount(fabCount - 1); }, []);
  const { scale, onPressIn, onPressOut } = usePressScale(0.94);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} onPressIn={onPressIn} onPressOut={onPressOut}
      style={{ position: 'absolute', right: 20, bottom: Math.max(bottom, 12) + 4 + 56 + 14 }}>
      <Animated.View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, boxShadow: '0 6px 18px rgba(29,36,29,0.25)', elevation: 6, transform: [{ scale }] }}>
        <Icon name="plus" size={24} color={C.white} />
      </Animated.View>
    </Pressable>
  );
}

// ---- Skeleton khi đang tải ----
export function Skeleton({ height = 96, radius = R.card }: { height?: number; radius?: number }) {
  const o = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(o, { toValue: 1, duration: 800, useNativeDriver: USE_NATIVE_DRIVER }),
      Animated.timing(o, { toValue: 0.45, duration: 800, useNativeDriver: USE_NATIVE_DRIVER }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [o]);
  return <Animated.View accessibilityLabel="Đang tải" style={{ height, borderRadius: radius, backgroundColor: C.lineSoft, opacity: o }} />;
}
export function SkeletonList({ count = 5 }: { count?: number }) {
  return <View style={{ gap: 10 }}>{Array.from({ length: count }, (_, i) => <Skeleton key={i} />)}</View>;
}

// ---- Bottom sheet: nền tối mờ tại chỗ (fade), chỉ khung trắng trượt lên nhẹ nhàng ----
export function BottomSheet({ visible, onClose, children, maxHeight = '90%', padding = 20 }: { visible: boolean; onClose: () => void; children: ReactNode; maxHeight?: `${number}%`; padding?: number }) {
  const insets = useSafeAreaInsets();
  const y = useRef(new Animated.Value(600)).current;
  const fade = useRef(new Animated.Value(0)).current;
  const close = useRef(onClose);
  close.current = onClose;
  // Giữ Modal tới khi chạy xong hiệu ứng đóng: nền mờ dần, tờ giấy trượt xuống.
  const [mounted, setMounted] = useState(visible);

  useEffect(() => {
    if (visible) {
      setMounted(true);
      y.setValue(80);
      Animated.parallel([
        Animated.timing(y, { toValue: 0, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(fade, { toValue: 1, duration: 220, useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(y, { toValue: 600, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: USE_NATIVE_DRIVER }),
        Animated.timing(fade, { toValue: 0, duration: 200, useNativeDriver: USE_NATIVE_DRIVER }),
      ]).start(({ finished }) => { if (finished) setMounted(false); });
    }
  }, [visible, y, fade]);

  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
    onPanResponderMove: (_, g) => y.setValue(Math.max(0, g.dy)),
    onPanResponderRelease: (_, g) => {
      if (g.dy > 120 || g.vy > 0.9) {
        Animated.timing(y, { toValue: 600, duration: 160, useNativeDriver: USE_NATIVE_DRIVER }).start(() => { close.current(); });
      } else {
        Animated.spring(y, { toValue: 0, useNativeDriver: USE_NATIVE_DRIVER, bounciness: 4 }).start();
      }
    },
  })).current;
  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.32)', opacity: fade }]} />
        <Pressable accessibilityLabel="Đóng" style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View style={{ maxHeight, width: '100%', maxWidth: 720, alignSelf: 'center', backgroundColor: C.white, borderTopLeftRadius: 24, borderTopRightRadius: 24, transform: [{ translateY: y }] }}>
          <View {...pan.panHandlers} style={{ height: 28, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 40, height: 4, borderRadius: 2, backgroundColor: C.line }} />
          </View>
          <View style={{ padding, paddingBottom: Math.max(insets.bottom, padding), paddingTop: 0, flexShrink: 1 }}>{children}</View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

// ---- Hộp thoại chỉnh sửa 1 trường (nền tối mờ tại chỗ, khung trắng giữa màn hình) ----
export function EditDialog({ visible, title, onCancel, onSave, saveLabel = 'Lưu thay đổi', error, children }: {
  visible: boolean;
  title: string;
  onCancel: () => void;
  onSave: () => void;
  saveLabel?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel} statusBarTranslucent navigationBarTranslucent>
      <View style={{ flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.32)' }}>
        <Pressable accessibilityLabel="Đóng" style={StyleSheet.absoluteFill} onPress={onCancel} />
        <View style={{ width: '100%', maxWidth: 440, maxHeight: '84%', alignSelf: 'center', backgroundColor: C.white, borderRadius: 20, padding: 18, gap: 14, boxShadow: '0 14px 36px rgba(29,36,29,0.18)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <T size={17} w={700} style={{ flex: 1 }}>{title}</T>
            <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={onCancel} hitSlop={8}
              style={{ width: 32, height: 32, borderRadius: R.button, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="close" size={16} color={C.sub} />
            </Pressable>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
            {children}
            {error ? <T size={12.5} color={C.red}>{error}</T> : null}
          </ScrollView>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Button label="Hủy" onPress={onCancel} />
            <Button variant="primary" label={saveLabel} onPress={onSave} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ---- Bảng thông tin chi tiết: bấm vào giá trị để sửa (không có icon bút), trường khóa hiện icon khóa ----
export type DetailFieldItem = {
  key: string;
  label: string;
  value: string;
  editable?: boolean;
  locked?: boolean;
  onPress?: () => void;
  rightAction?: ReactNode;
};

export function DetailFieldTable({ rows }: { rows: DetailFieldItem[] }) {
  return (
    <View style={{ paddingHorizontal: 14, paddingVertical: 2, borderWidth: 1, borderColor: C.line, borderRadius: 16, backgroundColor: C.white }}>
      {rows.map((r, i) => {
        const interactive = Boolean(r.onPress);
        return (
          <View key={r.key} style={{ minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderTopWidth: i > 0 ? 1 : 0, borderColor: C.lineSoft }}>
            <T size={12.5} color={C.muted} style={{ width: LABEL_COL }}>{r.label}</T>
            {interactive ? (
              <Pressable accessibilityRole="button" accessibilityLabel={r.editable ? `Chỉnh sửa ${r.label}` : r.label} onPress={r.onPress}
                style={({ pressed }) => [{ flex: 1, paddingVertical: 2, borderRadius: 6 }, pressed && { backgroundColor: C.soft }]}>
                <T size={13.5} w={500} color={r.editable ? C.ink : C.green}>{r.value || '—'}</T>
              </Pressable>
            ) : (
              <T size={13.5} w={500} color={C.ink} style={{ flex: 1 }}>{r.value || '—'}</T>
            )}
            {r.rightAction}
            {r.locked && (
              <View accessibilityLabel={`${r.label} chỉ đọc`} style={{ width: 28, height: 28, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="lock" size={15} color={C.muted} />
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}


/** Khung "Thông tin hệ thống" dùng chung cho mọi app, gọn một khối nhỏ ở đầu màn chi tiết: Tạo (lúc, bởi) | Sửa (lúc, bởi). Chỉ đọc. */
export function AuditFrame({ createdAt, createdBy, updatedAt, updatedBy }: { createdAt?: string; createdBy?: string; updatedAt?: string; updatedBy?: string }) {
  const cell = (label: string, at?: string, by?: string, end?: boolean) => (
    <View style={{ flex: 1, minWidth: 0, gap: 1, alignItems: end ? 'flex-end' : 'flex-start' }}>
      <T size={10.5} w={600} color={C.muted} style={{ textTransform: 'uppercase', letterSpacing: 0.4 }}>{label}</T>
      <T size={12} w={600} numberOfLines={2} style={{textAlign:end?'right':'left'}}>{at || '—'}</T>
      <T size={11.5} color={C.sub} numberOfLines={1}>{by || '—'}</T>
    </View>
  );
  return (
    <View accessibilityLabel="Thông tin hệ thống" style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 12, backgroundColor: C.soft }}>
      {cell('Tạo', createdAt, createdBy)}
      <View style={{ width: 1, backgroundColor: C.line }} />
      {cell('Sửa lần cuối', updatedAt, updatedBy, true)}
    </View>
  );
}

// ---- Hộp thoại xác nhận (dùng cho xóa) ----
export function ConfirmDialog({ visible, title, message, confirmLabel = 'Xóa', onConfirm, onCancel }: { visible: boolean; title: string; message?: string; confirmLabel?: string; onConfirm: () => void; onCancel: () => void }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={{ flex: 1, justifyContent: 'center', paddingHorizontal: GUTTER, backgroundColor: 'rgba(0,0,0,0.35)' }}>
        <View style={{ backgroundColor: C.white, borderRadius: R.card, padding: 20, gap: 8 }}>
          <T size={16} w={700}>{title}</T>
          {message ? <T size={13.5} color={C.sub}>{message}</T> : null}
          <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
            <Button label="Hủy" onPress={onCancel} />
            <Button variant="danger" label={confirmLabel} onPress={onConfirm} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

// ---- Thanh hành động ghim đáy màn chi tiết: Sửa và Xóa là hai nút riêng ----
export function DetailActions({ onEdit, onDelete, confirmTitle, confirmMessage }: { onEdit: () => void; onDelete: () => void; confirmTitle: string; confirmMessage?: string }) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <BottomBar>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button variant="dangerOutline" label="Xóa" onPress={() => setAsking(true)} />
          <Button variant="primary" label="Sửa" onPress={onEdit} />
        </View>
      </BottomBar>
      <ConfirmDialog visible={asking} title={confirmTitle} message={confirmMessage}
        onCancel={() => setAsking(false)} onConfirm={() => { setAsking(false); onDelete(); }} />
    </>
  );
}
