export type DayKey =
  | 'segunda'
  | 'terca'
  | 'quarta'
  | 'quinta'
  | 'sexta'
  | 'sabado'
  | 'domingo';

export type PeriodKey = 'aulas_ballet' | 'ferias_ballet';

export type TabKey = 'hoje' | 'semana' | 'reavaliacao' | 'cronograma';

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  intensity: string;
  restSeconds: number;
  notes: string;
}

export interface WorkoutBlock {
  id: string;
  name: string;
  durationMin: number;
  focus: string;
  warmup: string;
  exercises: Exercise[];
}

export interface DayPlan {
  bike: string;
  gymBlockId: string | null;
  gymTime: string | null;
  ballet: string | null;
  extra: string;
}

export interface SchedulePeriod {
  label: string;
  days: Record<DayKey, DayPlan>;
}

export interface RainyDayRoutine {
  title: string;
  description: string;
  items: string[];
}

export interface ScheduleData {
  version: string;
  cycleName: string;
  workHours: {
    start: string;
    end: string;
  };
  commute: {
    distanceOneWayKm: number;
    distanceTotalKm: number;
    rainyDayRoutine: RainyDayRoutine;
  };
  workoutBlocks: Record<string, WorkoutBlock>;
  schedules: Record<PeriodKey, SchedulePeriod>;
}

export interface SetRecord {
  setIndex: number;
  weightKg: number;
  completed: boolean;
  goodSpeed?: boolean;
}

export interface ExerciseLogEntry {
  id: string;
  dateISO: string; // YYYY-MM-DD
  exerciseId: string;
  blockId: string;
  sets: SetRecord[];
  topWeightKg: number;
  goodSpeed: boolean;
}

export interface DailyChecklist {
  bike: boolean;
  gym: boolean;
  ballet: boolean;
  nutrition: boolean;
  rainyRoutine?: boolean;
}

export interface WeeklyReviewEntry {
  id: string;
  dateISO: string;
  legFatigue: 1 | 2 | 3 | 4 | 5;
  bikeSpeedScore: number;
  bikeSpeedNotes: string;
  balletStabilityScore: number;
  balletStabilityNotes: string;
}

export type DayOverrideMap = Partial<Record<DayKey, Partial<DayPlan>>>;

export interface ActiveRestTimer {
  isRunning: boolean;
  remainingSeconds: number;
  totalSeconds: number;
  label: string;
  soundEnabled: boolean;
}
