import { BeVietnamPro_400Regular, BeVietnamPro_500Medium, BeVietnamPro_600SemiBold, BeVietnamPro_700Bold, useFonts } from '@expo-google-fonts/be-vietnam-pro';
import { Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold } from '@expo-google-fonts/inter';
import { Stack, usePathname } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BottomNav, TOP_NAV_ROUTES } from '../components/BottomNav';
import { StoreProvider } from '../data/store';
import { C } from '../theme';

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
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: C.bg } }}>
          {TOP_NAV_ROUTES.map((route) => (
            <Stack.Screen key={route} name={route === '/home' ? 'home' : `${route.slice(1)}/index`} options={{ animation: 'fade' }} />
          ))}
        </Stack>
        {showBottomNav && <BottomNav />}
      </StoreProvider>
    </SafeAreaProvider>
  );
}
