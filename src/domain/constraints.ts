import { mergeIntervals, overlaps, subtractIntervals } from './intervals';
import {
  FixedEvent,
  Interval,
  MINUTES_PER_DAY,
  MINUTES_PER_WEEK,
  Preferences,
  ScheduledBlock,
  WorkShift,
} from './types';

export interface SleepSlot extends Interval {
  /** True when the full sleep target could not fit between commitments. */
  short: boolean;
}

export interface WeekConstraints {
  commitments: Interval[]; // shifts incl. commute, fixed events, pinned blocks
  sleep: SleepSlot[];
  freeWindows: Interval[];
}

export interface ConstraintInput {
  shifts: WorkShift[];
  events: FixedEvent[];
  pinnedBlocks?: ScheduledBlock[];
  preferences: Preferences;
  /** Free windows shorter than this are discarded. */
  minWindowMinutes?: number;
}

export function commitmentsOf(input: ConstraintInput): Interval[] {
  return mergeIntervals([
    ...input.shifts.map((s) => ({
      start: s.start - s.commuteBeforeMinutes,
      end: s.end + s.commuteAfterMinutes,
    })),
    ...input.events.map(({ start, end }) => ({ start, end })),
    ...(input.pinnedBlocks ?? []).map(({ start, end }) => ({ start, end })),
  ]);
}

/**
 * Place one sleep slot per night, anchored to the preferred bedtime but
 * pushed later by evening commitments and earlier by morning ones.
 *
 * Night n is the night that starts on day n (Mon = 0). Night -1 covers the
 * early hours of Monday morning.
 */
export function placeSleep(commitments: Interval[], prefs: Preferences): SleepSlot[] {
  const slots: SleepSlot[] = [];

  for (let night = -1; night < 7; night++) {
    const desiredBed = night * MINUTES_PER_DAY + prefs.bedtimeMinute;
    let bed = desiredBed;
    let wake = bed + prefs.sleepMinutes;
    let short = false;
    // Limits accumulate across passes so a later pass never undoes an earlier one.
    let earliestBed = -Infinity;
    let latestWake = Infinity;

    // Re-check a few times: moving sleep can expose a new conflict.
    for (let pass = 0; pass < 4; pass++) {
      const zone = { start: bed - prefs.windDownMinutes, end: wake + prefs.wakeUpMinutes };
      const conflicts = commitments.filter((c) => overlaps(c, zone));
      if (conflicts.length === 0) break;

      for (const c of conflicts) {
        if (c.start < bed) earliestBed = Math.max(earliestBed, c.end + prefs.windDownMinutes);
        else latestWake = Math.min(latestWake, c.start - prefs.wakeUpMinutes);
      }

      bed = Math.max(desiredBed, earliestBed);
      wake = bed + prefs.sleepMinutes;

      if (wake > latestWake) {
        // Try sleeping earlier so the morning commitment still fits.
        const earlierBed = latestWake - prefs.sleepMinutes;
        if (earlierBed >= earliestBed) {
          bed = earlierBed;
          wake = latestWake;
        } else {
          bed = earliestBed;
          wake = latestWake;
          short = true;
          break;
        }
      }
    }

    const slot = {
      start: Math.max(0, bed),
      end: Math.min(MINUTES_PER_WEEK, wake),
      short,
    };
    if (slot.end > slot.start) slots.push(slot);
  }

  return slots;
}

export function buildWeekConstraints(input: ConstraintInput): WeekConstraints {
  const { preferences: prefs } = input;
  const minWindow = input.minWindowMinutes ?? 15;
  const commitments = commitmentsOf(input);
  const sleep = placeSleep(commitments, prefs);

  // Commitments get a buffer; sleep gets its wind-down and wake-up time protected.
  const busy = [
    ...commitments.map((c) => ({
      start: c.start - prefs.bufferMinutes,
      end: c.end + prefs.bufferMinutes,
    })),
    ...sleep.map((s) => ({
      start: s.start - prefs.windDownMinutes,
      end: s.end + prefs.wakeUpMinutes,
    })),
  ];

  const freeWindows = subtractIntervals({ start: 0, end: MINUTES_PER_WEEK }, busy).filter(
    (w) => w.end - w.start >= minWindow,
  );

  return { commitments, sleep, freeWindows };
}
