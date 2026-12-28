import { Interval, MINUTES_PER_DAY, MINUTES_PER_WEEK, WeekMinute, WorkShift } from './types';

export const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function startOfWeekMonday(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0 = Sunday
  const offset = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + offset);
  return d;
}

export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function weekIdFromDate(date: Date): string {
  return toISODate(startOfWeekMonday(date));
}

export function shiftWeekId(weekId: string, deltaWeeks: number): string {
  const d = parseISODate(weekId);
  d.setDate(d.getDate() + deltaWeeks * 7);
  return toISODate(d);
}

export function dateOnWeek(weekId: string, dayIndex: number): Date {
  const d = parseISODate(weekId);
  d.setDate(d.getDate() + dayIndex);
  return d;
}

export function dayIndexFromDate(date: Date): number {
  const day = date.getDay();
  return day === 0 ? 6 : day - 1;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatWeekRange(weekId: string): string {
  const start = parseISODate(weekId);
  const end = dateOnWeek(weekId, 6);
  if (start.getMonth() === end.getMonth()) {
    return `${start.getDate()}–${end.getDate()} ${MONTHS[start.getMonth()]}`;
  }
  return `${start.getDate()} ${MONTHS[start.getMonth()]} – ${end.getDate()} ${MONTHS[end.getMonth()]}`;
}

export function formatDayHeading(weekId: string, dayIndex: number): string {
  const d = dateOnWeek(weekId, dayIndex);
  return `${DAY_LABELS[dayIndex]} ${d.getDate()}`;
}

export function minutesOfDay(wm: WeekMinute): number {
  return ((wm % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
}

export function dayIndexOf(wm: WeekMinute): number {
  return Math.floor(wm / MINUTES_PER_DAY);
}

export function formatClock(minutesFromMidnight: number): string {
  const wrapped = ((minutesFromMidnight % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function toWeekMinute(dayIndex: number, minutesFromMidnight: number): WeekMinute {
  return dayIndex * MINUTES_PER_DAY + minutesFromMidnight;
}

/** If end is at or before start, the shift runs overnight into the next day. */
export function shiftInterval(dayIndex: number, startClock: number, endClock: number): Interval {
  const start = toWeekMinute(dayIndex, startClock);
  let end = toWeekMinute(dayIndex, endClock);
  if (end <= start) end += MINUTES_PER_DAY;
  return { start, end: Math.min(end, MINUTES_PER_WEEK) };
}

export function formatShiftTimes(shift: WorkShift): string {
  const start = formatClock(minutesOfDay(shift.start));
  const end = formatClock(minutesOfDay(shift.end));
  const overnight = dayIndexOf(shift.end) !== dayIndexOf(shift.start);
  return overnight ? `${start}–${end}+` : `${start}–${end}`;
}

export function clipToDay(interval: Interval, dayIndex: number): Interval | null {
  const dayStart = dayIndex * MINUTES_PER_DAY;
  const dayEnd = dayStart + MINUTES_PER_DAY;
  const start = Math.max(interval.start, dayStart);
  const end = Math.min(interval.end, dayEnd);
  if (end <= start) return null;
  return { start, end };
}

export function shiftsOnDay(shifts: WorkShift[], dayIndex: number): WorkShift[] {
  return shifts
    .filter((s) => clipToDay(s, dayIndex) !== null)
    .sort((a, b) => a.start - b.start);
}
