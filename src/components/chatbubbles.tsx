import { router, usePathname } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { API_ENABLED } from '../api/client';
import { ME } from '../data/mock';
import { useStore } from '../data/store';
import { avatarTones, C } from '../theme';
import { TOP_NAV_ROUTES } from './BottomNav';
import { Avatar, FAB_SIZE, initials, T, useHasFab } from './ui';

const SIZE = 52;
const MAX = 3;

function Bubble({ name, unread, tone, onPress }: { name: string; unread: number; tone: (typeof avatarTones)[number]; onPress: () => void }) {
  const scale = useRef(new Animated.Value(0.4)).current;
  useEffect(() => { Animated.spring(scale, { toValue: 1, tension: 220, friction: 14, useNativeDriver: true }).start(); }, [scale]);
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Mở chat với ${name}${unread ? `, ${unread} tin chưa đọc` : ''}`} onPress={onPress}
        style={{ width: SIZE, height: SIZE, borderRadius: SIZE / 2, backgroundColor: C.white, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: C.white, boxShadow: '0 6px 16px rgba(29,36,29,0.28)', elevation: 8 }}>
        <Avatar text={initials(name)} tone={tone} size={SIZE - 4} />
        {unread > 0 && (
          <View style={{ position: 'absolute', top: -4, right: -4, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: C.red, borderWidth: 2, borderColor: C.white, alignItems: 'center', justifyContent: 'center' }}>
            <T size={10.5} w={700} color={C.white}>{unread}</T>
          </View>
        )}
      </Pressable>
    </Animated.View>
  );
}

/**
 * Bong bóng chat nổi ở góc dưới bên phải khi người dùng đang có chat đang mở. Màn có nút nổi (+) thì bong bóng nằm phía trên nút đó.
 * Bấm vào bong bóng mở thẳng cuộc chat với khách; chat có tin chưa đọc xếp gần góc nhất.
 */
export function ChatBubbles() {
  const path = usePathname();
  const { bottom } = useSafeAreaInsets();
  const { chats, simulation, currentUser, signedIn } = useStore();
  const hasFab = useHasFab();
  const me = currentUser?.name ?? ME;
  const mine = [...simulation.rooms,...chats]
    .filter((c) => c.status === 'Đang mở' && (c.agentId ? c.agentId === currentUser?.id : c.agent === me))
    .sort((a, b) => b.unread - a.unread);
  if ((!signedIn && API_ENABLED) || path === '/' || path.startsWith('/chat') || mine.length === 0) return null;

  const base = Math.max(bottom, 12) + 4 + 56 + 14; // ngay trên thanh điều hướng, đúng vị trí nút nổi
  const onNavScreen = (TOP_NAV_ROUTES as readonly string[]).includes(path) || /^\/apps\/[^/]+$/.test(path);
  const offset = onNavScreen ? base + (hasFab ? FAB_SIZE + 12 : 0) : Math.max(bottom, 12) + 100; // màn chi tiết có thanh dưới
  const shown = mine.slice(0, MAX);
  const more = mine.length - shown.length;

  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', right: 20, bottom: offset, alignItems: 'center', gap: 10 }}>
      {more > 0 && (
        <Pressable accessibilityRole="button" accessibilityLabel={`Còn ${more} cuộc chat khác`} onPress={() => router.push('/chat')}
          style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 12px rgba(29,36,29,0.25)', elevation: 6 }}>
          <T size={12} w={700} color={C.white}>+{more}</T>
        </Pressable>
      )}
      {[...shown].reverse().map((c) => (
        <Bubble key={c.id} name={c.visitorName} unread={c.unread} tone={avatarTones[Number(c.id.replace(/\D/g, '')) % avatarTones.length]} onPress={() => router.push(`/chat/${c.id}`)} />
      ))}
    </View>
  );
}
