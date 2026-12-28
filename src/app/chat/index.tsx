import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Avatar, Button, Chip, Empty, HomeHeader, initials, Screen, T } from '../../components/ui';
import { ME } from '../../data/mock';
import type { ChatConversation, ChatStatus } from '../../data/chats';
import { useStore } from '../../data/store';
import { avatarTones, C, tones } from '../../theme';
import { GUTTER } from '../../layout';

type Tab = 'mine' | 'queue' | 'closed';

export function lastLine(c: ChatConversation) {
  const last = [...c.messages].reverse().find((m) => m.from !== 'system') ?? c.messages[c.messages.length - 1];
  return last ? `${last.from === 'agent' ? 'Bạn: ' : ''}${last.text}` : '';
}
export const clockOf = (stamp: string) => stamp.split(' · ')[0];
export const statusColor = (s: ChatStatus) => (s === 'Đang mở' ? C.green : s === 'Hàng chờ' ? tones.orange.fg : C.muted);

export default function Chat() {
  const { chats: realChats, simulation, chatError, currentUser, relations, relationLinks } = useStore();
  const chats=[...simulation.rooms,...realChats];
  const caseCount = (chatId: string) => {
    const rel = relations.find((r) => r.appA === 'chats' && r.appB === 'cases');
    return rel ? relationLinks.filter((l) => l.relId === rel.id && l.aId === chatId).length : 0;
  };
  const me = currentUser?.name ?? ME;
  const [tab, setTab] = useState<Tab>('mine');
  const mine = chats.filter((c) => c.status === 'Đang mở' && (c.agentId ? c.agentId === currentUser?.id : c.agent === me));
  const queue = chats.filter((c) => c.status === 'Hàng chờ');
  const closed = chats.filter((c) => c.status === 'Đã đóng' && (c.agentId ? c.agentId === currentUser?.id : c.agent === me));
  const list = tab === 'mine' ? mine : tab === 'queue' ? queue : closed;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ gap: 14, paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: 130 }}>
        <HomeHeader />
        <View style={{ gap: 3 }}>
          <T size={21} w={700} style={{ letterSpacing: -0.4 }}>Chat</T>
          <T size={12.5} color={C.muted}>{chatError || 'Khách mở chat sẽ được chuyển tới agent đang rảnh.'}</T>
        </View>
        {simulation.enabled&&<View style={{gap:6}}>
          <Button label="Thử chat đến" onPress={()=>{simulation.startChat();setTab('queue')}} style={{flex:0,minHeight:44}}/>
          <T size={12} color={C.muted}>Mô phỏng trong phiên này, không gửi tới Rocket.Chat.</T>
        </View>}
        <View style={{ flexDirection: 'row', flexWrap:'wrap',gap: 8 }}>
          <Chip label="Của tôi" count={mine.length} active={tab === 'mine'} onPress={() => setTab('mine')} />
          <Chip label="Hàng chờ" count={queue.length} active={tab === 'queue'} onPress={() => setTab('queue')} />
          <Chip label="Đã đóng" active={tab === 'closed'} onPress={() => setTab('closed')} />
        </View>
        {list.length === 0 && <Empty text={tab === 'queue' ? 'Không có khách nào đang chờ.' : tab === 'mine' ? 'Bạn chưa có cuộc chat nào đang mở.' : 'Chưa có cuộc chat nào đã đóng.'} />}
        {list.map((c, i) => (
          <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push(`/chat/${c.id}`)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderColor: C.lineSoft, borderRadius: 16, backgroundColor: C.white }}>
            <Avatar text={initials(c.visitorName)} tone={avatarTones[i % avatarTones.length]} size={46} />
            <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T size={14.5} w={700} numberOfLines={1} style={{ flex: 1 }}>{c.visitorName}</T>
                <T size={11.5} color={C.muted}>{clockOf(c.messages[c.messages.length - 1]?.at ?? c.startedAt)}</T>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <T size={12.5} color={c.unread ? C.ink : C.sub} w={c.unread ? 600 : 400} numberOfLines={1} style={{ flex: 1 }}>{lastLine(c)}</T>
                {c.unread > 0 && (
                  <View style={{ minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 6, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' }}>
                    <T size={11} w={700} color={C.white}>{c.unread}</T>
                  </View>
                )}
              </View>
              {tab === 'queue' && <T size={11.5} color={tones.orange.fg}>Đang chờ từ {clockOf(c.startedAt)} · {c.department}</T>}
              {caseCount(c.id) > 0 && <T size={11.5} color={C.muted}>{caseCount(c.id)} case liên quan</T>}
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}
