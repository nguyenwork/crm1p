import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { Icon, type IconName } from '../../components/Icon';
import { Card, Empty, ListHeader, Screen, T } from '../../components/ui';
import { useStore } from '../../data/store';
import { GUTTER } from '../../layout';
import { C, R } from '../../theme';

// Các chức năng tùy chỉnh hệ thống. Thêm chức năng mới = thêm một dòng vào mảng này.
const SETTINGS: { icon: IconName; title: string; description: string; href: '/settings/apps' }[] = [
  { icon: 'case', title: 'Quản lý app', description: 'Tùy chỉnh các app đã có, tạo app mới, thêm trường và sắp xếp layout chi tiết.', href: '/settings/apps' },
];

export default function Settings() {
  const { isAdmin } = useStore();
  return (
    <Screen>
      <ListHeader title="Cài đặt" subtitle="Tùy chỉnh hệ thống crm1p" addLabel="" />
      {!isAdmin ? <Empty text="Chỉ quản trị viên mới được mở Cài đặt." /> : (
        <ScrollView contentContainerStyle={{ paddingHorizontal: GUTTER, paddingTop: 14, paddingBottom: 130, gap: 10 }}>
          {SETTINGS.map((item) => (
            <Card key={item.href} onPress={() => router.push(item.href)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <View style={{ width: 44, height: 44, borderRadius: R.control, backgroundColor: C.mintSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={item.icon} size={22} color={C.ink} />
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <T w={600}>{item.title}</T>
                <T size={12.5} color={C.muted} style={{ lineHeight: 18 }}>{item.description}</T>
              </View>
              <Icon name="arrow" size={16} color={C.muted} />
            </Card>
          ))}
        </ScrollView>
      )}
    </Screen>
  );
}
