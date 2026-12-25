import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, TextInput, View } from 'react-native';
import { CaseFormSheet } from '../../components/forms';
import { Icon } from '../../components/Icon';
import { LayoutTable } from '../../components/layouttable';
import { useRelationTabs } from '../../components/relations';
import { AuditFrame, Avatar, Badge, BottomBar, Button, ConfirmDialog, DetailHeader, Empty, font, initials, Screen, Tabs, T } from '../../components/ui';
import { matchCustomer } from '../../data/chats';
import { useStore } from '../../data/store';
import { avatarTones, C, tones } from '../../theme';
import { GUTTER } from '../../layout';

type Tab = string;

export default function ChatDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { chats, customers, relations, relationLinks, takeChat, sendChatMessage, closeChat, markChatRead, linkByApps } = useStore();
  const chat = chats.find((c) => c.id === id);
  const relTabs = useRelationTabs('chats', id as string);
  const [tab, setTab] = useState<Tab>('chat');
  const [text, setText] = useState('');
  const [creating, setCreating] = useState(false);
  const [closing, setClosing] = useState(false);
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);

  useEffect(() => { if (chat?.unread) markChatRead(chat.id); }, [chat?.id, chat?.unread]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50); }, [chat?.messages.length, tab]);

  if (!chat) return <Screen><DetailHeader title="Chat" fallback="/chat" /><Empty text="Không tìm thấy cuộc chat." /></Screen>;

  // Khách hàng của cuộc chat: ưu tiên quan hệ đã lưu; chưa có thì gợi ý khớp theo SĐT/email.
  const relCustomer = relations.find((r) => r.appA === 'customers' && r.appB === 'chats');
  const linkedId = relCustomer ? relationLinks.find((l) => l.relId === relCustomer.id && l.bId === chat.id)?.aId : undefined;
  const customer = customers.find((c) => c.id === linkedId) ?? matchCustomer(customers, chat);
  const statusTone = chat.status === 'Đang mở' ? tones.green : chat.status === 'Hàng chờ' ? tones.orange : tones.gray;
  const last = chat.messages[chat.messages.length - 1];
  const send = () => { const t = text.trim(); if (!t) return; sendChatMessage(chat.id, t); setText(''); };

  return (
    <Screen>
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
        <DetailHeader title="Chat" fallback="/chat" />
        <View style={{ paddingHorizontal: GUTTER, paddingTop: 12, gap: 10 }}>
          <View style={{ padding: 12, borderWidth: 1, borderColor: C.lineSoft, borderRadius: 16, backgroundColor: C.white, gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Avatar text={initials(chat.visitorName)} tone={avatarTones[0]} size={46} />
              <View style={{ flex: 1, gap: 4, alignItems: 'flex-start' }}>
                {/* Một dòng tên khách: nếu đã khớp hồ sơ khách hàng thì bấm vào tên để mở bản ghi. */}
                {customer ? (
                  <Pressable accessibilityRole="link" accessibilityLabel={`Mở hồ sơ khách hàng ${customer.name}`} onPress={() => router.push(`/customers/${customer.id}`)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4, maxWidth: '100%' }}>
                    <T size={16} w={700} color={C.accentInk} numberOfLines={1} style={{ flexShrink: 1 }}>{chat.visitorName}</T>
                    <Icon name="arrow" size={15} color={C.accentInk} />
                  </Pressable>
                ) : <T size={16} w={700} numberOfLines={1}>{chat.visitorName}</T>}
                <Badge label={chat.status} tone={statusTone} />
              </View>
            </View>
            <T size={12} color={C.sub} numberOfLines={1}>{[chat.phone, chat.email].filter(Boolean).join(' · ') || 'Chưa có SĐT/email'}</T>
            {!customer && <T size={12} color={C.muted}>Chưa khớp khách hàng nào. Chọn khách hàng ở tab Thông tin.</T>}
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {chat.status === 'Hàng chờ' && <Button variant="primary" label="Nhận chat" onPress={() => takeChat(chat.id)} />}
            {chat.status !== 'Hàng chờ' && <Button variant="primary" label="Tạo case" onPress={() => setCreating(true)} />}
            {chat.status === 'Đang mở' && <Button label="Đóng chat" onPress={() => setClosing(true)} />}
          </View>
          <AuditFrame createdAt={chat.startedAt} createdBy={chat.visitorName} updatedAt={last?.at} updatedBy={last?.author} />
          <Tabs value={tab} onChange={setTab}
            tabs={[['chat', 'Hội thoại', chat.messages.length], ['info', 'Thông tin'], ...(relTabs.tabs as [string, string, number][])]} />
        </View>

        {tab === 'chat' && (
          <ScrollView ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 14, gap: 8 }}>
            {chat.messages.map((m) => m.from === 'system' ? (
              <T key={m.id} size={11.5} color={C.muted} style={{ textAlign: 'center', marginVertical: 4 }}>{m.text}</T>
            ) : (
              <View key={m.id} style={{ alignItems: m.from === 'agent' ? 'flex-end' : 'flex-start' }}>
                <View style={{
                  maxWidth: '82%', paddingHorizontal: 12, paddingVertical: 8, gap: 2, borderRadius: 18,
                  borderBottomRightRadius: m.from === 'agent' ? 5 : 18, borderBottomLeftRadius: m.from === 'agent' ? 18 : 5,
                  backgroundColor: m.from === 'agent' ? C.accent : C.white, borderWidth: m.from === 'agent' ? 0 : 1, borderColor: C.lineSoft,
                }}>
                  <T size={13.5} color={m.from === 'agent' ? C.white : C.ink} style={{ lineHeight: 19 }}>{m.text}</T>
                  <T size={10.5} color={m.from === 'agent' ? 'rgba(255,255,255,0.75)' : C.muted} style={{ alignSelf: 'flex-end' }}>{m.at.split(' · ')[0]}</T>
                </View>
              </View>
            ))}
          </ScrollView>
        )}
        {tab !== 'chat' && (
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: GUTTER, paddingVertical: 14, gap: 12 }}>
            {tab === 'info' && (
              <LayoutTable app="chats" recordId={chat.id} rows={[
                { key: 'visitorName', label: 'Tên khách', value: chat.visitorName, locked: true },
                { key: 'phone', label: 'Điện thoại', value: chat.phone, locked: true },
                { key: 'email', label: 'Email', value: chat.email, locked: true },
                { key: 'status', label: 'Trạng thái', value: chat.status, locked: true },
                { key: 'agent', label: 'Agent phụ trách', value: chat.agent || '—', locked: true },
                { key: 'department', label: 'Bộ phận', value: chat.department, locked: true },
                { key: 'startedAt', label: 'Bắt đầu lúc', value: chat.startedAt, locked: true },
              ]} />
            )}
            {tab.startsWith('rel:') && relTabs.render(tab)}
          </ScrollView>
        )}
        {relTabs.dialog}

        {tab === 'chat' && (
          <BottomBar>
            {chat.status === 'Đang mở' ? (
              <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
                <TextInput value={text} onChangeText={setText} multiline placeholder="Nhập tin nhắn trả lời khách" placeholderTextColor={C.muted}
                  style={[font(), { flex: 1, maxHeight: 110, minHeight: 44, borderWidth: 1, borderColor: C.line, borderRadius: 22, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, color: C.ink }]} />
                <Pressable accessibilityRole="button" accessibilityLabel="Gửi" onPress={send} disabled={!text.trim()}
                  style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: text.trim() ? C.accent : C.lineSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="arrow" size={18} color={text.trim() ? C.white : C.muted} />
                </Pressable>
              </View>
            ) : (
              <T size={12.5} color={C.muted} style={{ textAlign: 'center' }}>{chat.status === 'Hàng chờ' ? 'Nhận chat để trả lời khách.' : 'Cuộc chat đã đóng.'}</T>
            )}
          </BottomBar>
        )}
      </KeyboardAvoidingView>

      <ConfirmDialog visible={closing} title="Đóng cuộc chat?" message="Khách sẽ không nhắn tiếp được trong cuộc chat này." confirmLabel="Đóng chat"
        onCancel={() => setClosing(false)} onConfirm={() => { closeChat(chat.id); setClosing(false); }} />
      <CaseFormSheet visible={creating} onClose={() => setCreating(false)}
        prefill={{ title: `Chat: ${chat.visitorName}`, source: 'Chat', contactReason: `Khách ${chat.visitorName} liên hệ qua chat`, ...(customer ? { customerId: customer.id } : {}) }}
        onSaved={(num) => {
          // Case sinh ra từ cuộc chat: một chat có thể có nhiều case; chat luôn gắn với khách hàng đã khớp.
          linkByApps('chats', 'cases', 'b', num, [chat.id]);
          if (customer) linkByApps('customers', 'chats', 'b', chat.id, [customer.id]);
          router.push(`/cases/${num}`);
        }} />
    </Screen>
  );
}
