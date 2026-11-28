import { beforeEach, describe, expect, it } from 'vitest';
import defaultScheduleJson from '../data/defaultSchedule.json';
import {
  DailyChecklist,
  ExerciseLogEntry,
  ScheduleData,
  WeeklyReviewEntry,
} from '../types';
import {
  DAYS_ORDER,
  DAY_LABELS,
  buildWeeklyReviewReport,
  formatRestTime,
  getCurrentDayKey,
  getLastWeightForExercise,
  getProgressionSuggestion,
  getTodayISO,
  validateScheduleJson,
} from '../utils/domain';
import {
  loadChecklists,
  loadDayOverrides,
  loadExerciseLogs,
  loadPeriod,
  loadRainyMode,
  loadSchedule,
  loadWeeklyReviews,
  resetScheduleToDefault,
  saveChecklistForDate,
  saveDayOverrides,
  saveExerciseLog,
  savePeriod,
  saveRainyMode,
  saveSchedule,
  saveWeeklyReview,
} from '../utils/storage';

describe('Domain Logic & Utilities', () => {
  describe('DAYS_ORDER & DAY_LABELS', () => {
    it('contains all 7 days in Monday-to-Sunday order', () => {
      expect(DAYS_ORDER).toEqual([
        'segunda',
        'terca',
        'quarta',
        'quinta',
        'sexta',
        'sabado',
        'domingo',
      ]);
      expect(DAY_LABELS.segunda).toEqual({
        short: 'Seg',
        full: 'Segunda-feira',
      });
      expect(DAY_LABELS.domingo).toEqual({ short: 'Dom', full: 'Domingo' });
    });
  });

  describe('getCurrentDayKey & getTodayISO', () => {
    it('maps JS Date.getDay() values correctly to DayKey', () => {
      // 2026-11-22 is Sunday (0)
      expect(getCurrentDayKey(new Date(2026, 10, 22, 12, 0))).toBe('domingo');
      // 2026-11-23 is Monday (1)
      expect(getCurrentDayKey(new Date(2026, 10, 23, 12, 0))).toBe('segunda');
      // 2026-11-24 is Tuesday (2)
      expect(getCurrentDayKey(new Date(2026, 10, 24, 12, 0))).toBe('terca');
      // 2026-11-25 is Wednesday (3)
      expect(getCurrentDayKey(new Date(2026, 10, 25, 12, 0))).toBe('quarta');
      // 2026-11-26 is Thursday (4)
      expect(getCurrentDayKey(new Date(2026, 10, 26, 12, 0))).toBe('quinta');
      // 2026-11-27 is Friday (5)
      expect(getCurrentDayKey(new Date(2026, 10, 27, 12, 0))).toBe('sexta');
      // 2026-11-28 is Saturday (6)
      expect(getCurrentDayKey(new Date(2026, 10, 28, 12, 0))).toBe('sabado');
    });

    it('formats getTodayISO as YYYY-MM-DD in local time', () => {
      const date = new Date(2026, 2, 5, 9, 30); // March 5, 2026
      expect(getTodayISO(date)).toBe('2026-03-05');
    });
  });

  describe('formatRestTime', () => {
    it('formats seconds into MM:SS accurately', () => {
      expect(formatRestTime(180)).toBe('03:00');
      expect(formatRestTime(150)).toBe('02:30');
      expect(formatRestTime(90)).toBe('01:30');
      expect(formatRestTime(210)).toBe('03:30');
      expect(formatRestTime(0)).toBe('00:00');
      expect(formatRestTime(-15)).toBe('00:00');
    });
  });

  describe('validateScheduleJson', () => {
    it('validates the defaultSchedule.json successfully (both object and string)', () => {
      const objResult = validateScheduleJson(defaultScheduleJson);
      expect(objResult.valid).toBe(true);
      expect(objResult.errors).toEqual([]);
      expect(objResult.data?.cycleName).toContain('Ciclo 1');

      const strResult = validateScheduleJson(
        JSON.stringify(defaultScheduleJson),
      );
      expect(strResult.valid).toBe(true);
      expect(strResult.errors).toEqual([]);
    });

    it('rejects malformed JSON strings with a clear Portuguese error', () => {
      const res = validateScheduleJson('{ invalid json');
      expect(res.valid).toBe(false);
      expect(res.errors[0]).toMatch(/JSON inválido/i);
    });

    it('reports detailed errors when required fields or days are missing', () => {
      const broken = {
        version: '',
        cycleName: 'Teste',
        workHours: { start: '07:00' },
        commute: { distanceOneWayKm: -5, distanceTotalKm: 10 },
        workoutBlocks: {},
        schedules: {
          aulas_ballet: {
            label: 'Aulas',
            days: {
              segunda: {
                bike: 'Zona 2',
                gymBlockId: null,
                gymTime: null,
                ballet: null,
                extra: '',
              },
            },
          },
        },
      };

      const res = validateScheduleJson(broken);
      expect(res.valid).toBe(false);
      expect(res.errors.length).toBeGreaterThan(3);
      expect(res.errors.some((e) => e.includes('version'))).toBe(true);
      expect(res.errors.some((e) => e.includes('workHours.end'))).toBe(true);
      expect(res.errors.some((e) => e.includes('ferias_ballet'))).toBe(true);
    });
  });

  describe('getProgressionSuggestion & getLastWeightForExercise', () => {
    const baseLogs: ExerciseLogEntry[] = [
      {
        id: 'log-1',
        dateISO: '2026-11-10',
        exerciseId: 'agachamento_livre',
        blockId: 'forca_neural_base',
        sets: [{ setIndex: 0, weightKg: 80, completed: true }],
        topWeightKg: 80,
        goodSpeed: true,
      },
      {
        id: 'log-2',
        dateISO: '2026-11-17',
        exerciseId: 'agachamento_livre',
        blockId: 'forca_neural_base',
        sets: [{ setIndex: 0, weightKg: 80, completed: true }],
        topWeightKg: 80,
        goodSpeed: true,
      },
    ];

    it('returns the most recent weight for an exercise', () => {
      expect(getLastWeightForExercise('agachamento_livre', baseLogs)).toBe(80);
      expect(getLastWeightForExercise('inexistente', baseLogs)).toBeNull();
    });

    it('triggers +2% to +5% progression alert when 2 consecutive sessions have same weight and goodSpeed=true', () => {
      const suggestion = getProgressionSuggestion(
        'agachamento_livre',
        baseLogs,
      );
      expect(suggestion.shouldProgress).toBe(true);
      expect(suggestion.currentWeightKg).toBe(80);
      expect(suggestion.consecutiveSessions).toBe(2);
      expect(suggestion.suggestedMinKg).toBe(81.5); // 80 * 1.02 = 81.6 -> rounded to nearest 0.5 is 81.5
      expect(suggestion.suggestedMaxKg).toBe(84); // 80 * 1.05 = 84.0
      expect(suggestion.message).toContain('+2% a +5%');
    });

    it('does not trigger progression if weights differ between the last 2 sessions', () => {
      const logsDifferentWeight: ExerciseLogEntry[] = [
        { ...baseLogs[0], dateISO: '2026-11-10', topWeightKg: 75 },
        { ...baseLogs[1], dateISO: '2026-11-17', topWeightKg: 80 },
      ];
      const suggestion = getProgressionSuggestion(
        'agachamento_livre',
        logsDifferentWeight,
      );
      expect(suggestion.shouldProgress).toBe(false);
      expect(suggestion.consecutiveSessions).toBe(1);
      expect(suggestion.message).toBeNull();
    });

    it('does not trigger progression if goodSpeed is false on the latest session', () => {
      const logsSlowSpeed: ExerciseLogEntry[] = [
        { ...baseLogs[0], dateISO: '2026-11-10', goodSpeed: true },
        { ...baseLogs[1], dateISO: '2026-11-17', goodSpeed: false },
      ];
      const suggestion = getProgressionSuggestion(
        'agachamento_livre',
        logsSlowSpeed,
      );
      expect(suggestion.shouldProgress).toBe(false);
      expect(suggestion.consecutiveSessions).toBe(0);
      expect(suggestion.message).toBeNull();
    });
  });

  describe('buildWeeklyReviewReport', () => {
    it('generates a complete formatted report with fatigue, scores, checklists, and exercise loads', () => {
      const schedule = defaultScheduleJson as unknown as ScheduleData;
      const review: WeeklyReviewEntry = {
        id: 'rev-1',
        dateISO: '2026-11-29',
        legFatigue: 2,
        bikeSpeedScore: 9,
        bikeSpeedNotes: 'Sprints muito rápidos na terça',
        balletStabilityScore: 8,
        balletStabilityNotes: 'Relevé mais firme no centro',
      };
      const logs: ExerciseLogEntry[] = [
        {
          id: 'l1',
          dateISO: '2026-11-16',
          exerciseId: 'agachamento_livre',
          blockId: 'forca_neural_base',
          sets: [],
          topWeightKg: 80,
          goodSpeed: true,
        },
        {
          id: 'l2',
          dateISO: '2026-11-23',
          exerciseId: 'agachamento_livre',
          blockId: 'forca_neural_base',
          sets: [],
          topWeightKg: 80,
          goodSpeed: true,
        },
      ];
      const checklists: Record<string, DailyChecklist> = {
        '2026-11-23': {
          bike: true,
          gym: true,
          ballet: false,
          nutrition: true,
        },
        '2026-11-24': {
          bike: true,
          gym: false,
          ballet: true,
          nutrition: true,
        },
      };

      const report = buildWeeklyReviewReport({
        schedule,
        period: 'aulas_ballet',
        review,
        logs,
        checklists,
      });

      expect(report).toContain('Ciclo 1 - Força Neural');
      expect(report).toContain('2/5');
      expect(report).toContain('Sprints muito rápidos na terça');
      expect(report).toContain('Relevé mais firme no centro');
      expect(report).toContain('**Dias com Pedal (Bike):** 2');
      expect(report).toContain('Agachamento Livre (Back Squat)');
      expect(report).toContain('80 kg');
      expect(report).toContain('SUGESTÃO DE PROGRESSÃO');
    });
  });

  describe('Storage Persistence (localStorage)', () => {
    beforeEach(() => {
      window.localStorage.clear();
    });

    it('persists and resets schedule data', () => {
      const initial = loadSchedule();
      expect(initial.cycleName).toBe(defaultScheduleJson.cycleName);

      const modified: ScheduleData = {
        ...initial,
        cycleName: 'Ciclo 2 Customizado',
      };
      saveSchedule(modified);
      expect(loadSchedule().cycleName).toBe('Ciclo 2 Customizado');

      const reset = resetScheduleToDefault();
      expect(reset.cycleName).toBe(defaultScheduleJson.cycleName);
      expect(loadSchedule().cycleName).toBe(defaultScheduleJson.cycleName);
    });

    it('persists period and rainy mode by date', () => {
      expect(loadPeriod()).toBe('aulas_ballet');
      savePeriod('ferias_ballet');
      expect(loadPeriod()).toBe('ferias_ballet');

      expect(loadRainyMode('2026-11-28')).toBe(false);
      saveRainyMode('2026-11-28', true);
      expect(loadRainyMode('2026-11-28')).toBe(true);
    });

    it('persists daily checklists, exercise logs, day overrides, and weekly reviews', () => {
      saveChecklistForDate('2026-11-28', {
        bike: true,
        gym: true,
        ballet: false,
        nutrition: true,
      });
      expect(loadChecklists()['2026-11-28']?.gym).toBe(true);

      const entry: ExerciseLogEntry = {
        id: 'e1',
        dateISO: '2026-11-28',
        exerciseId: 'rdl',
        blockId: 'forca_neural_base',
        sets: [{ setIndex: 0, weightKg: 70, completed: true }],
        topWeightKg: 70,
        goodSpeed: true,
      };
      saveExerciseLog(entry);
      expect(loadExerciseLogs()).toHaveLength(1);
      expect(loadExerciseLogs()[0].topWeightKg).toBe(70);

      saveDayOverrides('aulas_ballet', {
        sabado: { ballet: null },
        quarta: { ballet: '3ª Aula de Ballet movida para Quarta' },
      });
      expect(loadDayOverrides('aulas_ballet').quarta?.ballet).toBe(
        '3ª Aula de Ballet movida para Quarta',
      );

      const review: WeeklyReviewEntry = {
        id: 'r1',
        dateISO: '2026-11-29',
        legFatigue: 3,
        bikeSpeedScore: 8,
        bikeSpeedNotes: 'Bom ritmo',
        balletStabilityScore: 9,
        balletStabilityNotes: 'Ótimo equilíbrio',
      };
      saveWeeklyReview(review);
      expect(loadWeeklyReviews()).toHaveLength(1);
      expect(loadWeeklyReviews()[0].balletStabilityScore).toBe(9);
    });
  });
});
