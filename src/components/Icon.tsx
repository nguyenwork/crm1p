import type { ComponentProps, ComponentType, ReactNode } from 'react';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { C } from '../theme';

// react-native-svg chưa khai báo `children` cho <Svg> theo kiểu của React 19 → bọc lại cho đúng kiểu.
type SvgWithChildren = ComponentProps<typeof Svg> & { children?: ReactNode };
const SvgContainer = Svg as unknown as ComponentType<SvgWithChildren>;

const circle = (cx: number, cy: number, r: number) => <Circle cx={cx} cy={cy} r={r} />;
const path = (d: string) => <Path d={d} />;

const icons = {
  home: <>{path('M3 10.5L12 3l9 7.5')}{path('M5 9.5V20a1 1 0 001 1h4v-6h4v6h4a1 1 0 001-1V9.5')}</>,
  users: <>{path('M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2')}{circle(9, 7, 4)}{path('M22 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75')}</>,
  building: <>{path('M3 21h18M5 21V5l7-3 7 3v16M9 9h.01M9 13h.01M9 17h.01M15 9h.01M15 13h.01M15 17h.01')}</>,
  document: <>{path('M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z')}{path('M14 2v6h6M8 13h8M8 17h8')}</>,
  case: <>{circle(12, 12, 10)}{circle(12, 12, 4)}{path('M4.93 4.93l4.24 4.24M14.83 9.17l4.24-4.24M14.83 14.83l4.24 4.24M9.17 14.83l-4.24 4.24')}</>,
  task: <>{path('M9 11l3 3L22 4')}{path('M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11')}</>,
  plus: path('M12 5v14M5 12h14'),
  search: <>{circle(11, 11, 7)}{path('M21 21l-4.3-4.3')}</>,
  back: path('M19 12H5M11 6l-6 6 6 6'),
  arrow: path('M5 12h14M13 6l6 6-6 6'),
  more: <>{circle(12, 5, 1.3)}{circle(12, 12, 1.3)}{circle(12, 19, 1.3)}</>,
  moreHorizontal: <>{circle(5, 12, 1.3)}{circle(12, 12, 1.3)}{circle(19, 12, 1.3)}</>,
  menu: <>{path('M4 6h16')}{path('M4 12h16')}{path('M4 18h16')}</>,
  close: path('M18 6L6 18M6 6l12 12'),
  edit: <>{path('M12 20h9')}{path('M16.5 3.5a2.12 2.12 0 013 3L8 18l-4 1 1-4z')}</>,
  down: path('M6 9l6 6 6-6'),
  up: path('M6 15l6-6 6 6'),
  check: path('M20 6L9 17l-5-5'),
  filter: path('M3 5h18M6 12h12M10 19h4'),
  calendar: <><Rect x={3} y={5} width={18} height={16} rx={2} />{path('M16 3v4M8 3v4M3 11h18')}</>,
  clock: <>{circle(12, 12, 10)}{path('M12 6v6l4 2')}</>,
  bell: <>{path('M6 8a6 6 0 0112 0c0 7 3 9 3 9H3s3-2 3-9')}{path('M10.3 21a2 2 0 003.4 0')}</>,
  send: path('M22 2L11 13M22 2l-7 20-4-9-9-4z'),
  phone: path('M22 16.92v3a2 2 0 01-2.18 2 19.8 19.8 0 01-8.63-3.07 19.5 19.5 0 01-6-6A19.8 19.8 0 012.12 4.18 2 2 0 014.11 2h3a2 2 0 012 1.72c.13.96.36 1.9.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.9.34 1.85.57 2.81.7A2 2 0 0122 16.92z'),
  chat: <>{path('M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.7-.8L3 21l1.9-5A8.4 8.4 0 1 1 21 11.5z')}</>,
  mail: <><Rect x={2} y={4} width={20} height={16} rx={2} />{path('M22 7l-10 6L2 7')}</>,
  eye: <>{path('M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7z')}{circle(12, 12, 3)}</>,
  eyeOff: path('M10.7 5.1A10.4 10.4 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3.2 4.2M6.6 6.6A17 17 0 002 12s3.6 7 10 7a9.7 9.7 0 005.4-1.6M9.9 9.9a3 3 0 004.2 4.2M2 2l20 20'),
  finger: path('M12 10a2 2 0 00-2 2c0 1.02-.1 2.51-.26 4M14 13.12c0 2.38 0 6.38-1 8.88M17.29 21.02c.12-.6.43-2.3.5-3.02M2 12a10 10 0 0118-6M2 16h.01M21.8 16c.2-2 .13-5.35 0-6M5 19.5C5.5 18 6 15 6 12a6 6 0 01.34-2M8.65 22c.21-.66.45-1.32.57-2M9 6.8a6 6 0 019 5.2v2'),
  alert: <>{circle(12, 12, 10)}{path('M12 8v4M12 16h.01')}</>,
  headset: path('M3 14h3a2 2 0 012 2v3a2 2 0 01-2 2H5a2 2 0 01-2-2v-7a9 9 0 0118 0v7a2 2 0 01-2 2h-1a2 2 0 01-2-2v-3a2 2 0 012-2h3'),
  shield: <>{path('M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 01-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 011-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 011.52 0C14.51 3.81 17 5 19 5a1 1 0 011 1z')}{path('M9 12l2 2 4-4')}</>,
  lock: <><Rect x={4} y={11} width={16} height={10} rx={2} />{path('M8 11V7a4 4 0 018 0v4')}</>,
};
export type IconName = keyof typeof icons;

export function Icon({ name, size = 20, color = C.ink, width = 1.8 }: { name: IconName; size?: number; color?: string; width?: number }) {
  return (
    <SvgContainer width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round">
      {icons[name]}
    </SvgContainer>
  );
}
