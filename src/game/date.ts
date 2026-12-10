// =============================================================
// date.ts  日付の道具
// 日付は "2026-12-08" のような文字列で扱う（文字列のまま大小比較できる）
// =============================================================

export type DateStr = string;

export const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

export function toDateStr(date: Date): DateStr {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDate(dateStr: DateStr): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(dateStr: DateStr, n: number): DateStr {
  const date = parseDate(dateStr);
  date.setDate(date.getDate() + n);
  return toDateStr(date);
}

/** 0 = 日曜, 1 = 月曜, … 6 = 土曜 */
export function weekdayOf(dateStr: DateStr): number {
  return parseDate(dateStr).getDay();
}

/** "2026-12-08" → "12/8（火）" */
export function formatDate(dateStr: DateStr): string {
  const d = parseDate(dateStr);
  return `${d.getMonth() + 1}/${d.getDate()}（${WEEKDAYS[d.getDay()]}）`;
}

/** from から to まで あと何日か */
export function daysBetween(from: DateStr, to: DateStr): number {
  return Math.round((parseDate(to).getTime() - parseDate(from).getTime()) / 86400000);
}

/** "7:00" と "13:00" を正しく並べるための文字（時間なしは最後） */
export function timeKey(t: string | null | undefined): string {
  if (!t) return '99:99';
  const [h, m] = t.split(':');
  return `${h.padStart(2, '0')}:${m}`;
}
