import { describe, expect, it } from '@jest/globals';

import { MINUTES_PER_DAY } from '../types';
import {
  clipToDay,
  dayIndexFromDate,
  formatClock,
  formatShiftTimes,
  shiftInterval,
  shiftWeekId,
  startOfWeekMonday,
  toWeekMinute,
  weekIdFromDate,
} from '../week';

describe('week helpers', () => {
  it('treats Monday as the start of the week', () => {
    expect(weekIdFromDate(new Date(2026, 10, 21))).toBe('2026-11-16'); // Sat
    expect(weekIdFromDate(new Date(2026, 10, 16))).toBe('2026-11-16'); // Mon
    expect(weekIdFromDate(new Date(2026, 10, 22))).toBe('2026-11-16'); // Sun
    expect(startOfWeekMonday(new Date(2026, 10, 22)).getDate()).toBe(16);
  });

  it('moves by whole weeks', () => {
    expect(shiftWeekId('2026-11-16', 1)).toBe('2026-11-23');
    expect(shiftWeekId('2026-11-16', -1)).toBe('2026-11-09');
  });

  it('maps Sunday to day index 6', () => {
    expect(dayIndexFromDate(new Date(2026, 10, 16))).toBe(0);
    expect(dayIndexFromDate(new Date(2026, 10, 22))).toBe(6);
  });

  it('formats clocks with padded hours', () => {
    expect(formatClock(9 * 60)).toBe('09:00');
    expect(formatClock(15 * 60 + 30)).toBe('15:30');
  });

  it('wraps overnight shifts into the next day', () => {
    const { start, end } = shiftInterval(1, 22 * 60, 6 * 60);
    expect(start).toBe(toWeekMinute(1, 22 * 60));
    expect(end).toBe(toWeekMinute(2, 6 * 60));
  });

  it('clips a shift onto the days it covers', () => {
    const shift = { start: toWeekMinute(0, 22 * 60), end: toWeekMinute(1, 6 * 60) };
    expect(clipToDay(shift, 0)).toEqual({ start: toWeekMinute(0, 22 * 60), end: MINUTES_PER_DAY });
    expect(clipToDay(shift, 1)).toEqual({ start: MINUTES_PER_DAY, end: toWeekMinute(1, 6 * 60) });
    expect(clipToDay(shift, 2)).toBeNull();
  });

  it('marks overnight times with a plus', () => {
    const shift = {
      id: '1',
      start: toWeekMinute(4, 22 * 60),
      end: toWeekMinute(5, 6 * 60),
      commuteBeforeMinutes: 0,
      commuteAfterMinutes: 0,
    };
    expect(formatShiftTimes(shift)).toBe('22:00–06:00+');
  });
});
