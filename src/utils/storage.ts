import defaultScheduleJson from '../data/defaultSchedule.json';
import {
  DailyChecklist,
  DayOverrideMap,
  ExerciseLogEntry,
  PeriodKey,
  ScheduleData,
  WeeklyReviewEntry,
} from '../types';
import { validateScheduleJson } from './domain';

const STORAGE_PREFIX = 'meu_app_treino_v1_';

const KEYS = {
  SCHEDULE: `${STORAGE_PREFIX}schedule`,
  PERIOD: `${STORAGE_PREFIX}period`,
  RAINY_MODE_PREFIX: `${STORAGE_PREFIX}rainy_`,
  CHECKLISTS: `${STORAGE_PREFIX}checklists`,
  EXERCISE_LOGS: `${STORAGE_PREFIX}exercise_logs`,
  DAY_OVERRIDES_PREFIX: `${STORAGE_PREFIX}day_overrides_`,
  WEEKLY_REVIEWS: `${STORAGE_PREFIX}weekly_reviews`,
};

const defaultSchedule = defaultScheduleJson as unknown as ScheduleData;

function safeGetItem(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSetItem(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function safeRemoveItem(key: string): void {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore errors
  }
}

export function loadSchedule(): ScheduleData {
  const raw = safeGetItem(KEYS.SCHEDULE);
  if (!raw) {
    return structuredClone(defaultSchedule);
  }
  const result = validateScheduleJson(raw);
  if (result.valid && result.data) {
    return result.data;
  }
  return structuredClone(defaultSchedule);
}

export function saveSchedule(data: ScheduleData): void {
  safeSetItem(KEYS.SCHEDULE, JSON.stringify(data));
}

export function resetScheduleToDefault(): ScheduleData {
  safeRemoveItem(KEYS.SCHEDULE);
  return structuredClone(defaultSchedule);
}

export function loadPeriod(): PeriodKey {
  const raw = safeGetItem(KEYS.PERIOD);
  if (raw === 'aulas_ballet' || raw === 'ferias_ballet') {
    return raw;
  }
  return 'aulas_ballet';
}

export function savePeriod(p: PeriodKey): void {
  safeSetItem(KEYS.PERIOD, p);
}

export function loadRainyMode(dateISO: string): boolean {
  const raw = safeGetItem(`${KEYS.RAINY_MODE_PREFIX}${dateISO}`);
  return raw === 'true';
}

export function saveRainyMode(dateISO: string, rainy: boolean): void {
  safeSetItem(`${KEYS.RAINY_MODE_PREFIX}${dateISO}`, String(rainy));
}

export function loadChecklists(): Record<string, DailyChecklist> {
  const raw = safeGetItem(KEYS.CHECKLISTS);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function saveChecklistForDate(
  dateISO: string,
  checklist: DailyChecklist,
): void {
  const all = loadChecklists();
  all[dateISO] = checklist;
  safeSetItem(KEYS.CHECKLISTS, JSON.stringify(all));
}

export function loadExerciseLogs(): ExerciseLogEntry[] {
  const raw = safeGetItem(KEYS.EXERCISE_LOGS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveExerciseLog(entry: ExerciseLogEntry): ExerciseLogEntry[] {
  const current = loadExerciseLogs();
  const existingIdx = current.findIndex(
    (item) =>
      item.id === entry.id ||
      (item.dateISO === entry.dateISO &&
        item.exerciseId === entry.exerciseId &&
        item.blockId === entry.blockId),
  );
  let updated: ExerciseLogEntry[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = entry;
  } else {
    updated = [entry, ...current];
  }
  safeSetItem(KEYS.EXERCISE_LOGS, JSON.stringify(updated));
  return updated;
}

export function loadDayOverrides(period: PeriodKey): DayOverrideMap {
  const raw = safeGetItem(`${KEYS.DAY_OVERRIDES_PREFIX}${period}`);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

export function saveDayOverrides(
  period: PeriodKey,
  overrides: DayOverrideMap,
): void {
  safeSetItem(
    `${KEYS.DAY_OVERRIDES_PREFIX}${period}`,
    JSON.stringify(overrides),
  );
}

export function loadWeeklyReviews(): WeeklyReviewEntry[] {
  const raw = safeGetItem(KEYS.WEEKLY_REVIEWS);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWeeklyReview(
  entry: WeeklyReviewEntry,
): WeeklyReviewEntry[] {
  const current = loadWeeklyReviews();
  const existingIdx = current.findIndex(
    (r) => r.id === entry.id || r.dateISO === entry.dateISO,
  );
  let updated: WeeklyReviewEntry[];
  if (existingIdx >= 0) {
    updated = [...current];
    updated[existingIdx] = entry;
  } else {
    updated = [entry, ...current];
  }
  safeSetItem(KEYS.WEEKLY_REVIEWS, JSON.stringify(updated));
  return updated;
}
