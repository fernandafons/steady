import { describe, expect, it } from '@jest/globals';
import { activityWeeklyMinutes } from '../activities';
import { buildWeekConstraints, placeSleep } from '../constraints';
import { mergeIntervals, subtractIntervals } from '../intervals';
import { at } from '../test-utils';
import { Activity, DEFAULT_PREFERENCES, ScheduledBlock } from '../types';
import { validatePlan } from '../validator';

const prefs = DEFAULT_PREFERENCES;

const jobHunt: Activity = {
  id: 'job',
  name: 'Job hunt',
  color: '#9AB0C4',
  priority: 1,
  minBlockMinutes: 30,
  maxBlockMinutes: 120,
  subActivities: [
    { id: 'apply', name: 'Apply for jobs', weeklyMinutes: 180 },
    { id: 'leetcode', name: 'Practice LeetCode', weeklyMinutes: 120 },
    { id: 'network', name: 'Network', weeklyMinutes: 60 },
  ],
};

const gym: Activity = {
  id: 'gym',
  name: 'Gym',
  color: '#8FA89B',
  priority: 1,
  weeklyMinutes: 180,
  minBlockMinutes: 45,
  maxBlockMinutes: 90,
  subActivities: [],
};

const block = (b: Partial<ScheduledBlock> & Pick<ScheduledBlock, 'start' | 'end'>): ScheduledBlock => ({
  id: Math.random().toString(36).slice(2),
  activityId: 'gym',
  status: 'planned',
  ...b,
});

describe('activities', () => {
  it('sums sub-activities into the parent total', () => {
    expect(activityWeeklyMinutes(jobHunt)).toBe(360);
  });
  it('uses its own estimate when there are no sub-activities', () => {
    expect(activityWeeklyMinutes(gym)).toBe(180);
  });
});

describe('intervals', () => {
  it('merges overlapping and touching intervals', () => {
    expect(mergeIntervals([{ start: 5, end: 10 }, { start: 0, end: 5 }, { start: 20, end: 30 }])).toEqual([
      { start: 0, end: 10 },
      { start: 20, end: 30 },
    ]);
  });
  it('subtracts busy time from a range', () => {
    expect(subtractIntervals({ start: 0, end: 100 }, [{ start: 10, end: 20 }, { start: 50, end: 120 }])).toEqual([
      { start: 0, end: 10 },
      { start: 20, end: 50 },
    ]);
  });
});

describe('sleep placement', () => {
  it('uses the preferred bedtime when nothing is in the way', () => {
    const tuesdayNight = placeSleep([], prefs).find((s) => s.start === at('tue', '23:00'));
    expect(tuesdayNight).toMatchObject({ end: at('wed', '06:30'), short: false });
  });

  it('pushes sleep later after a late shift', () => {
    const lateShift = { start: at('tue', '15:00'), end: at('tue', '23:30') };
    const night = placeSleep([lateShift], prefs).find((s) => s.start > at('tue', '12:00') && s.start < at('wed', '12:00'));
    // 23:30 + 30 min wind-down = 00:00, then 7h30 of sleep
    expect(night).toMatchObject({ start: at('wed', '00:00'), end: at('wed', '07:30'), short: false });
  });

  it('pulls sleep earlier before an early shift', () => {
    const earlyShift = { start: at('wed', '06:00'), end: at('wed', '14:00') };
    const night = placeSleep([earlyShift], prefs).find((s) => s.end <= at('wed', '06:00') && s.end > at('tue', '20:00'));
    // must be up at 05:30 -> in bed by 22:00
    expect(night).toMatchObject({ start: at('tue', '22:00'), end: at('wed', '05:30'), short: false });
  });

  it('flags short sleep between a late close and an early open', () => {
    const close = { start: at('tue', '16:00'), end: at('wed', '00:00') };
    const open = { start: at('wed', '07:00'), end: at('wed', '15:00') };
    const night = placeSleep([close, open], prefs).find((s) => s.start === at('wed', '00:30'));
    expect(night).toMatchObject({ end: at('wed', '06:30'), short: true });
  });
});

describe('free windows', () => {
  it('excludes shifts, commute, buffers and sleep', () => {
    const { freeWindows } = buildWeekConstraints({
      shifts: [{ id: 's1', start: at('mon', '09:00'), end: at('mon', '17:00'), commuteBeforeMinutes: 30, commuteAfterMinutes: 30 }],
      events: [],
      preferences: prefs,
    });
    const monday = freeWindows.filter((w) => w.start >= at('mon', '00:00') && w.end <= at('tue', '00:00'));
    expect(monday).toEqual([
      { start: at('mon', '07:00'), end: at('mon', '08:20') }, // wake 06:30 + 30, until commute - buffer
      { start: at('mon', '17:40'), end: at('mon', '22:30') }, // after commute + buffer, until wind-down
    ]);
  });
});

describe('validatePlan', () => {
  const freeWindows = [{ start: at('mon', '18:00'), end: at('mon', '22:00') }];
  const base = { activities: [gym, jobHunt], freeWindows, bufferMinutes: 10 };

  it('accepts a valid block', () => {
    const r = validatePlan({ ...base, proposed: [block({ start: at('mon', '18:00'), end: at('mon', '19:00') })] });
    expect(r.accepted).toHaveLength(1);
    expect(r.rejected).toHaveLength(0);
  });

  it('rejects blocks outside free time', () => {
    const r = validatePlan({ ...base, proposed: [block({ start: at('mon', '12:00'), end: at('mon', '13:00') })] });
    expect(r.rejected[0].reason).toBe('outside-free-time');
  });

  it('rejects overlaps, honouring the buffer', () => {
    const r = validatePlan({
      ...base,
      proposed: [
        block({ start: at('mon', '18:00'), end: at('mon', '19:00') }),
        block({ activityId: 'job', subActivityId: 'apply', start: at('mon', '19:05'), end: at('mon', '20:00') }),
      ],
    });
    expect(r.rejected.map((x) => x.reason)).toEqual(['overlaps-another-block']);
  });

  it('enforces block length limits', () => {
    const r = validatePlan({ ...base, proposed: [block({ start: at('mon', '18:00'), end: at('mon', '18:20') })] });
    expect(r.rejected[0].reason).toBe('too-short');
  });

  it('requires a sub-activity when the activity has them', () => {
    const r = validatePlan({ ...base, proposed: [block({ activityId: 'job', start: at('mon', '18:00'), end: at('mon', '19:00') })] });
    expect(r.rejected[0].reason).toBe('missing-sub-activity');
  });

  it('stops an activity going past its weekly target', () => {
    const wide = [{ start: at('mon', '08:00'), end: at('mon', '22:00') }];
    const r = validatePlan({
      ...base,
      freeWindows: wide,
      proposed: [
        block({ start: at('mon', '08:00'), end: at('mon', '09:30') }),
        block({ start: at('mon', '10:00'), end: at('mon', '11:30') }),
        block({ start: at('mon', '12:00'), end: at('mon', '13:00') }), // 240 > 180 + 15
      ],
    });
    expect(r.accepted).toHaveLength(2);
    expect(r.rejected[0].reason).toBe('exceeds-weekly-target');
  });

  it('rejects unknown activities and broken intervals', () => {
    const r = validatePlan({
      ...base,
      proposed: [
        block({ activityId: 'nope', start: at('mon', '18:00'), end: at('mon', '19:00') }),
        block({ start: at('mon', '20:00'), end: at('mon', '19:00') }),
      ],
    });
    expect(r.rejected.map((x) => x.reason).sort()).toEqual(['invalid-interval', 'unknown-activity']);
  });
});
