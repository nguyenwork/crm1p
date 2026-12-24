import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { CaseFormSheet } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { Avatar, Badge, BottomBar, Button, ConfirmDialog, DetailHeader, Empty, font, initials, Screen, T } from '../../components/ui';
import { matchCustomer } from '../../data/chats';
import { useStore } from '../../data/store';
import { avatarTones, C, tones } from '../../theme';
import { GUTTER } from '../../layout';

export default function ChatDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { chats, customers, takeChat, sendChatMessage, closeChat, markChatRead, linkChatCase, startCall, composeEmail } = useStore();
  const chat = chats.find((c) => c.id === id);
  const [text, setText] = useState('');
  const [creating, setCreating] = useState(false);
  const [closing, setClosing] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => { if (chat?.unread) markChatRead(chat.id); }, [chat?.id, chat?.unread]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50); }, [chat?.messages.length]);

  if (!chat) return <Screen><DetailHeader title="Chat" fallback="/chat" /><Empty text="Không tìm thấy cuộc chat." /></Screen>;
  const customer = matchCustomer(customers, chat);
  const statusTone = chat.status === 'Đang mở' ? tones.green : chat.status === 'Hàng chờ' ? tones.orange : tones.gray;
  const send = () => { const t = text.trim(); if (!t) return; sendChatMessage(chat.id, t); setText(''); };

  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <DetailHeader title="Chat" fallback="/chat" />
        <View style={{ paddingHorizontal: GUTTER, paddingTop: 12, gap: 10 }}>
          <View style={{ padding: 12, borderWidth: 1, borderColor: C.line, borderRadius: 16, backgroundColor: C.white, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar text={initials(chat.visitorName)} tone={avatarTones[0]} size={46} />
              <View style={{ flex: 1, gap: 4, alignItems: 'flex-start' }}>
                <T size={16} w={700} numberOfLines={1}>{chat.visitorName}</T>
                <Badge label={chat.status} tone={statusTone} />
              </View>
              {chat.phone ? <RoundIcon icon="phone" label="Gọi khách" onPress={() => startCall(chat.phone, chat.visitorName)} /> : null}
              {chat.email ? <RoundIcon icon="mail" label="Gửi email" onPress={() => composeEmail({ to: chat.email, vars: { 'customer.name': customer?.name ?? chat.visitorName, 'customer.email': chat.email, 'customer.phone': chat.phone } })} /> : null}
            </View>
            <T size={12} color={C.sub} numberOfLines={1}>{[chat.phone, chat.email].filter(Boolean).join(' · ') || 'Chưa có SĐT/email'}</T>
            {customer ? (
              <Pressable accessibilityRole="button" onPress={() => router.push(`/customers/${customer.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="users" size={14} color={C.green} />
                <T size={12.5} w={600} color={C.green} numberOfLines={1} style={{ flex: 1 }}>Khách hàng: {customer.name}</T>
                <Icon name="arrow" size={14} color={C.green} />
              </Pressable>
            ) : <T size={12} color={C.muted}>Chưa khớp khách hàng nào trong hệ thống.</T>}
            {chat.caseNum && (
              <Pressable accessibilityRole="button" onPress={() => router.push(`/cases/${chat.caseNum}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="case" size={14} color={C.green} />
                <T size={12.5} w={600} color={C.green} style={{ flex: 1 }}>Đã tạo Case {chat.caseNum}</T>
                <Icon name="arrow" size={14} color={C.green} />
              </Pressable>
            )}
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {chat.status === 'Hàng chờ' && <Button variant="primary" label="Nhận chat" onPress={() => takeChat(chat.id)} />}
            {chat.status !== 'Hàng chờ' && !chat.caseNum && <Button variant="primary" label="Tạo case" onPress={() => setCreating(true)} />}
            {chat.status === 'Đang mở' && <Button label="Đóng chat" onPress={() => setClosing(true)} />}
          </View>
        </View>

        <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 14, gap: 8 }}>
          {chat.messages.map((m) => m.from === 'system' ? (
            <T key={m.id} size={11.5} color={C.muted} style={{ textAlign: 'center', marginVertical: 4 }}>{m.text}</T>
          ) : (
            <View key={m.id} style={{ alignItems: m.from === 'agent' ? 'flex-end' : 'flex-start' }}>
              <View style={{ maxWidth: '82%', paddingHorizontal: 12, paddingVertical: 8, gap: 2, borderRadius: 16, borderBottomRightRadius: m.from === 'agent' ? 4 : 16, borderBottomLeftRadius: m.from === 'agent' ? 16 : 4, backgroundColor: m.from === 'agent' ? C.mint : C.soft }}>
                <T size={13.5} style={{ lineHeight: 19 }}>{m.text}</T>
                <T size={10.5} color={C.muted} style={{ alignSelf: 'flex-end' }}>{m.at.split(' · ')[0]}</T>
              </View>
            </View>
          ))}
        </ScrollView>

        <BottomBar>
          {chat.status === 'Đang mở' ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
              <TextInput value={text} onChangeText={setText} multiline placeholder="Nhập tin nhắn trả lời khách" placeholderTextColor={C.muted}
                style={[font(), { flex: 1, maxHeight: 110, minHeight: 44, borderWidth: 1, borderColor: C.line, borderRadius: 22, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, color: C.ink }]} />
              <Pressable accessibilityRole="button" accessibilityLabel="Gửi" onPress={send} disabled={!text.trim()}
                style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: text.trim() ? C.greenDark : C.line, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="arrow" size={18} color={C.white} />
              </Pressable>
            </View>
          ) : (
            <T size={12.5} color={C.muted} style={{ textAlign: 'center' }}>{chat.status === 'Hàng chờ' ? 'Nhận chat để trả lời khách.' : 'Cuộc chat đã đóng.'}</T>
          )}
        </BottomBar>
      </KeyboardAvoidingView>

      <ConfirmDialog visible={closing} title="Đóng cuộc chat?" message="Khách sẽ không nhắn tiếp được trong cuộc chat này." confirmLabel="Đóng chat"
        onCancel={() => setClosing(false)} onConfirm={() => { closeChat(chat.id); setClosing(false); }} />
      <CaseFormSheet visible={creating} onClose={() => setCreating(false)}
        prefill={{ title: `Chat: ${chat.visitorName}`, source: 'Chat', contactReason: `Khách ${chat.visitorName} liên hệ qua chat`, ...(customer ? { customerId: customer.id } : {}) }}
        onSaved={(num) => { linkChatCase(chat.id, num); router.push(`/cases/${num}`); }} />
    </Screen>
  );
}

function RoundIcon({ icon, label, onPress }: { icon: 'phone' | 'mail'; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
      style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={17} color={C.ink} />
    </Pressable>
  );
}
