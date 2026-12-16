import { router, usePathname } from 'expo-router';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { C, R } from '../theme';
import { Icon, type IconName } from './Icon';
import { T } from './ui';

const items: { href: '/home' | '/customers' | '/cases'; icon: IconName; label: string }[] = [
  { href: '/home', icon: 'home', label: 'Trang chủ' },
  { href: '/customers', icon: 'users', label: 'Khách hàng' },
  { href: '/cases', icon: 'case', label: 'Case' },
];

export function BottomNav() {
  const path = usePathname();
  const { bottom } = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  const current = items.find((item) => path === item.href || path.startsWith(`${item.href}/`));
  const navigate = (href: '/home' | '/customers' | '/cases' | '/tasks' | '/users' | '/departments' | '/documents') => {
    setMenuOpen(false);
    router.replace(href);
  };
  return (
    <>
      <View style={[s.bar, { bottom: Math.max(bottom, 12) + 4 }]}>
        {items.map((item) => {
          const active = current?.href === item.href;
          return (
            <Pressable key={item.href} accessibilityRole="button" accessibilityLabel={item.label} onPress={() => router.replace(item.href)}
              style={[s.item, active && s.active]}>
              <Icon name={item.icon} size={20} color={active ? C.white : C.sub} />
              {active && <T size={11} w={600} color={C.white}>{item.label}</T>}
            </Pressable>
          );
        })}
        <Pressable accessibilityRole="button" accessibilityLabel="Mở danh sách module" onPress={() => setMenuOpen(true)}
          style={[s.item, !current && s.active]}>
          <Icon name="menu" size={20} color={!current ? C.white : C.sub} />
          {!current && <T size={11} w={600} color={C.white}>Khác</T>}
        </Pressable>
      </View>

      <Modal visible={menuOpen} transparent animationType="slide" onRequestClose={() => setMenuOpen(false)}>
        <View style={s.modalRoot}>
          <Pressable accessibilityRole="button" accessibilityLabel="Đóng danh sách module" onPress={() => setMenuOpen(false)} style={s.scrim} />
          <View style={[s.sheet, { paddingBottom: Math.max(bottom, 16) }]}>
            <View style={s.sheetHandle} />
            <View style={s.sheetHeader}>
              <T size={18} w={700}>Các module</T>
              <Pressable accessibilityRole="button" accessibilityLabel="Đóng" onPress={() => setMenuOpen(false)} style={s.closeButton}>
                <Icon name="close" size={17} color={C.sub} />
              </Pressable>
            </View>
            <ScrollView contentContainerStyle={{ gap: 18, paddingBottom: 8 }}>
              <View style={s.section}>
                <T size={11} w={700} color={C.muted}>QUẢN TRỊ VIÊN</T>
                <View style={s.moduleCard}>
                  <Icon name="shield" size={19} color={C.ink} />
                  <View style={{ flex: 1 }}>
                    <T size={13} w={600}>Quản trị viên</T>
                    <T size={11} color={C.muted}>Module quản trị sẽ được bổ sung sau</T>
                  </View>
                </View>
              </View>

              <View style={s.section}>
                <T size={11} w={700} color={C.muted}>CÁC MODULE HỆ THỐNG</T>
                <ModuleRow icon="users" label="Người dùng" onPress={() => navigate('/users')} />
                <ModuleRow icon="building" label="Bộ phận" onPress={() => navigate('/departments')} />
                <ModuleRow icon="home" label="Trang chủ" onPress={() => navigate('/home')} />
                <ModuleRow icon="users" label="Khách hàng" onPress={() => navigate('/customers')} />
                <ModuleRow icon="case" label="Case" onPress={() => navigate('/cases')} />
                <ModuleRow icon="task" label="Task" onPress={() => navigate('/tasks')} />
                <ModuleRow icon="document" label="Giấy tờ" onPress={() => navigate('/documents')} />
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </>
  );
}

function ModuleRow({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={s.moduleRow}>
      <Icon name={icon} size={18} color={C.sub} />
      <T size={13} w={500} style={{ flex: 1 }}>{label}</T>
      <Icon name="arrow" size={15} color={C.muted} />
    </Pressable>
  );
}

const s = StyleSheet.create({
  bar: { position: 'absolute', left: 12, right: 12, height: 56, padding: 6, borderRadius: R.nav, borderWidth: 1, borderColor: C.lineSoft, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', backgroundColor: C.white, shadowColor: C.ink, shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.1, shadowRadius: 14, elevation: 5, boxShadow: '0 5px 18px rgba(29,36,29,0.10)' },
  item: { height: 42, minWidth: 42, paddingHorizontal: 8, borderRadius: R.button, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  active: { backgroundColor: C.ink, paddingHorizontal: 12 },
  modalRoot: { flex: 1, justifyContent: 'flex-end' },
  scrim: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.32)' },
  sheet: { maxHeight: '78%', paddingHorizontal: 20, paddingTop: 10, borderTopLeftRadius: R.card, borderTopRightRadius: R.card, backgroundColor: C.white },
  sheetHandle: { width: 36, height: 4, alignSelf: 'center', marginBottom: 12, borderRadius: 2, backgroundColor: C.line },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  closeButton: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderRadius: R.button, backgroundColor: C.soft },
  section: { gap: 7 },
  moduleCard: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderWidth: 1, borderColor: C.line, borderRadius: R.card },
  moduleRow: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, borderRadius: R.control },
});
