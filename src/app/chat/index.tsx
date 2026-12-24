import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatView } from '../../components/ChatView';
import { CaseFormSheet } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { HomeHeader, Screen, T } from '../../components/ui';
import { C, R } from '../../theme';
import { GUTTER } from '../../layout';

// Địa chỉ máy chủ Rocket.Chat, vd. https://chat.congty.vn (đặt trong .env ở thư mục gốc).
const CHAT_URL = (process.env.EXPO_PUBLIC_ROCKETCHAT_URL ?? '').replace(/\/+$/, '');

export default function Chat() {
  const [creating, setCreating] = useState(false);
  const { bottom } = useSafeAreaInsets();
  const barSpace = Math.max(bottom, 12) + 4 + 54 + 8; // chừa chỗ cho thanh điều hướng nổi ở đáy

  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER }}><HomeHeader /></View>
      {CHAT_URL ? (
        <View style={{ flex: 1, marginBottom: barSpace }}>
          <ChatView url={`${CHAT_URL}/home`} />
          {/* Khách chủ động mở chat và được điều hướng tới agent; agent tạo case từ cuộc trò chuyện đang xử lý. */}
          <Pressable accessibilityRole="button" accessibilityLabel="Tạo case từ cuộc chat" onPress={() => setCreating(true)}
            style={{ position: 'absolute', right: GUTTER, bottom: 12, height: 44, paddingHorizontal: 16, borderRadius: R.pill, backgroundColor: C.greenDark, flexDirection: 'row', alignItems: 'center', gap: 8, boxShadow: '0 6px 16px rgba(29,36,29,0.25)' }}>
            <Icon name="plus" size={16} color={C.white} />
            <T size={13} w={700} color={C.white}>Tạo case</T>
          </Pressable>
        </View>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: GUTTER, paddingTop: 24, gap: 10 }}>
          <T size={17} w={700}>Chưa kết nối Rocket.Chat</T>
          <T color={C.sub} style={{ lineHeight: 21 }}>
            Thêm dòng sau vào file .env ở thư mục gốc của app rồi chạy lại `npx expo start -c`:
          </T>
          <View style={{ padding: 12, borderRadius: 12, backgroundColor: C.soft }}>
            <T size={12.5} style={{ fontFamily: 'monospace' }}>EXPO_PUBLIC_ROCKETCHAT_URL=https://chat.congty.vn</T>
          </View>
          <T size={12.5} color={C.muted}>Chi tiết cấu hình máy chủ Rocket.Chat: docs/ROCKETCHAT.md</T>
        </View>
      )}
      <CaseFormSheet visible={creating} onClose={() => setCreating(false)} onSaved={(num) => router.push(`/cases/${num}`)} />
    </Screen>
  );
}
