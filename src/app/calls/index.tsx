import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Icon } from '../../components/Icon';
import { Button, Chip, Empty, HomeHeader, Screen, SearchBox, T } from '../../components/ui';
import { ME } from '../../data/mock';
import { useStore } from '../../data/store';
import { C } from '../../theme';
import { GUTTER } from '../../layout';

export default function Calls() {
  const { isAdmin, simulation,activeCall,caseCalls, currentUser, customers, relations, relationLinks } = useStore();
  const me = currentUser?.name ?? ME;
  const [scope, setScope] = useState<'mine' | 'all'>(isAdmin ? 'all' : 'mine');
  const [q, setQ] = useState('');
  const rel = relations.find((r) => r.appA === 'customers' && r.appB === 'calls');
  const customerOf = (callId: string) => {
    const id = rel ? relationLinks.find((l) => l.relId === rel.id && l.bId === callId)?.aId : undefined;
    return customers.find((c) => c.id === id)?.name;
  };
  const query = q.trim().toLowerCase();
  const list = [...simulation.logs,...caseCalls]
    .filter((c) => simulation.logs.includes(c) || scope === 'all' || (c.callerId ? c.callerId === currentUser?.id : c.caller === me))
    .filter((c) => !query || `${c.caller} ${c.callee} ${c.phone} ${customerOf(c.id) ?? ''}`.toLowerCase().includes(query));

  return (
    <Screen>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 14, paddingHorizontal: GUTTER, paddingTop: 8, paddingBottom: 130 }}>
        <HomeHeader />
        <View style={{ gap: 3 }}>
          <T size={21} w={700} style={{ letterSpacing: -0.4 }}>Cuộc gọi</T>
          <T size={12.5} color={C.muted}>{list.length} cuộc gọi</T>
        </View>
        {simulation.enabled && !activeCall&&<View style={{gap:6}}>
          <Button label="Thử cuộc gọi đến" onPress={simulation.incoming} style={{flex:0,minHeight:44}}/>
          <T color={C.muted} size={12}>Mô phỏng trong phiên này, không kết nối tổng đài.</T>
        </View>}
        <SearchBox value={q} onChangeText={setQ} placeholder="Tìm tên, số điện thoại, khách hàng" />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <Chip label="Của tôi" active={scope === 'mine'} onPress={() => setScope('mine')} />
          <Chip label="Tất cả" active={scope === 'all'} onPress={() => setScope('all')} />
        </View>
        {list.length === 0 && <Empty text="Chưa có cuộc gọi nào phù hợp." />}
        {list.map((c) => (
          <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push(`/calls/${c.id}`)}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderColor: C.lineSoft, borderRadius: 16, backgroundColor: C.white }}>
            <View style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: C.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="phone" size={18} color={C.accentInk} />
            </View>
            <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
              <T size={14.5} w={700} numberOfLines={1}>{simulation.logs.includes(c)?c.caller+' · '+c.status:c.callee || c.phone}</T>
              <T size={12} color={C.sub} numberOfLines={1}>{c.phone} · {c.duration}</T>
              <T size={11.5} color={C.muted} numberOfLines={1}>{customerOf(c.id) ? `${customerOf(c.id)} · ` : ''}{c.calledAt}</T>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </Screen>
  );
}
