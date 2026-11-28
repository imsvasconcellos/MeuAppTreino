import React from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
  Timer,
  CheckCircle2,
} from 'lucide-react';
import type { ActiveRestTimer } from '../types';
import { formatSecondsMMSS } from '../utils/sound';

export interface RestTimerBarProps {
  timer: ActiveRestTimer | null;
  onTogglePause: () => void;
  onReset: () => void;
  onAddSeconds: (delta: number) => void;
  onClose: () => void;
  onToggleSound: () => void;
}

export const RestTimerBar: React.FC<RestTimerBarProps> = ({
  timer,
  onTogglePause,
  onReset,
  onAddSeconds,
  onClose,
  onToggleSound,
}) => {
  if (!timer) return null;

  const isFinished = timer.remainingSeconds <= 0;
  const total = Math.max(1, timer.totalSeconds);
  const elapsed = Math.min(total, Math.max(0, total - timer.remainingSeconds));
  const progressPercent = isFinished ? 100 : Math.round((elapsed / total) * 100);

  return (
    <div
      role="region"
      aria-label="Cronômetro de Descanso Neural"
      data-testid="rest-timer-bar"
      className={`fixed bottom-16 left-0 right-0 z-50 mx-auto max-w-xl px-3 pb-2 transition-all duration-200`}
    >
      <div
        className={`overflow-hidden rounded-2xl border shadow-2xl backdrop-blur-md ${
          isFinished
            ? 'border-emerald-500/80 bg-slate-900/95 shadow-emerald-950/50'
            : 'border-amber-500/40 bg-slate-900/95 shadow-slate-950/80'
        }`}
      >
        {/* Top visual progress bar */}
        <div className="h-1.5 w-full bg-slate-800">
          <div
            className={`h-full transition-all duration-300 ${
              isFinished
                ? 'bg-emerald-400'
                : timer.isRunning
                  ? 'bg-amber-400'
                  : 'bg-slate-500'
            }`}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <div className="p-3">
          {/* Header row: Label & Countdown */}
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              {isFinished ? (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-emerald-400">
                  <CheckCircle2 className="h-5 w-5 animate-pulse" />
                </span>
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/20 text-amber-400">
                  <Timer className="h-5 w-5" />
                </span>
              )}
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  {isFinished ? 'Descanso Concluído — Pronto!' : 'Descanso Neural'}
                </p>
                <p className="truncate text-sm font-medium text-slate-100">
                  {timer.label || 'Série de Força'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                data-testid="rest-timer-display"
                className={`font-mono text-2xl font-bold tracking-tight ${
                  isFinished
                    ? 'text-emerald-400'
                    : timer.isRunning
                      ? 'text-amber-300'
                      : 'text-slate-300'
                }`}
              >
                {formatSecondsMMSS(timer.remainingSeconds)}
              </span>
            </div>
          </div>

          {/* Action buttons row - all min-h-[48px] for sweaty gym hands */}
          <div className="grid grid-cols-6 gap-1.5">
            <button
              type="button"
              onClick={onTogglePause}
              aria-label={timer.isRunning ? 'Pausar descanso' : 'Retomar descanso'}
              data-testid="rest-timer-toggle-pause"
              className={`col-span-2 flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold uppercase tracking-wide transition active:scale-95 ${
                timer.isRunning
                  ? 'bg-amber-500 text-slate-950 hover:bg-amber-400'
                  : 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
              }`}
            >
              {timer.isRunning ? (
                <>
                  <Pause className="h-4 w-4 fill-current" />
                  <span>Pausar</span>
                </>
              ) : (
                <>
                  <Play className="h-4 w-4 fill-current" />
                  <span>{isFinished ? 'Repetir' : 'Retomar'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onAddSeconds(-15)}
              aria-label="Diminuir 15 segundos"
              data-testid="rest-timer-sub-15"
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800/90 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 active:scale-95"
            >
              -15s
            </button>

            <button
              type="button"
              onClick={() => onAddSeconds(15)}
              aria-label="Adicionar 15 segundos"
              data-testid="rest-timer-add-15"
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800/90 text-xs font-semibold text-slate-200 transition hover:bg-slate-700 active:scale-95"
            >
              +15s
            </button>

            <button
              type="button"
              onClick={onReset}
              aria-label="Resetar cronômetro"
              data-testid="rest-timer-reset"
              className="flex min-h-[48px] items-center justify-center rounded-xl border border-slate-700 bg-slate-800/90 text-slate-200 transition hover:bg-slate-700 active:scale-95"
              title="Reiniciar tempo"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <div className="flex gap-1">
              <button
                type="button"
                onClick={onToggleSound}
                aria-label={timer.soundEnabled ? 'Desativar som' : 'Ativar som'}
                data-testid="rest-timer-sound"
                className={`flex min-h-[48px] flex-1 items-center justify-center rounded-xl border transition active:scale-95 ${
                  timer.soundEnabled
                    ? 'border-slate-700 bg-slate-800/90 text-amber-400 hover:bg-slate-700'
                    : 'border-slate-800 bg-slate-900 text-slate-500 hover:bg-slate-800'
                }`}
                title={timer.soundEnabled ? 'Som ativado' : 'Som silenciado'}
              >
                {timer.soundEnabled ? (
                  <Volume2 className="h-4 w-4" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar cronômetro"
                data-testid="rest-timer-close"
                className="flex min-h-[48px] flex-1 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/60 text-slate-400 transition hover:bg-rose-950/60 hover:text-rose-300 active:scale-95"
                title="Fechar barra"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RestTimerBar;
