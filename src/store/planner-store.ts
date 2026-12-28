import { create } from 'zustand';

import { Activity, WorkShift } from '@/domain/types';
import { newId, shiftWeekId } from '@/domain/week';
import { readKv, writeKv } from './db';

const KV_KEY = 'planner';

interface PersistedPlanner {
  shiftsByWeek: Record<string, WorkShift[]>;
  activities: Activity[];
}

interface PlannerState extends PersistedPlanner {
  hydrated: boolean;
  hydrate: () => Promise<void>;
  addShift: (weekId: string, shift: Omit<WorkShift, 'id'> & { id?: string }) => void;
  updateShift: (weekId: string, shift: WorkShift) => void;
  removeShift: (weekId: string, shiftId: string) => void;
  copyWeek: (fromWeekId: string, toWeekId: string) => void;
  addActivity: (activity: Omit<Activity, 'id'> & { id?: string }) => void;
  removeActivity: (activityId: string) => void;
}

async function persist(state: PersistedPlanner) {
  await writeKv(KV_KEY, JSON.stringify(state));
}

function snapshot(state: PlannerState): PersistedPlanner {
  return { shiftsByWeek: state.shiftsByWeek, activities: state.activities };
}

export const usePlannerStore = create<PlannerState>((set, get) => ({
  hydrated: false,
  shiftsByWeek: {},
  activities: [],

  hydrate: async () => {
    try {
      const raw = await readKv(KV_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as PersistedPlanner;
        set({
          shiftsByWeek: parsed.shiftsByWeek ?? {},
          activities: parsed.activities ?? [],
          hydrated: true,
        });
        return;
      }
    } catch {
      // First launch or a corrupt row — start empty.
    }
    set({ hydrated: true });
  },

  addShift: (weekId, shift) => {
    const next: WorkShift = { ...shift, id: shift.id ?? newId() };
    set((s) => ({
      shiftsByWeek: {
        ...s.shiftsByWeek,
        [weekId]: [...(s.shiftsByWeek[weekId] ?? []), next].sort((a, b) => a.start - b.start),
      },
    }));
    void persist(snapshot(get()));
  },

  updateShift: (weekId, shift) => {
    set((s) => ({
      shiftsByWeek: {
        ...s.shiftsByWeek,
        [weekId]: (s.shiftsByWeek[weekId] ?? [])
          .map((x) => (x.id === shift.id ? shift : x))
          .sort((a, b) => a.start - b.start),
      },
    }));
    void persist(snapshot(get()));
  },

  removeShift: (weekId, shiftId) => {
    set((s) => ({
      shiftsByWeek: {
        ...s.shiftsByWeek,
        [weekId]: (s.shiftsByWeek[weekId] ?? []).filter((x) => x.id !== shiftId),
      },
    }));
    void persist(snapshot(get()));
  },

  copyWeek: (fromWeekId, toWeekId) => {
    const source = get().shiftsByWeek[fromWeekId] ?? [];
    set((s) => ({
      shiftsByWeek: {
        ...s.shiftsByWeek,
        [toWeekId]: source.map((shift) => ({ ...shift, id: newId() })),
      },
    }));
    void persist(snapshot(get()));
  },

  addActivity: (activity) => {
    const next: Activity = {
      ...activity,
      id: activity.id ?? newId(),
      subActivities: activity.subActivities ?? [],
    };
    set((s) => ({ activities: [...s.activities, next] }));
    void persist(snapshot(get()));
  },

  removeActivity: (activityId) => {
    set((s) => ({ activities: s.activities.filter((a) => a.id !== activityId) }));
    void persist(snapshot(get()));
  },
}));

export function previousWeekId(weekId: string): string {
  return shiftWeekId(weekId, -1);
}
