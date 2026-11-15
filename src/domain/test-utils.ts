import { MINUTES_PER_DAY, WeekMinute } from './types';

export const DAYS = { mon: 0, tue: 1, wed: 2, thu: 3, fri: 4, sat: 5, sun: 6 } as const;

/** at('tue', '18:30') -> minutes since Monday 00:00 */
export function at(day: keyof typeof DAYS, hhmm: string): WeekMinute {
  const [h, m] = hhmm.split(':').map(Number);
  return DAYS[day] * MINUTES_PER_DAY + h * 60 + m;
}
