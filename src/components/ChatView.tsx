// Rocket.Chat nhúng trong app bằng WebView (iOS/Android). Bản web: ChatView.web.tsx (iframe).
import { WebView } from 'react-native-webview';

export function ChatView({ url }: { url: string }) {
  return (
    <WebView
      source={{ uri: url }}
      style={{ flex: 1, backgroundColor: 'transparent' }}
      // Giữ phiên đăng nhập Rocket.Chat giữa các lần mở app.
      sharedCookiesEnabled
      domStorageEnabled
      javaScriptEnabled
      allowsInlineMediaPlayback
      // Cho phép chọn/tải file đính kèm trong chat.
      allowFileAccess
      setSupportMultipleWindows={false}
    />
  );
}
