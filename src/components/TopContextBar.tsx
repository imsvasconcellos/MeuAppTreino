import React from 'react';
import {
  GraduationCap,
  Sun,
  CloudRain,
  SunMedium,
  Bike,
  Dumbbell
} from 'lucide-react';
import { PeriodKey } from '../types';

export interface TopContextBarProps {
  cycleName: string;
  period: PeriodKey;
  onChangePeriod: (period: PeriodKey) => void;
  isRainyDay: boolean;
  onToggleRainyDay: () => void;
  todayLabel: string;
}

export const TopContextBar: React.FC<TopContextBarProps> = ({
  cycleName,
  period,
  onChangePeriod,
  isRainyDay,
  onToggleRainyDay,
  todayLabel
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-md">
      <div className="mx-auto max-w-md px-4 pt-3 pb-3">
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <Dumbbell className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-slate-100">
                Força Neural, Ballet &amp; Bike
              </h1>
              <p className="truncate text-[11px] text-slate-400">
                {cycleName} • <span className="text-emerald-400 font-medium">{todayLabel}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Quick Context Selectors (Section 3.1) */}
        <div className="grid grid-cols-12 gap-2">
          {/* Period Switcher */}
          <div className="col-span-8 flex rounded-xl bg-slate-900 p-1 border border-slate-800">
            <button
              type="button"
              id="btn-period-aulas"
              onClick={() => onChangePeriod('aulas_ballet')}
              className={`flex-1 min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all ${
                period === 'aulas_ballet'
                  ? 'bg-violet-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Aulas (3x)</span>
            </button>
            <button
              type="button"
              id="btn-period-ferias"
              onClick={() => onChangePeriod('ferias_ballet')}
              className={`flex-1 min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition-all ${
                period === 'ferias_ballet'
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Sun className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">Férias</span>
            </button>
          </div>

          {/* Rainy Day Toggle */}
          <button
            type="button"
            id="btn-weather-toggle"
            onClick={onToggleRainyDay}
            aria-pressed={isRainyDay}
            className={`col-span-4 min-h-[48px] flex items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold border transition-all ${
              isRainyDay
                ? 'bg-sky-500/20 border-sky-400/50 text-sky-300 shadow-sm'
                : 'bg-slate-900 border-slate-800 text-emerald-400 hover:border-slate-700'
            }`}
          >
            {isRainyDay ? (
              <>
                <CloudRain className="h-4 w-4 shrink-0 text-sky-400" />
                <span>Chuva</span>
              </>
            ) : (
              <>
                <Bike className="h-4 w-4 shrink-0 text-emerald-400" />
                <SunMedium className="h-3.5 w-3.5 shrink-0 text-amber-400" />
                <span>Seco</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
};
