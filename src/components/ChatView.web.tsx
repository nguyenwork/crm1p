// Bản web: nhúng Rocket.Chat bằng iframe. Máy chủ Rocket.Chat phải cho phép nhúng từ domain của app
// (Admin > General > Iframe Integration / bỏ X-Frame-Options). Tự đăng nhập bằng postMessage "login-with-token"
// cần bật Admin > Accounts > Iframe; nếu chưa bật thì đăng nhập tay một lần trong khung.
import { createElement, useRef } from 'react';
import type { ChatSession } from '../api/chat';

export function ChatView({ url, session }: { url: string; session?: ChatSession | null }) {
  const ref = useRef<HTMLIFrameElement | null>(null);
  const onLoad = () => {
    if (session) ref.current?.contentWindow?.postMessage({ event: 'login-with-token', loginToken: session.authToken }, new URL(url).origin);
  };
  return createElement('iframe', {
    ref, onLoad, src: url, title: 'Rocket.Chat', allow: 'microphone; camera; clipboard-write',
    style: { flex: 1, width: '100%', height: '100%', border: 'none', backgroundColor: 'transparent' },
  });
}
