import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { typeLabel } from '../../../apps/custom';
import { APPS } from '../../../apps/registry';
import { AppFormSheet } from '../../../components/customforms';
import { Icon, type IconName } from '../../../components/Icon';
import { Badge, Card, DetailHeader, Empty, Fab, Screen, T } from '../../../components/ui';
import { useStore } from '../../../data/store';
import { GUTTER } from '../../../layout';
import { C, R, tones } from '../../../theme';

const SYSTEM_ICONS: Record<string, IconName> = { customers: 'users', users: 'users', cases: 'case', tasks: 'task', documents: 'document', departments: 'building' };

function AppRow({ icon, name, meta, badges, onPress }: { icon: IconName; name: string; meta: string; badges?: React.ReactNode; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 }}>
      <View style={{ width: 40, height: 40, borderRadius: R.control, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={20} color={C.ink} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <T w={600} numberOfLines={1}>{name}</T>
        <T size={12.5} color={C.muted} numberOfLines={1}>{meta}</T>
      </View>
      {badges}
    </Card>
  );
}

export default function ManageApps() {
  const { isAdmin, customApps } = useStore();
  const [adding, setAdding] = useState(false);
  if (!isAdmin) return <Screen><DetailHeader title="Quản lý app" fallback="/settings" /><Empty text="Chỉ quản trị viên mới được quản lý app." /></Screen>;
  return (
    <Screen>
      <DetailHeader title="Quản lý app" fallback="/settings" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 130, gap: 10 }}>
        <T size={12} w={700} color={C.muted}>APP TÙY CHỈNH · {customApps.length}</T>
        {customApps.length === 0 && <Empty text="Chưa có app tùy chỉnh. Bấm + để tạo app đầu tiên." />}
        {customApps.map((a) => (
          <AppRow key={a.id} icon={a.icon} name={a.name} meta={`${typeLabel(a.type)} · ${a.fields.length} trường`}
            badges={<Badge label={a.active ? 'Hoạt động' : 'Tạm dừng'} tone={a.active ? tones.green : tones.gray} />}
            onPress={() => router.push(`/settings/apps/${a.id}`)} />
        ))}
        <T size={12} w={700} color={C.muted} style={{ marginTop: 8 }}>APP HỆ THỐNG · {Object.keys(APPS).length}</T>
        {Object.values(APPS).map((a) => (
          <AppRow key={a.id} icon={SYSTEM_ICONS[a.id] ?? 'document'} name={a.label} meta={`${typeLabel(a.type)} · cấu hình trong code`}
            badges={<Badge label="Hệ thống" tone={tones.gray} />} onPress={() => router.push(`/settings/apps/${a.id}`)} />
        ))}
      </ScrollView>
      <Fab label="Thêm app mới" onPress={() => setAdding(true)} />
      <AppFormSheet visible={adding} onClose={() => setAdding(false)} onSaved={(id) => router.push(`/settings/apps/${id}`)} />
    </Screen>
  );
}
