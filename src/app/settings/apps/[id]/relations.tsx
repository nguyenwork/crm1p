// Tùy chọn Quan hệ: thêm, sửa, xóa quan hệ 1-1, 1-n, n-1 giữa app này và app khác.
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ScrollView } from 'react-native';
import { relationLabel, type CustomRelation } from '../../../../apps/custom';
import { useAppDirectory } from '../../../../apps/recordOptions';
import { useFieldsOf } from '../../../../apps/useAppFields';
import { FieldRow, IconButton } from '../../../../components/fieldrow';
import { RelationFormSheet } from '../../../../components/relations';
import { ConfirmDialog, DetailHeader, Empty, Fab, Screen, T } from '../../../../components/ui';
import { useStore } from '../../../../data/store';
import { GUTTER } from '../../../../layout';
import { C } from '../../../../theme';

export default function RelationsOption() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin, relations, deleteRelation } = useStore();
  const { labelOf } = useAppDirectory();
  const fieldsOf = useFieldsOf();
  const [draft, setDraft] = useState<{ relation?: CustomRelation } | null>(null);
  const [removing, setRemoving] = useState<CustomRelation | null>(null);
  const back = `/settings/apps/${id}`;
  const mine = relations.filter((r) => r.appA === id || r.appB === id);

  if (!isAdmin) return <Screen><DetailHeader title="Quan hệ" fallback={back} /><Empty text="Chỉ quản trị viên mới được quản lý app." /></Screen>;

  return (
    <Screen>
      <DetailHeader title={`Quan hệ · ${labelOf(id)}`} fallback={back} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 130, gap: 8 }}>
        <T size={12.5} color={C.muted}>Quan hệ liên kết bản ghi của hai app. Mỗi quan hệ tạo một trường quan hệ ở cả hai bên, có thể ẩn hoặc đổi vị trí ở Layout.</T>
        {mine.length === 0 && <Empty text="Chưa có quan hệ nào. Bấm + để thêm." />}
        {mine.map((r) => {
          const side = r.appA === id ? 'a' : 'b';
          const here = fieldsOf(id).find((f) => f.relationId === r.id && f.side === side);
          const otherKey = side === 'a' ? r.appB : r.appA;
          return (
            <FieldRow key={r.id} field={{ id: r.id, label: here?.label ?? r.nameA, kind: 'relation' }}
              subtitle={`${labelOf(id)} ${relationLabel(r.type, side)} ${labelOf(otherKey)} · ${side === 'a' ? r.nameA : r.nameB}`}
              actions={(
                <>
                  <IconButton name="edit" label="Sửa quan hệ" onPress={() => setDraft({ relation: r })} />
                  <IconButton name="close" danger label="Xóa quan hệ" onPress={() => setRemoving(r)} />
                </>
              )} />
          );
        })}
      </ScrollView>
      <Fab label="Thêm quan hệ" onPress={() => setDraft({})} />
      <RelationFormSheet visible={draft !== null} appKey={id} relation={draft?.relation} fieldsOf={fieldsOf} onClose={() => setDraft(null)} />
      <ConfirmDialog visible={removing !== null} title="Xóa quan hệ?" message="Trường quan hệ ở cả hai app và mọi liên kết đã tạo sẽ bị xóa. Không thể hoàn tác."
        onCancel={() => setRemoving(null)} onConfirm={() => { if (removing) deleteRelation(removing.id); setRemoving(null); }} />
    </Screen>
  );
}
