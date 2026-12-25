export type ThemeName = 'classic' | 'monochrome' | 'autumn';
export const ACTIVE_THEME: ThemeName = 'autumn';
const useTheme = (theme: ThemeName) => ACTIVE_THEME === theme;

const classic = {
  bg: '#FFFFFF',
  ink: '#12261F', muted: '#5B6B65', sub: '#3F544C', white: '#FFFFFF',
  line: '#DCE8E3', lineSoft: '#E8EFEC', soft: '#F1F7F4',
  green: '#247A60', greenDark: '#1B6350', greenInk: '#0D5240',
  mint: '#BFE6D3', mintSoft: '#E6F5EE', red: '#B4443C', redSoft: '#FBE6E4',
  accent: '#247A60', accentSoft: '#E6F5EE', accentInk: '#0D5240',
};

export type Tone = { bg: string; fg: string };
const classicTones = {
  green: { bg: '#E6F5EE', fg: '#1B6350' },
  blue: { bg: '#E7F1FA', fg: '#2A5F8F' },
  purple: { bg: '#EFEBFA', fg: '#4A4266' },
  yellow: { bg: '#FBF3DE', fg: '#5E4E2A' },
  orange: { bg: '#FDEBDD', fg: '#8A4B14' },
  gray: { bg: '#EAF0ED', fg: '#3F544C' },
  red: { bg: '#FBE6E4', fg: '#B4443C' },
} satisfies Record<string, Tone>;

const monochrome = {
  bg: '#FFFFFF',
  ink: '#161616', muted: '#7A7A7A', sub: '#4D4D4D', white: '#FFFFFF',
  line: '#D7D7D7', lineSoft: '#D7D7D7', soft: '#EDEDED',
  green: '#161616', greenDark: '#161616', greenInk: '#FFFFFF',
  mint: '#161616', mintSoft: '#EDEDED', red: '#4D4D4D', redSoft: '#EDEDED',
  accent: '#161616', accentSoft: '#EDEDED', accentInk: '#161616',
};
const monochromeTones = {
  green: { bg: '#EDEDED', fg: '#161616' },
  blue: { bg: '#EDEDED', fg: '#161616' },
  purple: { bg: '#EDEDED', fg: '#161616' },
  yellow: { bg: '#EDEDED', fg: '#161616' },
  orange: { bg: '#EDEDED', fg: '#161616' },
  gray: { bg: '#EDEDED', fg: '#4D4D4D' },
  red: { bg: '#EDEDED', fg: '#4D4D4D' },
} satisfies Record<string, Tone>;

const autumn = {
  bg: '#F7F6F3',
  ink: '#1D241D',
  muted: '#625242',
  sub: '#625242',
  white: '#FFFFFF',
  line: '#8A8D91', // viền ô nhập/nút: tương phản ≥ 3:1 với nền (WCAG 1.4.11)
  lineSoft: '#E7E5E1',
  soft: '#F0EFEC',
  green: '#625242',
  greenDark: '#1D241D',
  greenInk: '#FFFFFF',
  mint: '#625242',
  mintSoft: '#E9E5E1',
  red: '#B3261E',
  redSoft: '#FBE3E0',
  // Màu nhấn hiện đại cho hành động chính, bộ lọc đang chọn, tin nhắn của mình (chữ trắng trên accent đạt ≥ 4.5:1).
  accent: '#2F5FD8',
  accentSoft: '#E8EEFC',
  accentInk: '#1D3FA8',
};
const autumnTones = {
  green: { bg: '#E3EFE4', fg: '#1E5B2F' },
  blue: { bg: '#E1ECF7', fg: '#1F4E7C' },
  purple: { bg: '#ECE6F5', fg: '#4B3A7A' },
  yellow: { bg: '#FBF0D0', fg: '#6B4A00' },
  orange: { bg: '#FCE6D3', fg: '#8A3F0A' },
  gray: { bg: '#E9E8E6', fg: '#44403B' },
  red: { bg: '#FBE3E0', fg: '#9B2C22' },
} satisfies Record<string, Tone>;

export const C = useTheme('autumn') ? autumn : useTheme('monochrome') ? monochrome : classic;

/** rgba từ một màu token (lớp phủ, bóng đổ, nền mờ) — tránh viết màu cứng trong màn hình. */
export const alpha = (hex: string, value: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${value})`;
};
export const tones = useTheme('autumn') ? autumnTones : useTheme('monochrome') ? monochromeTones : classicTones;
export const R = useTheme('monochrome')
  ? { button: 4, control: 4, card: 6, pill: 4, nav: 4 }
  : useTheme('autumn')
    ? { button: 12, control: 12, card: 18, pill: 22, nav: 22 }
    : { button: 12, control: 12, card: 16, pill: 20, nav: 24 };
export const chartColors = useTheme('autumn')
  ? ['#4F86C6', '#8E6FC7', '#2F8F4E', '#D99A1E', '#8D969E', '#D1493F']
  : useTheme('monochrome')
    ? ['#D7D7D7', '#7A7A7A', '#161616', '#7A7A7A', '#D7D7D7', '#4D4D4D']
    : ['#A9CBEA', '#F2C9A5', '#7BC8A6', '#E8CF8F', '#9DB8AC', '#C3B6EB'];
export const avatarTones = [tones.green, tones.blue, tones.purple, tones.yellow];

const statusDots = useTheme('autumn')
  ? { blue: '#4F86C6', orange: '#E07B2E', green: '#2F8F4E', yellow: '#D99A1E', purple: '#8E6FC7', gray: '#8D969E', red: '#D1493F' }
  : useTheme('monochrome')
    ? { blue: '#D7D7D7', orange: '#7A7A7A', green: '#4D4D4D', yellow: '#7A7A7A', purple: '#4D4D4D', gray: '#D7D7D7', red: '#7A7A7A' }
    : { blue: '#A9CBEA', orange: '#F2C9A5', green: '#7BC8A6', yellow: '#E8CF8F', purple: '#C3B6EB', gray: '#9DB8AC', red: '#E9B9B9' };
export const documentStatusDots = useTheme('autumn')
  ? { active: '#2F8F4E', expired: '#D1493F', replaced: '#8D969E' }
  : useTheme('monochrome')
    ? { active: '#4D4D4D', expired: '#7A7A7A', replaced: '#D7D7D7' }
    : { active: '#7BC8A6', expired: '#E9B9B9', replaced: '#9DB8AC' };

export const caseStatus = {
  'New': { tone: tones.blue, dot: statusDots.blue },
  'Assigned': { tone: tones.orange, dot: statusDots.orange },
  'In Progress': { tone: tones.green, dot: statusDots.green },
  'On Hold': { tone: tones.yellow, dot: statusDots.yellow },
  'Waiting with customer': { tone: tones.purple, dot: statusDots.purple },
  'Closed': { tone: tones.gray, dot: statusDots.gray },
  'Cancelled': { tone: tones.red, dot: statusDots.red },
};
export type CaseStatus = keyof typeof caseStatus;

export const taskStatus = {
  'Not Started': { tone: tones.blue, dot: statusDots.blue },
  'Started': { tone: tones.green, dot: statusDots.green },
  'Completed': { tone: tones.gray, dot: statusDots.gray },
  'Deferred': { tone: tones.yellow, dot: statusDots.yellow },
  'Canceled': { tone: tones.red, dot: statusDots.red },
};
export type TaskStatus = keyof typeof taskStatus;

export const priority = {
  High: { label: 'Cao', dot: useTheme('autumn') ? '#D1493F' : useTheme('monochrome') ? '#161616' : '#E0645C' },
  Normal: { label: 'Trung bình', dot: useTheme('autumn') ? '#D99A1E' : useTheme('monochrome') ? '#7A7A7A' : '#E8CF8F' },
  Low: { label: 'Thấp', dot: useTheme('autumn') ? '#8D969E' : useTheme('monochrome') ? '#D7D7D7' : '#9DB8AC' },
};
