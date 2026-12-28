import { router, usePathname } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Animated, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R } from '../theme';
import { Icon, type IconName } from './Icon';
import { T } from './ui';
import { useStore } from '../data/store';

export const TOP_NAV_ROUTES = ['/home', '/customers', '/cases', '/chat', '/calls', '/tasks', '/users', '/departments', '/documents', '/transactions', '/settings'] as const;

const items: { href: '/home' | '/customers' | '/cases'; icon: IconName; label: string }[] = [
  { href: '/home', icon: 'home', label: 'Trang chủ' },
  { href: '/customers', icon: 'users', label: 'Khách hàng' },
  { href: '/cases', icon: 'case', label: 'Case' },
];

type TabKey = '/home' | '/customers' | '/cases' | 'more';
type LayoutRect = { x: number; width: number };

// Web không có native driver của Animated; dùng JS driver để không bị cảnh báo.
const USE_NATIVE_DRIVER = Platform.OS !== 'web';

export function BottomNav() {
  const path = usePathname();
  const { bottom } = useSafeAreaInsets();
  const { isAdmin, customApps } = useStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [hoveredKey, setHoveredKey] = useState<TabKey | null>(null);
  const [rects, setRects] = useState<Partial<Record<TabKey, LayoutRect>>>({});

  const current = items.find((item) => path === item.href || path.startsWith(`${item.href}/`));
  const activeKey: TabKey = current ? current.href : 'more';
  const cursorKey: TabKey = menuOpen ? 'more' : (hoveredKey ?? activeKey);

  const cursorX = useRef(new Animated.Value(0)).current;
  const cursorW = useRef(new Animated.Value(0)).current;
  const cursorOpacity = useRef(new Animated.Value(0)).current;
  const hasMeasured = useRef(false);
  const menuAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const target = rects[cursorKey];
    if (!target) return;
    if (!hasMeasured.current) {
      hasMeasured.current = true;
      cursorX.setValue(target.x);
      cursorW.setValue(target.width);
      Animated.timing(cursorOpacity, { toValue: 1, duration: 160, useNativeDriver: false }).start();
    } else {
      Animated.parallel([
        Animated.spring(cursorX, { toValue: target.x, tension: 260, friction: 24, useNativeDriver: false }),
        Animated.spring(cursorW, { toValue: target.width, tension: 260, friction: 24, useNativeDriver: false }),
        Animated.timing(cursorOpacity, { toValue: 1, duration: 120, useNativeDriver: false }),
      ]).start();
    }
  }, [cursorKey, rects, cursorX, cursorW, cursorOpacity]);

  useEffect(() => {
    if (menuOpen) {
      menuAnim.setValue(0);
      Animated.spring(menuAnim, { toValue: 1, tension: 240, friction: 22, useNativeDriver: USE_NATIVE_DRIVER }).start();
    }
  }, [menuOpen, menuAnim]);

  const recordLayout = (key: TabKey, x: number, width: number) => {
    setRects((prev) => {
      const existing = prev[key];
      if (existing && Math.abs(existing.x - x) < 0.5 && Math.abs(existing.width - width) < 0.5) return prev;
      return { ...prev, [key]: { x, width } };
    });
  };

  const navigate = (href: string) => {
    setMenuOpen(false);
    if (path !== href) router.replace(href as never);
  };

  const barBottom = Math.max(bottom, 12) + 4;

  return (
    <>
      <View pointerEvents="box-none" style={[s.barWrapper, { bottom: barBottom }]}>
        <View
          style={s.bar}
          {...(Platform.OS === 'web' ? { onMouseLeave: () => setHoveredKey(null) } : {})}
        >
          <Animated.View
            pointerEvents="none"
            style={[
              s.cursor,
              {
                opacity: cursorOpacity,
                left: cursorX,
                width: cursorW,
              },
            ]}
          />
          {items.map((item) => {
            const highlighted = cursorKey === item.href;
            return (
              <SlideTab
                key={item.href}
                icon={item.icon}
                label={item.label}
                active={activeKey === item.href}
                highlighted={highlighted}
                onHoverIn={() => setHoveredKey(item.href)}
                onLayout={(x, width) => recordLayout(item.href, x, width)}
                onPress={() => {
                  if (path !== item.href) router.replace(item.href);
                }}
              />
            );
          })}
          <SlideTab
            icon="menu"
            label="Khác"
            accessibilityLabel="Mở danh sách module"
            active={activeKey === 'more'}
            highlighted={cursorKey === 'more'}
            onHoverIn={() => setHoveredKey('more')}
            onLayout={(x, width) => recordLayout('more', x, width)}
            onPress={() => setMenuOpen(true)}
          />
        </View>
      </View>

      <Modal visible={menuOpen} transparent animationType="fade" onRequestClose={() => setMenuOpen(false)} statusBarTranslucent navigationBarTranslucent>
        <View style={s.modalRoot}>
          <Pressable accessibilityRole="button" accessibilityLabel="Đóng danh sách module" onPress={() => setMenuOpen(false)} style={s.scrim} />
          <Animated.View
            style={[
              s.menuCard,
              {
                bottom: barBottom + 54 + 10,
                opacity: menuAnim,
                transform: [
                  { translateY: menuAnim.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) },
                  { scale: menuAnim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) },
                ],
              },
            ]}
          >
            <View style={s.sheetHeader}>
              <T size={16} w={700}>Các module</T>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={() => setMenuOpen(false)} style={s.closeButton}>
                <Icon name="close" size={16} color={C.sub} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 4 }}>
              {isAdmin && (
                <View style={s.section}>
                  <T size={11.5} w={700} color={C.muted}>QUẢN TRỊ VIÊN</T>
                  <ModuleRow icon="shield" label="Cài đặt" active={path.startsWith('/settings')} onPress={() => navigate('/settings')} />
                </View>
              )}

              <View style={s.section}>
                <T size={11.5} w={700} color={C.muted}>CÁC MODULE HỆ THỐNG</T>
                <ModuleRow icon="users" label="Người dùng" active={path === '/users'} onPress={() => navigate('/users')} />
                <ModuleRow icon="building" label="Bộ phận" active={path === '/departments'} onPress={() => navigate('/departments')} />
                <ModuleRow icon="home" label="Trang chủ" active={path === '/home'} onPress={() => navigate('/home')} />
                <ModuleRow icon="users" label="Khách hàng" active={path === '/customers'} onPress={() => navigate('/customers')} />
                <ModuleRow icon="case" label="Case" active={path === '/cases'} onPress={() => navigate('/cases')} />
                <ModuleRow icon="document" label="Giao dịch" active={path==='/transactions'} onPress={()=>navigate('/transactions')} />
                <ModuleRow icon="task" label="Task" active={path === '/tasks'} onPress={() => navigate('/tasks')} />
                <ModuleRow icon="phone" label="Cuộc gọi" active={path.startsWith('/calls')} onPress={() => navigate('/calls')} />
                <ModuleRow icon="chat" label="Chat" active={path.startsWith('/chat')} onPress={() => navigate('/chat')} />
                <ModuleRow icon="document" label="Giấy tờ" active={path === '/documents'} onPress={() => navigate('/documents')} />
              </View>

              {customApps.some((a) => a.active) && (
                <View style={s.section}>
                  <T size={11.5} w={700} color={C.muted}>APP TÙY CHỈNH</T>
                  {customApps.filter((a) => a.active).map((a) => (
                    <ModuleRow key={a.id} icon={a.icon} label={a.name} active={path === `/apps/${a.id}`} onPress={() => navigate(`/apps/${a.id}`)} />
                  ))}
                </View>
              )}
            </ScrollView>
          </Animated.View>
        </View>
      </Modal>
    </>
  );
}

function SlideTab({ icon, label, accessibilityLabel, active, highlighted, onHoverIn, onPress, onLayout }: {
  icon: IconName;
  label: string;
  accessibilityLabel?: string;
  active: boolean;
  highlighted: boolean;
  onHoverIn: () => void;
  onPress: () => void;
  onLayout: (x: number, width: number) => void;
}) {
  const compact = useWindowDimensions().width < 390;
  const scale = useRef(new Animated.Value(1)).current;
  const pressIn = () => Animated.spring(scale, { toValue: 0.94, tension: 300, friction: 18, useNativeDriver: USE_NATIVE_DRIVER }).start();
  const pressOut = () => Animated.spring(scale, { toValue: 1, tension: 260, friction: 16, useNativeDriver: USE_NATIVE_DRIVER }).start();
  const fg = highlighted ? C.white : C.ink;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ selected: active }}
      onPress={onPress}
      onPressIn={pressIn}
      onPressOut={pressOut}
      onHoverIn={onHoverIn}
      onLayout={(e) => onLayout(e.nativeEvent.layout.x, e.nativeEvent.layout.width)}
      style={[s.tab, compact && { paddingHorizontal: 5, height: 48, flex: 1 }]}
    >
      <Animated.View style={[s.tabInner, compact && { flexDirection: 'column', gap: 2 }, { transform: [{ scale }] }]}>
        <Icon name={icon} size={16} color={fg} />
        <T size={compact ? 10.5 : 11.5} adjustsFontSizeToFit w={highlighted || active ? 700 : 500} color={fg} numberOfLines={1}>
          {label}
        </T>
      </Animated.View>
    </Pressable>
  );
}

function ModuleRow({ icon, label, active, onPress }: { icon: IconName; label: string; active?: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={[s.moduleRow, active && { backgroundColor: C.mintSoft }]}>
      <Icon name={icon} size={18} color={active ? C.greenDark : C.sub} />
      <T size={13} w={active ? 700 : 500} color={active ? C.greenDark : C.ink} style={{ flex: 1 }}>{label}</T>
      <Icon name="arrow" size={15} color={active ? C.greenDark : C.muted} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  barWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  bar: {
    position: 'relative',
    width: '94%',
    maxWidth: 392,
    justifyContent: 'space-evenly',
    padding: 4,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: C.ink,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: C.white,
    shadowColor: C.ink,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.14,
    shadowRadius: 16,
    elevation: 6,
    boxShadow: '0 8px 24px rgba(29,36,29,0.14)',
  },
  cursor: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    zIndex: 0,
    borderRadius: 999,
    backgroundColor: C.ink,
  },
  tab: {
    zIndex: 10,
    height: 40,
    paddingHorizontal: 9,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
  },
  modalRoot: { flex: 1 },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.28)' },
  menuCard: {
    position: 'absolute',
    right: 14,
    width: 300,
    maxWidth: '90%',
    maxHeight: '72%',
    padding: 16,
    borderWidth: 1,
    borderColor: C.lineSoft,
    borderRadius: R.card,
    backgroundColor: C.white,
    boxShadow: '0 12px 32px rgba(29,36,29,0.18)',
  },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 },
  closeButton: { width: 32, height: 32, alignItems: 'center', justifyContent: 'center', borderRadius: R.button, backgroundColor: C.soft },
  section: { gap: 6 },
  moduleCard: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 8, borderWidth: 1, borderColor: C.lineSoft, borderRadius: R.control, backgroundColor: C.soft },
  moduleRow: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderRadius: R.control },
});
