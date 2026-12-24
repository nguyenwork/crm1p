// Rocket.Chat nhúng trong app bằng WebView (iOS/Android). Bản web: ChatView.web.tsx (iframe).
import { WebView } from 'react-native-webview';
import type { ChatSession } from '../api/chat';

export function ChatView({ url, session }: { url: string; session?: ChatSession | null }) {
  // Có phiên từ backend: nạp sẵn token vào localStorage của Rocket.Chat trước khi trang chạy để vào thẳng, không phải đăng nhập.
  const preload = session
    ? `try{localStorage.setItem('Meteor.userId',${JSON.stringify(session.userId)});localStorage.setItem('Meteor.loginToken',${JSON.stringify(session.authToken)});}catch(e){}true;`
    : undefined;
  return (
    <WebView
      // key đổi theo người dùng để không dùng nhầm phiên của người trước.
      key={session?.userId ?? 'manual'}
      source={{ uri: url }}
      style={{ flex: 1, backgroundColor: 'transparent' }}
      injectedJavaScriptBeforeContentLoaded={preload}
      sharedCookiesEnabled
      domStorageEnabled
      javaScriptEnabled
      allowsInlineMediaPlayback
      allowFileAccess
      setSupportMultipleWindows={false}
    />
  );
}
