import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { fetchChatSession, matchCustomer, useOpenChats, type ChatSession, type OpenChat } from '../../api/chat';
import { API_ENABLED } from '../../api/client';
import { ChatView } from '../../components/ChatView';
import { CaseFormSheet } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { BottomSheet, HomeHeader, Screen, T } from '../../components/ui';
import { useStore } from '../../data/store';
import { C, R } from '../../theme';
import { GUTTER } from '../../layout';

// Địa chỉ Rocket.Chat dự phòng khi backend chưa cấu hình, vd. https://chat.congty.vn (đặt trong .env ở thư mục gốc).
const ENV_URL = (process.env.EXPO_PUBLIC_ROCKETCHAT_URL ?? '').replace(/\/+$/, '');

export default function Chat() {
  const { customers, currentUser } = useStore();
  const { bottom } = useSafeAreaInsets();
  const barSpace = Math.max(bottom, 12) + 4 + 54 + 8; // chừa chỗ cho thanh điều hướng nổi ở đáy
  const [session, setSession] = useState<ChatSession | null>(null);
  const [ready, setReady] = useState(!API_ENABLED);
  const [sessionError, setSessionError] = useState('');
  const [picking, setPicking] = useState(false);
  const [creating, setCreating] = useState(false);
  const [prefill, setPrefill] = useState<{ title?: string; customerId?: string; source?: string; contactReason?: string }>({});
  const { items } = useOpenChats();

  // Lấy token đăng nhập Rocket.Chat của người dùng hiện tại từ backend (đổi người dùng thì lấy lại).
  useEffect(() => {
    if (!API_ENABLED || !currentUser) return;
    let stop = false;
    setReady(false);
    fetchChatSession()
      .then((s) => { if (!stop) { setSession(s); setSessionError(''); } })
      .catch((e: Error) => { if (!stop) { setSession(null); setSessionError(e.message); } })
      .finally(() => { if (!stop) setReady(true); });
    return () => { stop = true; };
  }, [currentUser?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const base = session?.url ?? ENV_URL;

  // Khách chủ động mở chat và được điều hướng tới agent; agent chọn cuộc chat đang xử lý để tạo case có sẵn thông tin khách.
  const startCase = (chat?: OpenChat) => {
    const customer = chat ? matchCustomer(customers, chat) : undefined;
    setPrefill(chat ? {
      ...(customer ? { customerId: customer.id } : {}),
      title: `Chat: ${chat.visitorName}`, source: 'Chat', contactReason: `Khách ${chat.visitorName} liên hệ qua chat`,
    } : {});
    setPicking(false);
    setCreating(true);
  };
  const onCreateCase = () => (items.length > 0 ? setPicking(true) : startCase());

  return (
    <Screen>
      <View style={{ paddingHorizontal: GUTTER }}><HomeHeader /></View>
      {base ? (
        <View style={{ flex: 1, marginBottom: barSpace }}>
          {ready ? <ChatView url={`${base}/home`} session={session} /> : <View style={{ flex: 1 }} />}
          {sessionError !== '' && (
            <View style={{ position: 'absolute', left: GUTTER, right: GUTTER, top: 8, padding: 10, borderRadius: 12, backgroundColor: C.ink }}>
              <T size={12} color={C.white}>Không tự đăng nhập được Rocket.Chat: {sessionError} Bạn có thể đăng nhập tay trong khung chat.</T>
            </View>
          )}
          <Pressable accessibilityRole="button" accessibilityLabel="Tạo case từ cuộc chat" onPress={onCreateCase}
            style={{ position: 'absolute', right: GUTTER, bottom: 12, height: 44, paddingHorizontal: 16, borderRadius: R.pill, backgroundColor: C.greenDark, flexDirection: 'row', alignItems: 'center', gap: 8, boxShadow: '0 6px 16px rgba(29,36,29,0.25)' }}>
            <Icon name="plus" size={16} color={C.white} />
            <T size={13} w={700} color={C.white}>Tạo case{items.length > 0 ? ` (${items.length} chat)` : ''}</T>
          </Pressable>
        </View>
      ) : (
        <View style={{ flex: 1, paddingHorizontal: GUTTER, paddingTop: 24, gap: 10 }}>
          <T size={17} w={700}>Chưa kết nối Rocket.Chat</T>
          <T color={C.sub} style={{ lineHeight: 21 }}>
            Cấu hình ROCKETCHAT_URL ở backend (tự đăng nhập và đếm chat đang mở), hoặc thêm dòng sau vào .env của app rồi chạy lại `npx expo start -c`:
          </T>
          <View style={{ padding: 12, borderRadius: 12, backgroundColor: C.soft }}>
            <T size={12.5} style={{ fontFamily: 'monospace' }}>EXPO_PUBLIC_ROCKETCHAT_URL=https://chat.congty.vn</T>
          </View>
          <T size={12.5} color={C.muted}>Chi tiết: docs/ROCKETCHAT.md</T>
        </View>
      )}

      <BottomSheet visible={picking} onClose={() => setPicking(false)} maxHeight="70%" padding={20}>
        <T size={20} w={700} style={{ marginBottom: 4 }}>Tạo case từ chat</T>
        <T size={13} color={C.sub} style={{ marginBottom: 12 }}>Chọn cuộc chat đang mở của bạn để điền sẵn thông tin khách.</T>
        <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 8, paddingBottom: 12 }}>
          {items.map((chat) => {
            const customer = matchCustomer(customers, chat);
            return (
              <Pressable key={chat.id} accessibilityRole="button" onPress={() => startCase(chat)}
                style={{ padding: 12, borderRadius: 14, borderWidth: 1, borderColor: C.line, gap: 2 }}>
                <T size={14} w={700} numberOfLines={1}>{chat.visitorName}</T>
                <T size={12} color={C.sub} numberOfLines={1}>{[chat.phone, chat.email].filter(Boolean).join(' · ') || 'Chưa có SĐT/email'}</T>
                <T size={12} color={customer ? C.green : C.muted} numberOfLines={1}>{customer ? `Khớp khách hàng: ${customer.name}` : 'Chưa khớp khách hàng, chọn thủ công'}</T>
              </Pressable>
            );
          })}
          <Pressable accessibilityRole="button" onPress={() => startCase()} style={{ padding: 12, borderRadius: 14, backgroundColor: C.soft }}>
            <T size={13} w={600}>Tạo case không gắn cuộc chat</T>
          </Pressable>
        </ScrollView>
      </BottomSheet>

      <CaseFormSheet visible={creating} prefill={prefill} onClose={() => setCreating(false)} onSaved={(num) => router.push(`/cases/${num}`)} />
    </Screen>
  );
}
