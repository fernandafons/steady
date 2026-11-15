/**
 * Core domain types for Disciplan.
 *
 * Time model: every point in a week is a `WeekMinute` — minutes since
 * Monday 00:00 local time (0 … 10_080). This keeps the scheduler pure,
 * timezone-free and trivially testable. Conversion to real dates happens
 * only at the UI / notification edge.
 */

export type WeekMinute = number;

export const MINUTES_PER_DAY = 24 * 60;
export const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;

export interface Interval {
  start: WeekMinute;
  end: WeekMinute; // exclusive
}

export type Priority = 1 | 2 | 3; // 1 = highest

export type TimeBucket = 'morning' | 'afternoon' | 'evening' | 'night';

export interface SubActivity {
  id: string;
  name: string;
  /** Minutes per week. */
  weeklyMinutes: number;
}

export interface Activity {
  id: string;
  name: string;
  color: string;
  icon?: string;
  priority: Priority;
  /** Used only when there are no sub-activities. */
  weeklyMinutes?: number;
  subActivities: SubActivity[];
  minBlockMinutes: number;
  maxBlockMinutes: number;
  preferredBuckets?: TimeBucket[];
  archived?: boolean;
}

export interface WorkShift {
  id: string;
  start: WeekMinute;
  end: WeekMinute;
  commuteBeforeMinutes: number;
  commuteAfterMinutes: number;
}

export interface FixedEvent {
  id: string;
  title: string;
  start: WeekMinute;
  end: WeekMinute;
}

export type BlockStatus = 'planned' | 'done' | 'skipped';

export interface ScheduledBlock {
  id: string;
  activityId: string;
  subActivityId?: string;
  start: WeekMinute;
  end: WeekMinute;
  status: BlockStatus;
  pinned?: boolean;
  /** One-line explanation from the planner, shown in the preview. */
  reason?: string;
}

export interface Preferences {
  sleepMinutes: number; // default 450 (7h30)
  /** Preferred bedtime as minutes after midnight, e.g. 23:00 = 1380. */
  bedtimeMinute: number;
  windDownMinutes: number; // gap between last commitment and sleep
  wakeUpMinutes: number; // gap between waking and first commitment
  bufferMinutes: number; // gap between blocks
  notificationLeadMinutes: number;
}

export const DEFAULT_PREFERENCES: Preferences = {
  sleepMinutes: 7 * 60 + 30,
  bedtimeMinute: 23 * 60,
  windDownMinutes: 30,
  wakeUpMinutes: 30,
  bufferMinutes: 10,
  notificationLeadMinutes: 10,
};
