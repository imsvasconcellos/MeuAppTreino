import React, { useState, useEffect, useMemo } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Dumbbell,
  Flame,
  Info,
  Sparkles,
  Timer,
  TrendingUp,
  X,
  Zap,
  Bike,
} from 'lucide-react';
import type {
  Exercise,
  ExerciseLogEntry,
  SetRecord,
  WorkoutBlock,
} from '../types';
import { formatSecondsMMSS } from '../utils/sound';
import { SprintTimerModal } from './SprintTimerModal';

export interface WorkoutModalProps {
  block: WorkoutBlock | null;
  isOpen?: boolean;
  dateISO?: string;
  exerciseLogs: ExerciseLogEntry[];
  onClose: () => void;
  onStartRestTimer: (seconds: number, label: string) => void;
  onSaveExerciseLog: (entry: ExerciseLogEntry) => void;
  onMarkGymComplete?: () => void;
  onOpenSprintTimer?: () => void;
}

export interface ProgressionInfo {
  lastWeightKg: number | null;
  lastDateISO: string | null;
  shouldSuggestProgression: boolean;
  suggestedMinKg: number;
  suggestedMaxKg: number;
}

/**
 * Computes last recorded load and progression alert:
 * Suggests +2% to +5% when the 2 most recent distinct-date sessions for this exercise
 * had the same positive topWeightKg (> 0) and both maintained goodSpeed === true.
 */
export function computeExerciseProgression(
  exerciseId: string,
  logs: ExerciseLogEntry[],
  currentDateISO?: string
): ProgressionInfo {
  const matching = logs
    .filter((l) => l.exerciseId === exerciseId && l.topWeightKg > 0)
    .sort((a, b) => b.dateISO.localeCompare(a.dateISO));

  if (matching.length === 0) {
    return {
      lastWeightKg: null,
      lastDateISO: null,
      shouldSuggestProgression: false,
      suggestedMinKg: 0,
      suggestedMaxKg: 0,
    };
  }

  // Group by distinct dateISO so edits on the same day don't count as 2 sessions
  const distinctByDate: ExerciseLogEntry[] = [];
  const seenDates = new Set<string>();
  for (const entry of matching) {
    if (!seenDates.has(entry.dateISO)) {
      seenDates.add(entry.dateISO);
      distinctByDate.push(entry);
    }
  }

  const latest = distinctByDate[0];
  // For "last recorded load" reference, prefer previous session before today if available, else latest
  const previousBeforeToday =
    currentDateISO && distinctByDate.length > 1 && latest.dateISO === currentDateISO
      ? distinctByDate[1]
      : latest;

  const lastWeightKg = previousBeforeToday.topWeightKg;
  const lastDateISO = previousBeforeToday.dateISO;

  // Check 2 consecutive sessions with same weight and goodSpeed
  let shouldSuggestProgression = false;
  if (distinctByDate.length >= 2) {
    const [first, second] = distinctByDate;
    if (
      first.topWeightKg > 0 &&
      first.topWeightKg === second.topWeightKg &&
      first.goodSpeed &&
      second.goodSpeed
    ) {
      shouldSuggestProgression = true;
    }
  }

  const baseWeight = distinctByDate[0].topWeightKg;
  const suggestedMinKg = Math.round(baseWeight * 1.02 * 2) / 2; // rounded to 0.5kg
  const suggestedMaxKg = Math.round(baseWeight * 1.05 * 2) / 2;

  return {
    lastWeightKg,
    lastDateISO,
    shouldSuggestProgression,
    suggestedMinKg,
    suggestedMaxKg,
  };
}

interface ExerciseDraftState {
  sets: SetRecord[];
  goodSpeed: boolean;
  savedFlash: boolean;
}

export const WorkoutModal: React.FC<WorkoutModalProps> = ({
  block,
  isOpen = true,
  dateISO,
  exerciseLogs,
  onClose,
  onStartRestTimer,
  onSaveExerciseLog,
  onMarkGymComplete,
  onOpenSprintTimer,
}) => {
  const effectiveDateISO = useMemo(
    () => dateISO || new Date().toISOString().slice(0, 10),
    [dateISO]
  );

  const [drafts, setDrafts] = useState<Record<string, ExerciseDraftState>>({});
  const [sprintModalOpen, setSprintModalOpen] = useState<boolean>(false);

  // Initialize drafts whenever block changes
  useEffect(() => {
    if (!block) return;

    const initialDrafts: Record<string, ExerciseDraftState> = {};

    for (const ex of block.exercises) {
      const todayLog = exerciseLogs.find(
        (l) => l.exerciseId === ex.id && l.dateISO === effectiveDateISO
      );
      const prog = computeExerciseProgression(ex.id, exerciseLogs, effectiveDateISO);
      const defaultWeight = todayLog?.topWeightKg ?? prog.lastWeightKg ?? 0;

      const sets: SetRecord[] = Array.from({ length: ex.sets }, (_, idx) => {
        const existingSet = todayLog?.sets?.[idx];
        return {
          setIndex: idx + 1,
          weightKg: existingSet ? existingSet.weightKg : defaultWeight,
          completed: existingSet ? existingSet.completed : false,
          goodSpeed: existingSet?.goodSpeed ?? true,
        };
      });

      initialDrafts[ex.id] = {
        sets,
        goodSpeed: todayLog ? todayLog.goodSpeed : true,
        savedFlash: false,
      };
    }

    setDrafts(initialDrafts);
  }, [block?.id, effectiveDateISO]);

  if (!block || !isOpen) return null;

  const persistExerciseDraft = (
    exercise: Exercise,
    nextSets: SetRecord[],
    nextGoodSpeed: boolean,
    showFlash = false
  ) => {
    const weights = nextSets.map((s) => Number(s.weightKg) || 0);
    const completedWeights = nextSets
      .filter((s) => s.completed)
      .map((s) => Number(s.weightKg) || 0);
    const topWeightKg =
      completedWeights.length > 0
        ? Math.max(...completedWeights)
        : weights.length > 0
          ? Math.max(...weights)
          : 0;

    const entry: ExerciseLogEntry = {
      id: `${effectiveDateISO}_${block.id}_${exercise.id}`,
      dateISO: effectiveDateISO,
      exerciseId: exercise.id,
      blockId: block.id,
      sets: nextSets,
      topWeightKg,
      goodSpeed: nextGoodSpeed,
    };

    onSaveExerciseLog(entry);

    setDrafts((prev) => ({
      ...prev,
      [exercise.id]: {
        sets: nextSets,
        goodSpeed: nextGoodSpeed,
        savedFlash: showFlash,
      },
    }));

    if (showFlash) {
      window.setTimeout(() => {
        setDrafts((prev) => {
          const current = prev[exercise.id];
          if (!current) return prev;
          return {
            ...prev,
            [exercise.id]: { ...current, savedFlash: false },
          };
        });
      }, 1500);
    }
  };

  const handleWeightChange = (
    exercise: Exercise,
    setIdx: number,
    rawValue: string
  ) => {
    const parsed = rawValue === '' ? 0 : Math.max(0, parseFloat(rawValue) || 0);
    const currentDraft = drafts[exercise.id];
    if (!currentDraft) return;

    const nextSets = currentDraft.sets.map((s, idx) =>
      idx === setIdx ? { ...s, weightKg: parsed } : s
    );

    setDrafts((prev) => ({
      ...prev,
      [exercise.id]: {
        ...currentDraft,
        sets: nextSets,
      },
    }));
  };

  const handleApplyWeightToAllSets = (exercise: Exercise, weightKg: number) => {
    const currentDraft = drafts[exercise.id];
    if (!currentDraft) return;
    const nextSets = currentDraft.sets.map((s) => ({ ...s, weightKg }));
    persistExerciseDraft(exercise, nextSets, currentDraft.goodSpeed, false);
  };

  const handleToggleSetComplete = (exercise: Exercise, setIdx: number) => {
    const currentDraft = drafts[exercise.id];
    if (!currentDraft) return;

    const targetSet = currentDraft.sets[setIdx];
    const nextCompleted = !targetSet.completed;

    const nextSets = currentDraft.sets.map((s, idx) =>
      idx === setIdx ? { ...s, completed: nextCompleted } : s
    );

    persistExerciseDraft(exercise, nextSets, currentDraft.goodSpeed, true);

    if (nextCompleted) {
      onStartRestTimer(
        exercise.restSeconds,
        `${exercise.name} (Série ${setIdx + 1}/${exercise.sets})`
      );
    }
  };

  const handleToggleGoodSpeed = (exercise: Exercise) => {
    const currentDraft = drafts[exercise.id];
    if (!currentDraft) return;
    const nextGoodSpeed = !currentDraft.goodSpeed;
    persistExerciseDraft(exercise, currentDraft.sets, nextGoodSpeed, true);
  };

  const handleFinishWorkout = () => {
    // Save all current exercise drafts before completing
    for (const ex of block.exercises) {
      const d = drafts[ex.id];
      if (d) {
        persistExerciseDraft(ex, d.sets, d.goodSpeed, false);
      }
    }
    onMarkGymComplete?.();
    onClose();
  };

  const handleOpenSprints = () => {
    if (onOpenSprintTimer) {
      onOpenSprintTimer();
    } else {
      setSprintModalOpen(true);
    }
  };

  // Compute overall block completion stats
  const totalSetsInBlock = block.exercises.reduce((acc, ex) => acc + ex.sets, 0);
  const completedSetsInBlock = block.exercises.reduce((acc, ex) => {
    const d = drafts[ex.id];
    if (!d) return acc;
    return acc + d.sets.filter((s) => s.completed).length;
  }, 0);

  const isSprintBlock = block.id === 'sprints_bike';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Modo Treino Ativo: ${block.name}`}
      data-testid="workout-modal"
      className="fixed inset-0 z-40 flex flex-col bg-slate-950/95 text-slate-100 backdrop-blur-md"
    >
      {/* Sticky Header */}
      <div className="sticky top-0 z-20 border-b border-slate-800 bg-slate-900/95 px-4 py-3.5 shadow-lg">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                isSprintBlock
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : 'bg-amber-500/20 text-amber-400'
              }`}
            >
              {isSprintBlock ? (
                <Bike className="h-6 w-6" />
              ) : (
                <Dumbbell className="h-6 w-6" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                  Modo Treino Ativo
                </span>
                <span className="flex items-center gap-1 text-xs font-medium text-slate-400">
                  <Clock className="h-3.5 w-3.5" />
                  {block.durationMin} min
                </span>
              </div>
              <h2 className="truncate text-base font-bold text-slate-100 sm:text-lg">
                {block.name}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar treino"
            data-testid="workout-modal-close"
            className="flex min-h-[48px] min-w-[48px] shrink-0 items-center justify-center rounded-2xl border border-slate-700 bg-slate-800 text-slate-300 transition hover:bg-slate-700 active:scale-95"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto px-4 pb-36 pt-4">
        <div className="mx-auto max-w-2xl space-y-4">
          {/* Focus & Warmup Banner */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4">
            <div className="flex items-start gap-2.5">
              <Zap className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
                  Foco Neural do Bloco
                </p>
                <p className="mt-0.5 text-sm text-slate-200">{block.focus}</p>
              </div>
            </div>

            {block.warmup && (
              <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-slate-800/80 bg-slate-950/70 p-3">
                <Flame className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-xs font-semibold text-emerald-400">
                    Aquecimento Obrigatório
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">{block.warmup}</p>
                </div>
              </div>
            )}

            {/* Overall sets progress */}
            <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
              <span>Progresso das Séries</span>
              <span className="font-mono font-bold text-emerald-400">
                {completedSetsInBlock} / {totalSetsInBlock} concluídas
              </span>
            </div>
          </div>

          {/* Dedicated Sprint Timer Launcher when in sprints_bike block or any block */}
          {isSprintBlock && (
            <div className="rounded-2xl border border-emerald-500/40 bg-gradient-to-r from-emerald-950/60 to-slate-900 p-4 shadow-lg">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-bold uppercase text-emerald-300">
                    <Timer className="h-3.5 w-3.5" />
                    Cronômetro Intervalado 6x
                  </span>
                  <h3 className="mt-1 text-base font-bold text-white">
                    Timer de Sprints (15s Tiro / 3 min Giro Leve)
                  </h3>
                  <p className="text-xs text-slate-300">
                    Alertas sonoros e vibração automáticos a cada transição de fase.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleOpenSprints}
                  data-testid="open-sprint-timer-btn"
                  className="flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-md transition hover:bg-emerald-400 active:scale-95"
                >
                  <Timer className="h-5 w-5" />
                  <span>Abrir Timer de Sprints</span>
                </button>
              </div>
            </div>
          )}

          {/* Exercise Cards */}
          {block.exercises.map((exercise, exIndex) => {
            const draft = drafts[exercise.id] ?? {
              sets: Array.from({ length: exercise.sets }, (_, idx) => ({
                setIndex: idx + 1,
                weightKg: 0,
                completed: false,
                goodSpeed: true,
              })),
              goodSpeed: true,
              savedFlash: false,
            };

            const prog = computeExerciseProgression(
              exercise.id,
              exerciseLogs,
              effectiveDateISO
            );
            const completedCount = draft.sets.filter((s) => s.completed).length;
            const allCompleted = completedCount === exercise.sets;

            return (
              <div
                key={exercise.id}
                data-testid={`exercise-card-${exercise.id}`}
                className={`rounded-2xl border p-4 transition-colors ${
                  allCompleted
                    ? 'border-emerald-500/50 bg-slate-900/95'
                    : 'border-slate-800 bg-slate-900'
                }`}
              >
                {/* Exercise Header */}
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-slate-800 font-mono text-xs font-bold text-amber-400">
                        {exIndex + 1}
                      </span>
                      <h3 className="text-base font-bold text-slate-100">
                        {exercise.name}
                      </h3>
                    </div>

                    {/* Prescription Pills */}
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-bold text-amber-300">
                        {exercise.sets} séries × {exercise.reps}
                      </span>
                      <span className="rounded-lg bg-slate-800/80 px-2.5 py-1 text-xs font-medium text-slate-300">
                        {exercise.intensity}
                      </span>
                      <span className="rounded-lg bg-violet-500/15 px-2.5 py-1 text-xs font-semibold text-violet-300">
                        Descanso: {formatSecondsMMSS(exercise.restSeconds)}
                      </span>
                    </div>
                  </div>

                  {/* Quick 1-touch Neural Rest Timer button (min-h-[48px]) */}
                  <button
                    type="button"
                    onClick={() =>
                      onStartRestTimer(
                        exercise.restSeconds,
                        `${exercise.name} (${formatSecondsMMSS(exercise.restSeconds)})`
                      )
                    }
                    data-testid={`start-rest-btn-${exercise.id}`}
                    className="flex min-h-[48px] items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300 transition hover:bg-amber-500/25 active:scale-95"
                  >
                    <Timer className="h-4 w-4 text-amber-400" />
                    <span>Descanso {formatSecondsMMSS(exercise.restSeconds)}</span>
                  </button>
                </div>

                {/* Technical Notes */}
                {exercise.notes && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl bg-slate-950/60 p-2.5 text-xs text-slate-300">
                    <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                    <span>{exercise.notes}</span>
                  </div>
                )}

                {/* Last Recorded Load & Progression Indicator */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-950/40 px-3 py-2">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">Última carga registrada:</span>
                    {prog.lastWeightKg !== null ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleApplyWeightToAllSets(exercise, prog.lastWeightKg!)
                        }
                        className="rounded-md bg-slate-800 px-2 py-0.5 font-mono text-xs font-bold text-emerald-400 hover:bg-slate-700"
                        title="Toque para aplicar esta carga em todas as séries"
                      >
                        {prog.lastWeightKg} kg
                      </button>
                    ) : (
                      <span className="font-medium text-slate-500">
                        Sem registro anterior
                      </span>
                    )}
                  </div>

                  {prog.shouldSuggestProgression && (
                    <div
                      data-testid={`progression-badge-${exercise.id}`}
                      className="flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300"
                    >
                      <TrendingUp className="h-3.5 w-3.5 text-emerald-400" />
                      <span>
                        Progressão (+2% a +5%): sugerido{' '}
                        <strong className="font-mono">
                          {prog.suggestedMinKg}–{prog.suggestedMaxKg} kg
                        </strong>
                      </span>
                    </div>
                  )}
                </div>

                {/* Per-Set Rows */}
                <div className="mt-3 space-y-2">
                  {draft.sets.map((setItem, sIdx) => (
                    <div
                      key={setItem.setIndex}
                      className={`flex items-center justify-between gap-2 rounded-xl border p-2 transition ${
                        setItem.completed
                          ? 'border-emerald-500/40 bg-emerald-950/20'
                          : 'border-slate-800 bg-slate-950/50'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 pl-1">
                        <span
                          className={`flex h-7 w-7 items-center justify-center rounded-lg font-mono text-xs font-bold ${
                            setItem.completed
                              ? 'bg-emerald-500 text-slate-950'
                              : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          S{setItem.setIndex}
                        </span>
                        <span className="text-xs font-medium text-slate-300">
                          {exercise.reps}
                        </span>
                      </div>

                      {/* Load Input (kg) */}
                      <div className="flex items-center gap-1.5">
                        <label
                          htmlFor={`weight-${exercise.id}-${sIdx}`}
                          className="sr-only"
                        >
                          Carga da série {setItem.setIndex} em kg
                        </label>
                        <input
                          id={`weight-${exercise.id}-${sIdx}`}
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          min="0"
                          placeholder="0"
                          value={setItem.weightKg === 0 ? '' : setItem.weightKg}
                          onChange={(e) =>
                            handleWeightChange(exercise, sIdx, e.target.value)
                          }
                          data-testid={`weight-input-${exercise.id}-${sIdx}`}
                          className="h-12 w-24 rounded-xl border border-slate-700 bg-slate-900 px-3 text-center font-mono text-base font-bold text-slate-100 focus:border-amber-400 focus:outline-none"
                        />
                        <span className="text-xs font-semibold text-slate-400">
                          kg
                        </span>
                      </div>

                      {/* Set Completion Button (min-h-[48px]) */}
                      <button
                        type="button"
                        onClick={() => handleToggleSetComplete(exercise, sIdx)}
                        data-testid={`complete-set-${exercise.id}-${sIdx}`}
                        aria-label={
                          setItem.completed
                            ? `Desmarcar série ${setItem.setIndex}`
                            : `Concluir série ${setItem.setIndex} e iniciar descanso`
                        }
                        className={`flex min-h-[48px] min-w-[115px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold uppercase tracking-wide transition active:scale-95 ${
                          setItem.completed
                            ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                            : 'border border-slate-700 bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                      >
                        <Check className="h-4 w-4 stroke-[2.5]" />
                        <span>{setItem.completed ? 'Feito' : 'Concluir'}</span>
                      </button>
                    </div>
                  ))}
                </div>

                {/* Exercise Footer: Concentric Speed Toggle + Save confirmation */}
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                  <button
                    type="button"
                    onClick={() => handleToggleGoodSpeed(exercise)}
                    data-testid={`good-speed-toggle-${exercise.id}`}
                    className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                      draft.goodSpeed
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-slate-700 bg-slate-800/60 text-slate-400'
                    }`}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>
                      Boa velocidade concêntrica: {draft.goodSpeed ? 'Sim' : 'Não'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      persistExerciseDraft(
                        exercise,
                        draft.sets,
                        draft.goodSpeed,
                        true
                      )
                    }
                    data-testid={`save-exercise-log-${exercise.id}`}
                    className="flex min-h-[48px] items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3.5 py-2 text-xs font-bold text-slate-200 transition hover:bg-slate-700 active:scale-95"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                    <span>
                      {draft.savedFlash ? 'Carga Salva!' : 'Salvar Carga'}
                    </span>
                  </button>
                </div>
              </div>
            );
          })}

          {/* Complete Full Workout Button */}
          <div className="pt-2">
            <button
              type="button"
              onClick={handleFinishWorkout}
              data-testid="finish-workout-btn"
              className="flex min-h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3.5 text-base font-bold text-slate-950 shadow-lg shadow-emerald-950/50 transition hover:bg-emerald-400 active:scale-98"
            >
              <CheckCircle2 className="h-5 w-5" />
              <span>Concluir Treino do Dia e Salvar Cargas</span>
            </button>
          </div>
        </div>
      </div>

      {/* Internal fallback SprintTimerModal if parent doesn't supply onOpenSprintTimer */}
      <SprintTimerModal
        isOpen={sprintModalOpen}
        onClose={() => setSprintModalOpen(false)}
        onCompleteSprintSession={onMarkGymComplete}
      />
    </div>
  );
};

export default WorkoutModal;
