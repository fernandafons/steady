import { Activity } from './types';

/**
 * An activity's weekly time: the sum of its sub-activities if it has any,
 * otherwise its own estimate.
 */
export function activityWeeklyMinutes(activity: Activity): number {
  if (activity.subActivities.length > 0) {
    return activity.subActivities.reduce((sum, s) => sum + s.weeklyMinutes, 0);
  }
  return activity.weeklyMinutes ?? 0;
}

/** Weekly minutes for the target the block counts towards (sub-activity or activity). */
export function targetMinutes(activity: Activity, subActivityId?: string): number {
  if (!subActivityId) return activityWeeklyMinutes(activity);
  return activity.subActivities.find((s) => s.id === subActivityId)?.weeklyMinutes ?? 0;
}
