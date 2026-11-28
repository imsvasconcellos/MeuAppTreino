import {
  DailyChecklist,
  DayKey,
  ExerciseLogEntry,
  PeriodKey,
  ScheduleData,
  WeeklyReviewEntry,
} from '../types';

export const DAYS_ORDER: DayKey[] = [
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
  'domingo',
];

export const DAY_LABELS: Record<DayKey, { short: string; full: string }> = {
  segunda: { short: 'Seg', full: 'Segunda-feira' },
  terca: { short: 'Ter', full: 'Terça-feira' },
  quarta: { short: 'Qua', full: 'Quarta-feira' },
  quinta: { short: 'Qui', full: 'Quinta-feira' },
  sexta: { short: 'Sex', full: 'Sexta-feira' },
  sabado: { short: 'Sáb', full: 'Sábado' },
  domingo: { short: 'Dom', full: 'Domingo' },
};

const JS_DAY_TO_KEY: DayKey[] = [
  'domingo',
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
];

export function getCurrentDayKey(date: Date = new Date()): DayKey {
  return JS_DAY_TO_KEY[date.getDay()];
}

export function getTodayISO(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatRestTime(seconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safeSeconds / 60);
  const secs = safeSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

export function validateScheduleJson(input: unknown): {
  valid: boolean;
  data?: ScheduleData;
  errors: string[];
} {
  const errors: string[] = [];
  let parsed: unknown = input;

  if (typeof input === 'string') {
    try {
      parsed = JSON.parse(input);
    } catch (e) {
      return {
        valid: false,
        errors: [
          `JSON inválido: ${e instanceof Error ? e.message : 'erro de sintaxe'}`,
        ],
      };
    }
  }

  if (!isPlainObject(parsed)) {
    return {
      valid: false,
      errors: ['O cronograma deve ser um objeto JSON válido.'],
    };
  }

  if (typeof parsed.version !== 'string' || !parsed.version.trim()) {
    errors.push('Campo obrigatório ausente ou inválido: "version" (string).');
  }

  if (typeof parsed.cycleName !== 'string' || !parsed.cycleName.trim()) {
    errors.push('Campo obrigatório ausente ou inválido: "cycleName" (string).');
  }

  // workHours
  if (!isPlainObject(parsed.workHours)) {
    errors.push('Campo obrigatório ausente ou inválido: "workHours" (objeto).');
  } else {
    if (
      typeof parsed.workHours.start !== 'string' ||
      !parsed.workHours.start.trim()
    ) {
      errors.push('Campo "workHours.start" deve ser uma string não vazia.');
    }
    if (
      typeof parsed.workHours.end !== 'string' ||
      !parsed.workHours.end.trim()
    ) {
      errors.push('Campo "workHours.end" deve ser uma string não vazia.');
    }
  }

  // commute
  if (!isPlainObject(parsed.commute)) {
    errors.push('Campo obrigatório ausente ou inválido: "commute" (objeto).');
  } else {
    if (
      typeof parsed.commute.distanceOneWayKm !== 'number' ||
      parsed.commute.distanceOneWayKm < 0
    ) {
      errors.push(
        'Campo "commute.distanceOneWayKm" deve ser um número positivo.',
      );
    }
    if (
      typeof parsed.commute.distanceTotalKm !== 'number' ||
      parsed.commute.distanceTotalKm < 0
    ) {
      errors.push(
        'Campo "commute.distanceTotalKm" deve ser um número positivo.',
      );
    }
    if (!isPlainObject(parsed.commute.rainyDayRoutine)) {
      errors.push(
        'Campo obrigatório ausente ou inválido: "commute.rainyDayRoutine" (objeto).',
      );
    } else {
      const rdr = parsed.commute.rainyDayRoutine;
      if (typeof rdr.title !== 'string' || !rdr.title.trim()) {
        errors.push(
          'Campo "commute.rainyDayRoutine.title" deve ser uma string.',
        );
      }
      if (typeof rdr.description !== 'string' || !rdr.description.trim()) {
        errors.push(
          'Campo "commute.rainyDayRoutine.description" deve ser uma string.',
        );
      }
      if (
        !Array.isArray(rdr.items) ||
        rdr.items.length === 0 ||
        !rdr.items.every((item) => typeof item === 'string')
      ) {
        errors.push(
          'Campo "commute.rainyDayRoutine.items" deve ser uma lista não vazia de strings.',
        );
      }
    }
  }

  // workoutBlocks
  if (!isPlainObject(parsed.workoutBlocks)) {
    errors.push(
      'Campo obrigatório ausente ou inválido: "workoutBlocks" (objeto).',
    );
  } else {
    const blocks = parsed.workoutBlocks;
    const blockKeys = Object.keys(blocks);
    if (blockKeys.length === 0) {
      errors.push('O objeto "workoutBlocks" deve conter pelo menos um bloco.');
    }
    for (const key of blockKeys) {
      const block = blocks[key];
      if (!isPlainObject(block)) {
        errors.push(`Bloco "${key}" deve ser um objeto válido.`);
        continue;
      }
      if (typeof block.id !== 'string' || !block.id.trim()) {
        errors.push(`Bloco "${key}": campo "id" inválido.`);
      }
      if (typeof block.name !== 'string' || !block.name.trim()) {
        errors.push(`Bloco "${key}": campo "name" inválido.`);
      }
      if (typeof block.durationMin !== 'number' || block.durationMin <= 0) {
        errors.push(
          `Bloco "${key}": campo "durationMin" deve ser um número maior que zero.`,
        );
      }
      if (typeof block.focus !== 'string') {
        errors.push(`Bloco "${key}": campo "focus" deve ser uma string.`);
      }
      if (typeof block.warmup !== 'string') {
        errors.push(`Bloco "${key}": campo "warmup" deve ser uma string.`);
      }
      if (!Array.isArray(block.exercises) || block.exercises.length === 0) {
        errors.push(
          `Bloco "${key}": campo "exercises" deve ser uma lista não vazia de exercícios.`,
        );
      } else {
        block.exercises.forEach((ex, idx) => {
          if (!isPlainObject(ex)) {
            errors.push(
              `Bloco "${key}", exercício #${idx + 1}: deve ser um objeto.`,
            );
            return;
          }
          if (typeof ex.id !== 'string' || !ex.id.trim()) {
            errors.push(
              `Bloco "${key}", exercício #${idx + 1}: campo "id" inválido.`,
            );
          }
          if (typeof ex.name !== 'string' || !ex.name.trim()) {
            errors.push(
              `Bloco "${key}", exercício #${idx + 1}: campo "name" inválido.`,
            );
          }
          if (typeof ex.sets !== 'number' || ex.sets <= 0) {
            errors.push(
              `Bloco "${key}", exercício #${idx + 1}: campo "sets" deve ser um número positivo.`,
            );
          }
          if (typeof ex.reps !== 'string' || !ex.reps.trim()) {
            errors.push(
              `Bloco "${key}", exercício #${idx + 1}: campo "reps" deve ser uma string.`,
            );
          }
          if (typeof ex.intensity !== 'string') {
            errors.push(
              `Bloco "${key}", exercício #${idx + 1}: campo "intensity" deve ser uma string.`,
            );
          }
          if (typeof ex.restSeconds !== 'number' || ex.restSeconds < 0) {
            errors.push(
              `Bloco "${key}", exercício #${idx + 1}: campo "restSeconds" deve ser um número >= 0.`,
            );
          }
          if (typeof ex.notes !== 'string') {
            errors.push(
              `Bloco "${key}", exercício #${idx + 1}: campo "notes" deve ser uma string.`,
            );
          }
        });
      }
    }
  }

  // schedules
  if (!isPlainObject(parsed.schedules)) {
    errors.push('Campo obrigatório ausente ou inválido: "schedules" (objeto).');
  } else {
    const requiredPeriods: PeriodKey[] = ['aulas_ballet', 'ferias_ballet'];
    for (const periodKey of requiredPeriods) {
      const period = parsed.schedules[periodKey];
      if (!isPlainObject(period)) {
        errors.push(`Período obrigatório ausente em "schedules": "${periodKey}".`);
        continue;
      }
      if (typeof period.label !== 'string' || !period.label.trim()) {
        errors.push(`Período "${periodKey}": campo "label" inválido.`);
      }
      if (!isPlainObject(period.days)) {
        errors.push(`Período "${periodKey}": campo "days" deve ser um objeto.`);
        continue;
      }
      for (const dayKey of DAYS_ORDER) {
        const dayPlan = period.days[dayKey];
        if (!isPlainObject(dayPlan)) {
          errors.push(
            `Período "${periodKey}": dia "${dayKey}" ausente ou inválido.`,
          );
          continue;
        }
        if (typeof dayPlan.bike !== 'string') {
          errors.push(
            `Período "${periodKey}", dia "${dayKey}": campo "bike" deve ser uma string.`,
          );
        }
        if (
          dayPlan.gymBlockId !== null &&
          typeof dayPlan.gymBlockId !== 'string'
        ) {
          errors.push(
            `Período "${periodKey}", dia "${dayKey}": campo "gymBlockId" deve ser string ou null.`,
          );
        }
        if (dayPlan.gymTime !== null && typeof dayPlan.gymTime !== 'string') {
          errors.push(
            `Período "${periodKey}", dia "${dayKey}": campo "gymTime" deve ser string ou null.`,
          );
        }
        if (dayPlan.ballet !== null && typeof dayPlan.ballet !== 'string') {
          errors.push(
            `Período "${periodKey}", dia "${dayKey}": campo "ballet" deve ser string ou null.`,
          );
        }
        if (typeof dayPlan.extra !== 'string') {
          errors.push(
            `Período "${periodKey}", dia "${dayKey}": campo "extra" deve ser uma string.`,
          );
        }
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: parsed as unknown as ScheduleData,
    errors: [],
  };
}

export function getLastWeightForExercise(
  exerciseId: string,
  logs: ExerciseLogEntry[],
): number | null {
  const matching = logs
    .filter((log) => log.exerciseId === exerciseId && log.topWeightKg > 0)
    .sort((a, b) => b.dateISO.localeCompare(a.dateISO));

  return matching.length > 0 ? matching[0].topWeightKg : null;
}

export function getProgressionSuggestion(
  exerciseId: string,
  logs: ExerciseLogEntry[],
): {
  shouldProgress: boolean;
  currentWeightKg: number | null;
  suggestedMinKg: number | null;
  suggestedMaxKg: number | null;
  consecutiveSessions: number;
  message: string | null;
} {
  const validLogs = logs
    .filter((log) => log.exerciseId === exerciseId && log.topWeightKg > 0)
    .sort((a, b) => b.dateISO.localeCompare(a.dateISO));

  // Deduplicate by dateISO (keep most recent entry for a given date)
  const distinctSessionLogs: ExerciseLogEntry[] = [];
  const seenDates = new Set<string>();
  for (const log of validLogs) {
    if (!seenDates.has(log.dateISO)) {
      seenDates.add(log.dateISO);
      distinctSessionLogs.push(log);
    }
  }

  if (distinctSessionLogs.length === 0) {
    return {
      shouldProgress: false,
      currentWeightKg: null,
      suggestedMinKg: null,
      suggestedMaxKg: null,
      consecutiveSessions: 0,
      message: null,
    };
  }

  const latest = distinctSessionLogs[0];
  const currentWeightKg = latest.topWeightKg;

  let consecutiveSessions = 0;
  for (const session of distinctSessionLogs) {
    if (session.topWeightKg === currentWeightKg && session.goodSpeed === true) {
      consecutiveSessions++;
    } else {
      break;
    }
  }

  if (consecutiveSessions >= 2) {
    const suggestedMinKg = Math.round(currentWeightKg * 1.02 * 2) / 2;
    const suggestedMaxKg = Math.round(currentWeightKg * 1.05 * 2) / 2;
    const message = `Você completou ${consecutiveSessions} sessões seguidas com ${currentWeightKg} kg e boa velocidade. Sugestão: testar +2% a +5% de carga (${suggestedMinKg} kg a ${suggestedMaxKg} kg).`;
    return {
      shouldProgress: true,
      currentWeightKg,
      suggestedMinKg,
      suggestedMaxKg,
      consecutiveSessions,
      message,
    };
  }

  return {
    shouldProgress: false,
    currentWeightKg,
    suggestedMinKg: null,
    suggestedMaxKg: null,
    consecutiveSessions,
    message: null,
  };
}

export function buildWeeklyReviewReport(params: {
  schedule: ScheduleData;
  period: PeriodKey;
  review: WeeklyReviewEntry;
  logs: ExerciseLogEntry[];
  checklists: Record<string, DailyChecklist>;
}): string {
  const { schedule, period, review, logs, checklists } = params;
  const periodLabel = schedule.schedules[period]?.label ?? period;

  const checklistEntries = Object.entries(checklists);
  const bikeDays = checklistEntries.filter(([, c]) => c.bike).length;
  const gymDays = checklistEntries.filter(([, c]) => c.gym).length;
  const balletDays = checklistEntries.filter(([, c]) => c.ballet).length;
  const nutritionDays = checklistEntries.filter(([, c]) => c.nutrition).length;
  const rainyDays = checklistEntries.filter(([, c]) => c.rainyRoutine).length;

  const lines: string[] = [
    `# Resumo Semanal para Reavaliação (${review.dateISO})`,
    '',
    `**Ciclo:** ${schedule.cycleName} (v${schedule.version})`,
    `**Período Ativo:** ${periodLabel}`,
    '',
    '## 1. Percepção e Indicadores da Semana',
    `- **Fadiga nas Pernas (1-5):** ${review.legFatigue}/5`,
    `- **Evolução de Velocidade na Bike:** Nota ${review.bikeSpeedScore}/10 — ${review.bikeSpeedNotes || 'Sem observações'}`,
    `- **Estabilidade e Salto no Ballet:** Nota ${review.balletStabilityScore}/10 — ${review.balletStabilityNotes || 'Sem observações'}`,
    '',
    '## 2. Checklists Concluídos',
    `- **Dias com Pedal (Bike):** ${bikeDays}`,
    `- **Treinos de Academia:** ${gymDays}`,
    `- **Aulas / Práticas de Ballet:** ${balletDays}`,
    `- **Meta de Alimentação Pré-Treino:** ${nutritionDays}`,
  ];

  if (rainyDays > 0) {
    lines.push(`- **Rotinas de Dia de Chuva:** ${rainyDays}`);
  }

  lines.push('', '## 3. Cargas e Progressão nos Exercícios');

  const allExercises = Object.values(schedule.workoutBlocks).flatMap(
    (block) => block.exercises,
  );

  let anyExerciseLogged = false;
  for (const ex of allExercises) {
    const lastWeight = getLastWeightForExercise(ex.id, logs);
    const progression = getProgressionSuggestion(ex.id, logs);
    if (lastWeight !== null) {
      anyExerciseLogged = true;
      const alertText = progression.shouldProgress
        ? ` ⚠️ [SUGESTÃO DE PROGRESSÃO: +2% a +5% -> ${progression.suggestedMinKg} a ${progression.suggestedMaxKg} kg]`
        : '';
      lines.push(
        `- **${ex.name}** (${ex.sets}x ${ex.reps}): Última carga = **${lastWeight} kg** (${progression.consecutiveSessions} sessão(ões) firme(s))${alertText}`,
      );
    }
  }

  if (!anyExerciseLogged) {
    lines.push('- Nenhuma carga registrada nesta semana.');
  }

  lines.push(
    '',
    '---',
    '*Por favor, avalie meu nível de fadiga, evolução no pedal/ballet e sugira ajustes de carga ou de volume para a próxima semana.*',
  );

  return lines.join('\n');
}
