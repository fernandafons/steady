import { Interval } from './types';

export const duration = (i: Interval) => i.end - i.start;

export const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

export const contains = (outer: Interval, inner: Interval) =>
  inner.start >= outer.start && inner.end <= outer.end;

/** Sort and merge overlapping or touching intervals. */
export function mergeIntervals(intervals: Interval[]): Interval[] {
  const sorted = [...intervals].filter((i) => i.end > i.start).sort((a, b) => a.start - b.start);
  const merged: Interval[] = [];
  for (const cur of sorted) {
    const last = merged[merged.length - 1];
    if (last && cur.start <= last.end) {
      last.end = Math.max(last.end, cur.end);
    } else {
      merged.push({ ...cur });
    }
  }
  return merged;
}

/** `range` minus every interval in `busy`. */
export function subtractIntervals(range: Interval, busy: Interval[]): Interval[] {
  const free: Interval[] = [];
  let cursor = range.start;
  for (const b of mergeIntervals(busy)) {
    if (b.end <= cursor) continue;
    if (b.start >= range.end) break;
    if (b.start > cursor) free.push({ start: cursor, end: Math.min(b.start, range.end) });
    cursor = Math.max(cursor, b.end);
  }
  if (cursor < range.end) free.push({ start: cursor, end: range.end });
  return free;
}
