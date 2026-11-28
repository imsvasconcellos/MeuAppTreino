import React, { useEffect, useState, useCallback } from 'react';
import {
  Bike,
  Flame,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Volume2,
  VolumeX,
  X,
  CheckCircle2,
  Zap,
} from 'lucide-react';
import {
  formatSecondsMMSS,
  playSprintTransitionBeep,
} from '../utils/sound';

export interface SprintTimerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCompleteSprintSession?: () => void;
}

export type SprintPhase = 'warmup' | 'work' | 'rest' | 'finished';

const WARMUP_SECONDS = 600; // 10 min giro leve
const WORK_SECONDS = 15; // 15s esforço máximo
const REST_SECONDS = 180; // 3 min giro leve
const TOTAL_CYCLES = 6;

export const SprintTimerModal: React.FC<SprintTimerModalProps> = ({
  isOpen,
  onClose,
  onCompleteSprintSession,
}) => {
  const [phase, setPhase] = useState<SprintPhase>('work');
  const [cycle, setCycle] = useState<number>(1);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(WORK_SECONDS);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const getPhaseTotalSeconds = (p: SprintPhase): number => {
    switch (p) {
      case 'warmup':
        return WARMUP_SECONDS;
      case 'work':
        return WORK_SECONDS;
      case 'rest':
        return REST_SECONDS;
      case 'finished':
        return 1;
    }
  };

  const advancePhase = useCallback(
    (playCue: boolean) => {
      if (phase === 'warmup') {
        setPhase('work');
        setCycle(1);
        setRemainingSeconds(WORK_SECONDS);
        if (playCue && soundEnabled) playSprintTransitionBeep('work');
        return;
      }

      if (phase === 'work') {
        if (cycle >= TOTAL_CYCLES) {
          setPhase('finished');
          setRemainingSeconds(0);
          setIsRunning(false);
          if (playCue && soundEnabled) playSprintTransitionBeep('finish');
          onCompleteSprintSession?.();
        } else {
          setPhase('rest');
          setRemainingSeconds(REST_SECONDS);
          if (playCue && soundEnabled) playSprintTransitionBeep('rest');
        }
        return;
      }

      if (phase === 'rest') {
        const nextCycle = cycle + 1;
        setCycle(nextCycle);
        setPhase('work');
        setRemainingSeconds(WORK_SECONDS);
        if (playCue && soundEnabled) playSprintTransitionBeep('work');
      }
    },
    [phase, cycle, soundEnabled, onCompleteSprintSession]
  );

  useEffect(() => {
    if (!isOpen || !isRunning || phase === 'finished') return;

    const interval = window.setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [isOpen, isRunning, phase]);

  useEffect(() => {
    if (!isOpen || !isRunning || phase === 'finished') return;
    if (remainingSeconds === 0) {
      advancePhase(true);
    }
  }, [remainingSeconds, isOpen, isRunning, phase, advancePhase]);

  if (!isOpen) return null;

  const handleStartWarmup = () => {
    setPhase('warmup');
    setCycle(1);
    setRemainingSeconds(WARMUP_SECONDS);
    setIsRunning(true);
  };

  const handleReset = () => {
    setIsRunning(false);
    setPhase('work');
    setCycle(1);
    setRemainingSeconds(WORK_SECONDS);
  };

  const handleToggleRunning = () => {
    if (phase === 'finished') {
      setPhase('work');
      setCycle(1);
      setRemainingSeconds(WORK_SECONDS);
      setIsRunning(true);
      if (soundEnabled) playSprintTransitionBeep('work');
      return;
    }
    const nextRunning = !isRunning;
    setIsRunning(nextRunning);
    if (nextRunning && soundEnabled && remainingSeconds === getPhaseTotalSeconds(phase)) {
      playSprintTransitionBeep(phase === 'work' ? 'work' : 'rest');
    }
  };

  const totalForPhase = getPhaseTotalSeconds(phase);
  const progressPercent =
    phase === 'finished'
      ? 100
      : Math.min(100, Math.max(0, Math.round(((totalForPhase - remainingSeconds) / totalForPhase) * 100)));

  const isWorkPhase = phase === 'work';
  const isRestPhase = phase === 'rest';
  const isWarmupPhase = phase === 'warmup';
  const isFinished = phase === 'finished';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Timer de Sprints na Bike"
      data-testid="sprint-timer-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 p-4 backdrop-blur-md"
    >
      <div
        className={`relative w-full max-w-md overflow-hidden rounded-3xl border shadow-2xl transition-colors duration-300 ${
          isWorkPhase
            ? 'border-amber-500/60 bg-slate-900 shadow-amber-950/40'
            : isRestPhase
              ? 'border-emerald-500/50 bg-slate-900 shadow-emerald-950/40'
              : isWarmupPhase
                ? 'border-sky-500/50 bg-slate-900'
                : 'border-emerald-400/70 bg-slate-900'
        }`}
      >
        {/* Top Modal Header */}
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Bike className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-bold text-slate-100">
                Timer de Sprints (Bike)
              </h2>
              <p className="text-xs text-slate-400">
                6 ciclos: 15s esforço máximo / 3 min giro leve
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSoundEnabled((s) => !s)}
              aria-label={soundEnabled ? 'Desativar som' : 'Ativar som'}
              className={`flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border transition ${
                soundEnabled
                  ? 'border-slate-700 bg-slate-800 text-amber-400'
                  : 'border-slate-800 bg-slate-900 text-slate-500'
              }`}
            >
              {soundEnabled ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar Timer de Sprints"
              data-testid="sprint-timer-close"
              className="flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 transition hover:bg-slate-700"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Cycle Dots Indicator */}
        <div className="px-5 pt-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
            <span>
              {isWarmupPhase
                ? 'Aquecimento (10 min)'
                : isFinished
                  ? '6/6 Sprints Concluídos!'
                  : `Ciclo ${cycle} de ${TOTAL_CYCLES}`}
            </span>
            <button
              type="button"
              onClick={isWarmupPhase ? () => advancePhase(false) : handleStartWarmup}
              className="text-xs font-semibold text-sky-400 underline-offset-2 hover:underline"
            >
              {isWarmupPhase ? 'Pular Aquecimento' : 'Iniciar Aquecimento (10m)'}
            </button>
          </div>

          <div className="mt-2.5 grid grid-cols-6 gap-1.5">
            {Array.from({ length: TOTAL_CYCLES }, (_, idx) => {
              const roundNum = idx + 1;
              const isCompleted = isFinished || roundNum < cycle;
              const isCurrent = !isWarmupPhase && !isFinished && roundNum === cycle;
              return (
                <div
                  key={roundNum}
                  className={`h-2.5 rounded-full transition-all ${
                    isCompleted
                      ? 'bg-emerald-500'
                      : isCurrent
                        ? isWorkPhase
                          ? 'bg-amber-400 animate-pulse'
                          : 'bg-emerald-400/70'
                        : 'bg-slate-800'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Main Big Countdown Card */}
        <div className="px-5 py-6 text-center">
          <div
            className={`mx-auto inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-bold uppercase tracking-wider ${
              isWorkPhase
                ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                : isRestPhase
                  ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                  : isWarmupPhase
                    ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                    : 'bg-emerald-500/25 text-emerald-300'
            }`}
          >
            {isWorkPhase && (
              <>
                <Flame className="h-4 w-4 text-amber-400" />
                <span>TIRO MÁXIMO (15s FORÇA-VELOCIDADE)</span>
              </>
            )}
            {isRestPhase && (
              <>
                <Zap className="h-4 w-4 text-emerald-400" />
                <span>GIRO LEVE — RECUPERAÇÃO NEURAL (3 MIN)</span>
              </>
            )}
            {isWarmupPhase && <span>AQUECIMENTO — GIRO LEVE</span>}
            {isFinished && (
              <>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>TREINO DE SPRINTS FINALIZADO!</span>
              </>
            )}
          </div>

          <div
            data-testid="sprint-timer-display"
            className={`mt-4 font-mono text-6xl font-black tracking-tight ${
              isWorkPhase
                ? 'text-amber-400'
                : isRestPhase
                  ? 'text-emerald-400'
                  : isWarmupPhase
                    ? 'text-sky-300'
                    : 'text-emerald-400'
            }`}
          >
            {formatSecondsMMSS(remainingSeconds)}
          </div>

          <p className="mt-2 text-xs text-slate-400">
            {isWorkPhase
              ? 'Marcha firme em trecho plano e seguro. Acelere com potência máxima!'
              : isRestPhase
                ? 'Mantenha as pernas girando soltas sem resistência até o próximo tiro.'
                : isWarmupPhase
                  ? 'Prepare articulações e eleve a frequência cardíaca gradualmente.'
                  : 'Excelente! Faça 5 min de desaquecimento leve até chegar em casa.'}
          </p>

          {/* Progress Bar */}
          <div className="mt-5 h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full transition-all duration-300 ${
                isWorkPhase
                  ? 'bg-amber-400'
                  : isRestPhase
                    ? 'bg-emerald-400'
                    : 'bg-sky-400'
              }`}
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>

        {/* Bottom Big Touch Controls (min-h-[48px]) */}
        <div className="border-t border-slate-800 bg-slate-900/90 p-4">
          <div className="grid grid-cols-4 gap-2.5">
            <button
              type="button"
              onClick={handleToggleRunning}
              data-testid="sprint-timer-toggle"
              className={`col-span-2 flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold uppercase tracking-wide transition active:scale-95 ${
                isRunning
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="h-5 w-5 fill-current" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="h-5 w-5 fill-current" />
                  <span>{isFinished ? 'Reiniciar' : 'Iniciar'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => advancePhase(true)}
              disabled={isFinished}
              data-testid="sprint-timer-skip"
              aria-label="Avançar para próxima fase"
              className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-200 transition hover:bg-slate-700 active:scale-95 disabled:opacity-40"
            >
              <SkipForward className="h-4 w-4" />
              <span>Pular</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              data-testid="sprint-timer-reset"
              aria-label="Resetar timer de sprints"
              className="flex min-h-[52px] items-center justify-center gap-1.5 rounded-2xl border border-slate-700 bg-slate-800 px-3 text-xs font-bold text-slate-200 transition hover:bg-slate-700 active:scale-95"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Zerar</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SprintTimerModal;
