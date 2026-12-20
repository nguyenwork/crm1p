// Tùy chọn Trường: thêm, sửa, xóa trường của app.
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { kindLabel, type CustomField } from '../../../../apps/custom';
import { useAppFields } from '../../../../apps/useAppFields';
import { FieldFormSheet } from '../../../../components/customforms';
import { ConfirmDialog, DetailHeader, Empty, Fab, Screen, T } from '../../../../components/ui';
import { useStore } from '../../../../data/store';
import { GUTTER } from '../../../../layout';
import { C, R } from '../../../../theme';
import { FieldRow, IconButton } from '../../../../components/fieldrow';

export default function FieldsOption() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin } = useStore();
  const app = useAppFields(id);
  const [draft, setDraft] = useState<{ field?: CustomField } | null>(null);
  const [removing, setRemoving] = useState<CustomField | null>(null);
  const back = `/settings/apps/${id}`;

  if (!isAdmin || !app.found) return <Screen><DetailHeader title="Trường" fallback={back} /><Empty text={isAdmin ? 'Không tìm thấy app.' : 'Chỉ quản trị viên mới được quản lý app.'} /></Screen>;
  // FieldFormSheet cần danh sách trường để kiểm tra trùng tên; với app hệ thống dùng một CustomApp giả chỉ mang danh sách trường.
  const formApp = app.custom ?? ({ id, name: app.title, type: 'record', icon: 'document', comments: false, active: true, sortFieldId: 'createdAt', sortOrder: 'desc', searchFieldIds: [], fields: app.all } as const);

  return (
    <Screen>
      <DetailHeader title={`Trường · ${app.title}`} fallback={back} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 130, gap: 8 }}>
        <T size={12.5} color={C.muted}>{app.all.length} trường. Trường hệ thống không xóa được nhưng đổi được nhãn và ẩn. Tên trường (API) dùng cho backend và workflow, không đổi được.</T>
        {[...app.pinned, ...app.movable].map((f) => (
          <FieldRow key={f.id} field={f} dim={f.hidden}
            subtitle={`${f.id} · ${kindLabel(f.kind)}${f.system ? ' · Hệ thống' : ''}${f.required ? ' · Bắt buộc' : ''}${f.auto ? ' · Tự điền' : ''}${f.hidden ? ' · Đang ẩn' : ''}`}
            actions={(
              <>
                <IconButton name="edit" label={`Sửa ${f.label}`} onPress={() => setDraft({ field: f })} />
                {!f.system && <IconButton name="close" danger label={`Xóa ${f.label}`} onPress={() => setRemoving(f)} />}
              </>
            )} />
        ))}
      </ScrollView>
      <Fab label="Thêm trường" onPress={() => setDraft({})} />
      <FieldFormSheet visible={draft !== null} app={formApp as never} field={draft?.field} canHide={!app.pinned.some((p) => p.id === draft?.field?.id)} onClose={() => setDraft(null)} onSave={app.saveField} />
      <ConfirmDialog visible={removing !== null} title={`Xóa trường ${removing?.label ?? ''}?`} message="Giá trị đã nhập ở trường này sẽ không còn hiển thị."
        onCancel={() => setRemoving(null)} onConfirm={() => { if (removing) app.removeField(removing); setRemoving(null); }} />
    </Screen>
  );
}
