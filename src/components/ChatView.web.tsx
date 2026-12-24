// Bản web: nhúng Rocket.Chat bằng iframe. Máy chủ Rocket.Chat phải cho phép nhúng
// (Admin > General > Iframe Integration / bỏ X-Frame-Options) cho domain của app.
import { createElement } from 'react';

export function ChatView({ url }: { url: string }) {
  return createElement('iframe', {
    src: url, title: 'Rocket.Chat', allow: 'microphone; camera; clipboard-write',
    style: { flex: 1, width: '100%', height: '100%', border: 'none', backgroundColor: 'transparent' },
  });
}
