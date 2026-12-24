// Tùy chọn Layout: sắp xếp thứ tự các trường ở khung chi tiết của bản ghi.
import { useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { kindLabel } from '../../../../apps/custom';
import { useAppFields } from '../../../../apps/useAppFields';
import { Icon } from '../../../../components/Icon';
import { DetailHeader, Empty, Screen, T } from '../../../../components/ui';
import { FieldRow, IconButton } from '../../../../components/fieldrow';
import { useStore } from '../../../../data/store';
import { GUTTER } from '../../../../layout';
import { C } from '../../../../theme';

export default function LayoutOption() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { isAdmin } = useStore();
  const app = useAppFields(id);
  const back = `/settings/apps/${id}`;
  if (!isAdmin || !app.found) return <Screen><DetailHeader title="Layout" fallback={back} /><Empty text={isAdmin ? 'Không tìm thấy app.' : 'Chỉ quản trị viên mới được quản lý app.'} /></Screen>;

  return (
    <Screen>
      <DetailHeader title={`Layout · ${app.title}`} fallback={back} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 16, paddingBottom: 28, gap: 14 }}>
        {app.pinned.length > 0 && (
          <View style={{ gap: 6 }}>
            <T size={12} color={C.muted}>Cố định ở khung đầu của màn chi tiết</T>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {app.pinned.map((f) => (
                <View key={f.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, height: 30, borderRadius: 999, backgroundColor: C.soft }}>
                  <Icon name="lock" size={12} color={C.muted} />
                  <T size={12.5} w={600} color={C.sub}>{f.label}</T>
                </View>
              ))}
            </View>
          </View>
        )}
        <View style={{ gap: 8 }}>
          <T size={12} color={C.muted}>Khung trường: thứ tự từ trên xuống như ở màn chi tiết. Trường quan hệ có nhãn "Tab" cũng hiện thành tab, thứ tự tab theo thứ tự ở đây (sau các tab mặc định).</T>
          {app.movable.map((f, i) => (
            <FieldRow key={f.id} field={f} dim={f.hidden} subtitle={`${f.id} · ${kindLabel(f.kind)}${f.showTab ? ' · Tab' : ''}${f.hidden ? ' · Đang ẩn' : ''}`}
              actions={(
                <>
                  <IconButton name="up" label={`Đưa ${f.label} lên`} disabled={i === 0} onPress={() => app.move(f.id, -1)} />
                  <IconButton name="down" label={`Đưa ${f.label} xuống`} disabled={i === app.movable.length - 1} onPress={() => app.move(f.id, 1)} />
                </>
              )} />
          ))}
        </View>
      </ScrollView>
    </Screen>
  );
}
