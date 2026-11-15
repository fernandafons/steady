import { targetMinutes } from './activities';
import { contains, duration } from './intervals';
import { Activity, Interval, ScheduledBlock } from './types';

export type RejectionReason =
  | 'unknown-activity'
  | 'missing-sub-activity'
  | 'unknown-sub-activity'
  | 'invalid-interval'
  | 'outside-free-time'
  | 'too-short'
  | 'too-long'
  | 'overlaps-another-block'
  | 'exceeds-weekly-target';

export interface Rejection {
  block: ScheduledBlock;
  reason: RejectionReason;
}

export interface ValidationResult {
  accepted: ScheduledBlock[];
  rejected: Rejection[];
}

export interface ValidationInput {
  /** Blocks proposed by the AI planner (or anyone else). */
  proposed: ScheduledBlock[];
  activities: Activity[];
  freeWindows: Interval[];
  bufferMinutes: number;
  /** Allow a small overshoot of weekly targets (e.g. rounding). */
  targetToleranceMinutes?: number;
}

/**
 * The safety net between the AI planner and the user's calendar.
 * Every accepted block is guaranteed to sit in free time, respect block
 * length limits, not collide with another accepted block, and not push an
 * activity past its weekly target. Rejected blocks go to the fallback
 * scheduler.
 */
export function validatePlan(input: ValidationInput): ValidationResult {
  const tolerance = input.targetToleranceMinutes ?? 15;
  const byId = new Map(input.activities.map((a) => [a.id, a]));
  const accepted: ScheduledBlock[] = [];
  const rejected: Rejection[] = [];
  const used = new Map<string, number>(); // target key -> minutes accepted

  const sorted = [...input.proposed].sort((a, b) => a.start - b.start);

  for (const block of sorted) {
    const reject = (reason: RejectionReason) => rejected.push({ block, reason });
    const activity = byId.get(block.activityId);

    if (!activity || activity.archived) {
      reject('unknown-activity');
      continue;
    }
    if (activity.subActivities.length > 0 && !block.subActivityId) {
      reject('missing-sub-activity');
      continue;
    }
    if (block.subActivityId && !activity.subActivities.some((s) => s.id === block.subActivityId)) {
      reject('unknown-sub-activity');
      continue;
    }
    if (!Number.isFinite(block.start) || !Number.isFinite(block.end) || block.end <= block.start) {
      reject('invalid-interval');
      continue;
    }
    if (!input.freeWindows.some((w) => contains(w, block))) {
      reject('outside-free-time');
      continue;
    }

    const len = duration(block);
    if (len < activity.minBlockMinutes) {
      reject('too-short');
      continue;
    }
    if (len > activity.maxBlockMinutes) {
      reject('too-long');
      continue;
    }

    const collides = accepted.some(
      (a) =>
        block.start < a.end + input.bufferMinutes && a.start < block.end + input.bufferMinutes,
    );
    if (collides) {
      reject('overlaps-another-block');
      continue;
    }

    const key = `${block.activityId}:${block.subActivityId ?? ''}`;
    const soFar = used.get(key) ?? 0;
    if (soFar + len > targetMinutes(activity, block.subActivityId) + tolerance) {
      reject('exceeds-weekly-target');
      continue;
    }

    used.set(key, soFar + len);
    accepted.push(block);
  }

  return { accepted, rejected };
}
