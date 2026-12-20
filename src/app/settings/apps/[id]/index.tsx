// Màn tùy chọn của một app (giống Administrator → Entity Manager của EspoCRM): Thông tin chung, Trường, Layout.
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SORT_ORDERS, typeLabel } from '../../../../apps/custom';
import { APPS, type AppId } from '../../../../apps/registry';
import { useAppFields } from '../../../../apps/useAppFields';
import { AppFormSheet } from '../../../../components/customforms';
import { Icon, type IconName } from '../../../../components/Icon';
import { Badge, BottomBar, Button, Card, DetailFieldTable, DetailHeader, Empty, OverflowDeleteMenu, Screen, T } from '../../../../components/ui';
import { useStore } from '../../../../data/store';
import { GUTTER } from '../../../../layout';
import { C, R, tones } from '../../../../theme';

const SYSTEM_ICONS: Record<string, IconName> = { customers: 'users', users: 'users', cases: 'case', tasks: 'task', documents: 'document', departments: 'building' };

function OptionCard({ icon, title, description, onPress }: { icon: IconName; title: string; description: string; onPress: () => void }) {
  return (
    <Card onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <View style={{ width: 44, height: 44, borderRadius: R.control, backgroundColor: C.mintSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={22} color={C.ink} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <T w={600}>{title}</T>
        <T size={12.5} color={C.muted} style={{ lineHeight: 18 }}>{description}</T>
      </View>
      <Icon name="arrow" size={16} color={C.muted} />
    </Card>
  );
}

export default function AppOptions() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin, deleteCustomApp, relations } = useStore();
  const relationCount = relations.filter((r) => r.appA === id || r.appB === id).length;
  const fields = useAppFields(id);
  const [editing, setEditing] = useState(false);

  if (!isAdmin) return <Screen><DetailHeader title="Tùy chọn app" fallback="/settings/apps" /><Empty text="Chỉ quản trị viên mới được quản lý app." /></Screen>;
  if (!fields.found) return <Screen><DetailHeader title="Tùy chọn app" fallback="/settings/apps" /><Empty text="Không tìm thấy app." /></Screen>;

  const custom = fields.custom;
  const sys = !custom ? APPS[id as AppId] : undefined;
  const labelOf = (fid: string) => fields.all.find((f) => f.id === fid)?.label ?? fid;
  const extra = fields.all.filter((f) => !f.system).length;

  return (
    <Screen>
      <DetailHeader title="Tùy chọn app" fallback="/settings/apps" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 28, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 40, height: 40, borderRadius: R.control, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={custom?.icon ?? SYSTEM_ICONS[id] ?? 'document'} size={20} color={C.ink} />
          </View>
          <T size={20} w={700} style={{ flex: 1 }} numberOfLines={1}>{fields.title}</T>
          {custom ? <Badge label={custom.active ? 'Hoạt động' : 'Tạm dừng'} tone={custom.active ? tones.green : tones.gray} /> : <Badge label="Hệ thống" tone={tones.gray} />}
          {custom && (
            <OverflowDeleteMenu confirmTitle={`Xóa app ${custom.name}?`} confirmMessage="Toàn bộ bản ghi của app cũng bị xóa và không thể hoàn tác. Nếu chỉ tạm ngưng dùng, hãy tắt Hoạt động."
              onDelete={() => { deleteCustomApp(custom.id); router.dismissTo('/settings/apps'); }} />
          )}
        </View>

        <DetailFieldTable rows={custom ? [
          { key: 'type', label: 'Loại app', value: typeLabel(custom.type), locked: true },
          { key: 'comments', label: 'Bình luận', value: custom.comments ? 'Cho phép (có tab Hoạt động)' : 'Không' },
          { key: 'sort', label: 'Sắp xếp theo', value: labelOf(custom.sortFieldId) },
          { key: 'order', label: 'Thứ tự', value: SORT_ORDERS.find((o) => o.key === custom.sortOrder)!.label },
          { key: 'search', label: 'Trường lọc', value: custom.searchFieldIds.map(labelOf).join(', ') },
        ] : [
          { key: 'type', label: 'Loại app', value: typeLabel(sys!.type), locked: true },
          { key: 'contact', label: 'Gọi / Email', value: sys!.contact ? 'Có' : 'Không', locked: true },
          { key: 'comments', label: 'Bình luận', value: sys!.comments ? 'Có' : 'Không', locked: true },
        ]} />

        <T size={12} w={700} color={C.muted}>TÙY CHỈNH</T>
        <View style={{ gap: 10 }}>
          <OptionCard icon="document" title="Trường" description={`${fields.all.length} trường${extra ? ` (${extra} trường bổ sung)` : ''}. Thêm, sửa, xóa trường.`}
            onPress={() => router.push(`/settings/apps/${id}/fields`)} />
          <OptionCard icon="users" title="Quan hệ" description={`${relationCount} quan hệ với app khác (1-1, 1-n, n-1). Thêm, sửa, xóa quan hệ.`}
            onPress={() => router.push(`/settings/apps/${id}/relations`)} />
          <OptionCard icon="menu" title="Layout" description="Sắp xếp thứ tự các trường ở khung chi tiết của bản ghi."
            onPress={() => router.push(`/settings/apps/${id}/layout`)} />
        </View>
        {!custom && (
          <T size={12.5} color={C.muted} style={{ lineHeight: 18 }}>
            Trường hệ thống có sẵn không xóa được. Bạn có thể thêm trường bổ sung và đổi vị trí tất cả trường. Trường bổ sung của app hệ thống nhập ở màn chi tiết bản ghi.
          </T>
        )}
      </ScrollView>
      <BottomBar>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Mở app" onPress={() => router.push((custom ? `/apps/${custom.id}` : sys!.route) as never)} />
          {custom && <Button variant="primary" label="Sửa thông tin" onPress={() => setEditing(true)} />}
        </View>
      </BottomBar>
      {custom && <AppFormSheet visible={editing} app={custom} onClose={() => setEditing(false)} />}
    </Screen>
  );
}
