import { BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold, BeVietnamPro_700Bold, useFonts } from '@expo-google-fonts/be-vietnam-pro';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { router, Stack, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Pressable } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomNav, TOP_NAV_ROUTES } from '../components/BottomNav';
import { API_ENABLED } from '../api/client';
import { ChatBubbles } from '../components/chatbubbles';
import { CallShell, EmailComposerHost } from '../components/callemail';
import { T } from '../components/ui';
import { StoreProvider, useStore } from '../data/store';
import { C } from '../theme';

/** Khi nối API: chưa đăng nhập thì về màn đăng nhập; còn phiên thì vào thẳng trang chủ. Đồng thời hiện lỗi đồng bộ. */
function AuthGate() {
  const { authReady, signedIn, syncError, clearSyncError } = useStore();
  const pathname = usePathname();
  useEffect(() => {
    if (!API_ENABLED || !authReady) return;
    if (!signedIn && pathname !== '/') router.replace('/');
    else if (signedIn && pathname === '/') router.replace('/home');
  }, [authReady, signedIn, pathname]);
  if (!syncError) return null;
  return (
    <Pressable accessibilityRole="button" onPress={clearSyncError} style={{ position: 'absolute', left: '5.5%', right: '5.5%', bottom: 96, padding: 14, borderRadius: 14, backgroundColor: C.ink }}>
      <T size={13} color={C.white}>{syncError}</T>
    </Pressable>
  );
}

export default function RootLayout() {
  const pathname = usePathname();
  const showBottomNav = (TOP_NAV_ROUTES as readonly string[]).includes(pathname) || /^\/apps\/[^/]+$/.test(pathname);
  const [loaded] = useFonts({
    BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold, BeVietnamPro_700Bold,
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
  });
  if (!loaded) return null;
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <CallShell>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
          {TOP_NAV_ROUTES.map((route) => (
            <Stack.Screen key={route} name={route === '/home' ? 'home' : `${route.slice(1)}/index`} options={{ animation: 'fade' }} />
          ))}
        </Stack>
        {showBottomNav && <BottomNav />}
        <ChatBubbles />
        <AuthGate />
        <EmailComposerHost />
        </CallShell>
      </StoreProvider>
    </SafeAreaProvider>
  );
}
