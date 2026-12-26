import { TODAY } from './data/mock';

export type Range = { from: Date; to: Date };
const pad = (n: number) => String(n).padStart(2, '0');
export const fmt = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}`;
export const addDays = (n: number) => new Date(TODAY.getFullYear(), TODAY.getMonth(), TODAY.getDate() + n);
export const rangeText = ({ from, to }: Range) => (from.getTime() === to.getTime() ? fmt(from) : `${fmt(from)} – ${fmt(to)}`);
export const inRange = (d: Date, r: Range) => d >= r.from && d <= r.to;

/** Lấy phần ngày từ chuỗi "08:15 · 07/12/2026" hoặc "07/12/2026". */
export function parseDay(s: string): Date | null {
  const m = /(\d{1,2})\/(\d{1,2})\/(\d{4})\s*$/.exec(s);
  if (!m) return null;
  const d = new Date(+m[3], +m[2] - 1, +m[1]);
  return d.getMonth() === +m[2] - 1 ? d : null;
}

export const PRESETS = {
  today: { label: 'Hôm nay', from: TODAY, to: TODAY },
  yesterday: { label: 'Hôm qua', from: addDays(-1), to: addDays(-1) },
  tomorrow: { label: 'Ngày mai', from: addDays(1), to: addDays(1) },
  last7: { label: '7 ngày qua', from: addDays(-6), to: TODAY },
  week: { label: 'Tuần này', from: addDays(-((TODAY.getDay()+6)%7)), to: addDays(6-((TODAY.getDay()+6)%7)) },
  month: { label: 'Tháng này', from: new Date(TODAY.getFullYear(), TODAY.getMonth(), 1), to: new Date(TODAY.getFullYear(), TODAY.getMonth()+1, 0) },
};
export type PresetKey = keyof typeof PRESETS;
