import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { headerFieldIds, kindLabel, SORT_ORDERS, typeLabel, type CustomApp, type CustomField } from '../../../apps/custom';
import { APPS, type AppId } from '../../../apps/registry';
import { AppFormSheet, FieldFormSheet } from '../../../components/customforms';
import { Icon } from '../../../components/Icon';
import { Badge, BottomBar, Button, ConfirmDialog, DetailFieldTable, DetailHeader, Empty, OverflowDeleteMenu, Screen, T } from '../../../components/ui';
import { useStore } from '../../../data/store';
import { GUTTER } from '../../../layout';
import { C, R, tones } from '../../../theme';

function IconButton({ name, label, onPress, disabled, danger }: { name: 'edit' | 'close' | 'down' | 'up'; label: string; onPress: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} hitSlop={4} onPress={onPress}
      style={{ width: 32, height: 32, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: danger ? C.redSoft : C.soft, opacity: disabled ? 0.3 : 1 }}>
      <Icon name={name} size={15} color={danger ? C.red : C.sub} />
    </Pressable>
  );
}

function SystemApp({ id }: { id: AppId }) {
  const app = APPS[id];
  return (
    <Screen>
      <DetailHeader title={app.label} fallback="/settings/apps" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 28, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <T size={20} w={700} style={{ flex: 1 }}>{app.label}</T>
          <Badge label="Hệ thống" tone={tones.gray} />
        </View>
        <DetailFieldTable rows={[
          { key: 'type', label: 'Loại app', value: typeLabel(app.type), locked: true },
          { key: 'contact', label: 'Gọi / Email', value: app.contact ? 'Có' : 'Không', locked: true },
          { key: 'comments', label: 'Bình luận', value: app.comments ? 'Có' : 'Không', locked: true },
          { key: 'relations', label: 'Quan hệ', value: (app.relations ?? []).map((r) => APPS[r as AppId]?.label ?? r).join(', ') || '—', locked: true },
        ]} />
        <T size={12.5} color={C.muted} style={{ lineHeight: 18 }}>
          Trường của app hệ thống đang được khai báo trong code nên chưa chỉnh được ở đây. Việc thêm trường cho app hệ thống sẽ làm sau.
        </T>
      </ScrollView>
      <BottomBar><View style={{ flexDirection: 'row' }}><Button variant="primary" label={`Mở ${app.label}`} onPress={() => router.push(app.route as never)} /></View></BottomBar>
    </Screen>
  );
}

function CustomAppConfig({ app }: { app: CustomApp }) {
  const { updateCustomApp, deleteCustomApp } = useStore();
  const [editing, setEditing] = useState(false);
  const [fieldDraft, setFieldDraft] = useState<{ field?: CustomField } | null>(null);
  const [removing, setRemoving] = useState<CustomField | null>(null);

  const pinned = headerFieldIds(app.type);
  const pinnedFields = pinned.map((id) => app.fields.find((f) => f.id === id)).filter(Boolean) as CustomField[];
  const movable = app.fields.filter((f) => !pinned.includes(f.id));
  const labelOf = (id: string) => app.fields.find((f) => f.id === id)?.label ?? id;

  const move = (id: string, dir: -1 | 1) => {
    const i = movable.findIndex((f) => f.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= movable.length) return;
    const order = movable.map((f) => f.id);
    [order[i], order[j]] = [order[j], order[i]];
    const byId = new Map(app.fields.map((f) => [f.id, f]));
    updateCustomApp(app.id, { fields: [...pinnedFields, ...order.map((x) => byId.get(x)!)] });
  };
  const saveField = (field: CustomField) => {
    const exists = app.fields.some((f) => f.id === field.id);
    updateCustomApp(app.id, { fields: exists ? app.fields.map((f) => (f.id === field.id ? field : f)) : [...app.fields, field] });
  };
  const removeField = (field: CustomField) => {
    updateCustomApp(app.id, {
      fields: app.fields.filter((f) => f.id !== field.id),
      searchFieldIds: app.searchFieldIds.filter((x) => x !== field.id).length ? app.searchFieldIds.filter((x) => x !== field.id) : ['name'],
      sortFieldId: app.sortFieldId === field.id ? 'createdAt' : app.sortFieldId,
    });
  };

  return (
    <Screen>
      <DetailHeader title="Cấu hình app" fallback="/settings/apps" />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 28, gap: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: 40, height: 40, borderRadius: R.control, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={app.icon} size={20} color={C.ink} />
          </View>
          <T size={20} w={700} style={{ flex: 1 }} numberOfLines={1}>{app.name}</T>
          <Badge label={app.active ? 'Hoạt động' : 'Tạm dừng'} tone={app.active ? tones.green : tones.gray} />
          <OverflowDeleteMenu confirmTitle={`Xóa app ${app.name}?`} confirmMessage="Toàn bộ bản ghi của app cũng bị xóa và không thể hoàn tác. Nếu chỉ tạm ngưng dùng, hãy tắt Hoạt động."
            onDelete={() => { deleteCustomApp(app.id); router.dismissTo('/settings/apps'); }} />
        </View>
        <DetailFieldTable rows={[
          { key: 'type', label: 'Loại app', value: typeLabel(app.type), locked: true },
          { key: 'comments', label: 'Bình luận', value: app.comments ? 'Cho phép (có tab Hoạt động)' : 'Không' },
          { key: 'sort', label: 'Sắp xếp theo', value: labelOf(app.sortFieldId) },
          { key: 'order', label: 'Thứ tự', value: SORT_ORDERS.find((o) => o.key === app.sortOrder)!.label },
          { key: 'search', label: 'Trường lọc', value: app.searchFieldIds.map(labelOf).join(', ') },
        ]} />

        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <T size={13} w={600} color={C.sub}>Trường và layout chi tiết · {app.fields.length}</T>
          <Pressable accessibilityRole="button" onPress={() => setFieldDraft({})}
            style={{ height: 34, paddingHorizontal: 14, borderRadius: 999, backgroundColor: C.ink, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="plus" size={15} color={C.white} />
            <T size={12.5} w={600} color={C.white}>Thêm trường</T>
          </Pressable>
        </View>

        <View style={{ gap: 6 }}>
          <T size={12} color={C.muted}>Cố định ở khung đầu của màn chi tiết</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {pinnedFields.map((f) => (
              <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 30, borderRadius: 999, backgroundColor: C.soft }}>
                <Icon name="lock" size={12} color={C.muted} />
                <T size={12.5} w={600} color={C.sub}>{f.label}</T>
              </View>
            ))}
          </View>
        </View>

        <View style={{ gap: 8 }}>
          <T size={12} color={C.muted}>Khung trường (thứ tự từ trên xuống như ở màn chi tiết)</T>
          {movable.map((f, i) => (
            <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 12, paddingRight: 8, paddingVertical: 8, borderWidth: 1, borderColor: C.line, borderRadius: R.control, backgroundColor: C.white }}>
              <View style={{ flex: 1, gap: 3 }}>
                <T size={13.5} w={600} numberOfLines={1}>{f.label}</T>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                  <T size={12} color={C.muted}>{kindLabel(f.kind)}</T>
                  {f.system && <T size={12} color={C.muted}>· Mặc định</T>}
                  {f.auto && <T size={12} color={C.muted}>· Tự điền</T>}
                  {f.required && <T size={12} color={C.muted}>· Bắt buộc</T>}
                </View>
              </View>
              <IconButton name="up" label={`Đưa ${f.label} lên`} disabled={i === 0} onPress={() => move(f.id, -1)} />
              <IconButton name="down" label={`Đưa ${f.label} xuống`} disabled={i === movable.length - 1} onPress={() => move(f.id, 1)} />
              {!f.system && <IconButton name="edit" label={`Sửa ${f.label}`} onPress={() => setFieldDraft({ field: f })} />}
              {!f.system && <IconButton name="close" danger label={`Xóa ${f.label}`} onPress={() => setRemoving(f)} />}
            </View>
          ))}
        </View>
      </ScrollView>
      <BottomBar>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button label="Mở app" onPress={() => router.push(`/apps/${app.id}`)} />
          <Button variant="primary" label="Sửa" onPress={() => setEditing(true)} />
        </View>
      </BottomBar>
      <AppFormSheet visible={editing} app={app} onClose={() => setEditing(false)} />
      <FieldFormSheet visible={fieldDraft !== null} app={app} field={fieldDraft?.field} onClose={() => setFieldDraft(null)} onSave={saveField} />
      <ConfirmDialog visible={removing !== null} title={`Xóa trường ${removing?.label ?? ''}?`} message="Giá trị đã nhập ở trường này sẽ không còn hiển thị."
        onCancel={() => setRemoving(null)} onConfirm={() => { if (removing) removeField(removing); setRemoving(null); }} />
    </Screen>
  );
}

export default function AppConfig() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin, customApps } = useStore();
  if (!isAdmin) return <Screen><DetailHeader title="Cấu hình app" fallback="/settings/apps" /><Empty text="Chỉ quản trị viên mới được quản lý app." /></Screen>;
  if (id in APPS) return <SystemApp id={id as AppId} />;
  const app = customApps.find((a) => a.id === id);
  if (!app) return <Screen><DetailHeader title="Cấu hình app" fallback="/settings/apps" /><Empty text="Không tìm thấy app." /></Screen>;
  return <CustomAppConfig app={app} />;
}
