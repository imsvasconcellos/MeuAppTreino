import React, { useState } from 'react';
import {
  Bike,
  Dumbbell,
  Sparkles,
  Calendar,
  SlidersHorizontal,
  RotateCcw,
  Eye,
  Check,
  X,
  ArrowLeftRight,
} from 'lucide-react';
import {
  DayKey,
  DayOverrideMap,
  DayPlan,
  PeriodKey,
  ScheduleData,
} from '../types';
import { DAY_LABELS, ORDERED_DAYS } from './TodayView';

export interface WeekViewProps {
  schedule: ScheduleData;
  period: PeriodKey;
  todayDay: DayKey;
  selectedDay: DayKey;
  dayOverrides: DayOverrideMap;
  onSelectDayAndNavigate: (day: DayKey) => void;
  onOpenWorkoutBlock: (blockId: string) => void;
  onUpdateDayOverride: (day: DayKey, override: Partial<DayPlan> | null) => void;
  onResetWeekOverrides: () => void;
}

export const WeekView: React.FC<WeekViewProps> = ({
  schedule,
  period,
  todayDay,
  selectedDay,
  dayOverrides,
  onSelectDayAndNavigate,
  onOpenWorkoutBlock,
  onUpdateDayOverride,
  onResetWeekOverrides,
}) => {
  const [editingDay, setEditingDay] = useState<DayKey | null>(null);
  const [draftGymBlockId, setDraftGymBlockId] = useState<string>('');
  const [draftGymTime, setDraftGymTime] = useState<string>('16:30');
  const [draftBallet, setDraftBallet] = useState<string>('');
  const [draftBike, setDraftBike] = useState<string>('');
  const [draftExtra, setDraftExtra] = useState<string>('');
  const [swapTargetDay, setSwapTargetDay] = useState<DayKey>('sabado');

  const periodSchedule = schedule.schedules[period];
  const workoutBlockList = Object.values(schedule.workoutBlocks);
  const hasAnyOverride = Object.keys(dayOverrides).length > 0;

  const getEffectiveDayPlan = (day: DayKey): DayPlan => {
    const base = periodSchedule.days[day];
    const override = dayOverrides[day];
    if (!override) return base;
    return {
      ...base,
      ...override,
    };
  };

  const startEditingDay = (day: DayKey) => {
    const plan = getEffectiveDayPlan(day);
    setEditingDay(day);
    setDraftGymBlockId(plan.gymBlockId || '');
    setDraftGymTime(plan.gymTime || '16:30');
    setDraftBallet(plan.ballet || '');
    setDraftBike(plan.bike || '');
    setDraftExtra(plan.extra || '');
    const defaultTarget = ORDERED_DAYS.find((d) => d !== day) || 'sabado';
    setSwapTargetDay(defaultTarget);
  };

  const handleSaveDayAdjustment = (day: DayKey) => {
    onUpdateDayOverride(day, {
      gymBlockId: draftGymBlockId ? draftGymBlockId : null,
      gymTime: draftGymBlockId ? draftGymTime || '16:30' : null,
      ballet: draftBallet.trim() ? draftBallet.trim() : null,
      bike: draftBike.trim() || periodSchedule.days[day].bike,
      extra: draftExtra.trim() || periodSchedule.days[day].extra,
    });
    setEditingDay(null);
  };

  const handleSwapDays = (sourceDay: DayKey, targetDay: DayKey) => {
    if (sourceDay === targetDay) return;
    const sourcePlan = getEffectiveDayPlan(sourceDay);
    const targetPlan = getEffectiveDayPlan(targetDay);

    onUpdateDayOverride(sourceDay, {
      gymBlockId: targetPlan.gymBlockId,
      gymTime: targetPlan.gymTime,
      ballet: targetPlan.ballet,
      bike: targetPlan.bike,
      extra: targetPlan.extra,
    });
    onUpdateDayOverride(targetDay, {
      gymBlockId: sourcePlan.gymBlockId,
      gymTime: sourcePlan.gymTime,
      ballet: sourcePlan.ballet,
      bike: sourcePlan.bike,
      extra: sourcePlan.extra,
    });
    setEditingDay(null);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Cabeçalho da Semana */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-emerald-400" />
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Visão Semanal
            </span>
          </div>
          <h2 className="text-xl font-bold text-white mt-0.5">
            {periodSchedule.label}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Toque em qualquer dia para visualizar na aba Hoje ou ajustar a 3ª aula de Ballet / treino.
          </p>
        </div>

        {hasAnyOverride && (
          <button
            type="button"
            onClick={onResetWeekOverrides}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold transition-all min-h-[48px]"
          >
            <RotateCcw className="w-4 h-4" />
            Restaurar Semana Padrão
          </button>
        )}
      </div>

      {/* Lista de Segunda a Domingo */}
      <div className="space-y-3">
        {ORDERED_DAYS.map((day) => {
          const plan = getEffectiveDayPlan(day);
          const isToday = day === todayDay;
          const isSelected = day === selectedDay;
          const isOverridden = Boolean(dayOverrides[day]);
          const gymBlock = plan.gymBlockId
            ? schedule.workoutBlocks[plan.gymBlockId]
            : null;
          const isEditing = editingDay === day;

          return (
            <div
              key={day}
              className={`rounded-2xl border p-4 transition-all ${
                isToday
                  ? 'bg-slate-900 border-emerald-500/60 shadow-lg shadow-emerald-500/5'
                  : isSelected
                  ? 'bg-slate-900/90 border-violet-500/50'
                  : 'bg-slate-900/70 border-slate-800'
              }`}
            >
              {/* Topo do card do dia */}
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="text-base font-bold text-white">
                    {DAY_LABELS[day]}
                  </h3>
                  {isToday && (
                    <span className="text-[11px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                      HOJE
                    </span>
                  )}
                  {isOverridden && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                      Ajustado na semana
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onSelectDayAndNavigate(day)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold transition-colors min-h-[40px]"
                  >
                    <Eye className="w-3.5 h-3.5 text-emerald-400" />
                    Ver no Hoje
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      isEditing ? setEditingDay(null) : startEditingDay(day)
                    }
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors min-h-[40px] ${
                      isEditing
                        ? 'bg-amber-500 text-slate-950 font-bold'
                        : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
                    }`}
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Trocar / Ajustar Dia na Semana
                  </button>
                </div>
              </div>

              {/* Resumo das atividades do dia */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                {/* Bike */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-2.5 flex items-start gap-2">
                  <Bike className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Bike
                    </span>
                    <span className="text-slate-200 font-medium">
                      {plan.bike}
                    </span>
                  </div>
                </div>

                {/* Academia */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-2.5 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2">
                    <Dumbbell className="w-4 h-4 text-violet-400 shrink-0 mt-0.5" />
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Academia {plan.gymTime ? `(${plan.gymTime})` : ''}
                      </span>
                      {gymBlock ? (
                        <button
                          type="button"
                          onClick={() => onOpenWorkoutBlock(gymBlock.id)}
                          className="text-violet-300 hover:text-violet-200 font-bold underline underline-offset-2 text-left"
                        >
                          {gymBlock.name}
                        </button>
                      ) : (
                        <span className="text-slate-500">Descanso de força</span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Ballet */}
                <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-2.5 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">
                      Ballet / Noite
                    </span>
                    <span
                      className={
                        plan.ballet
                          ? 'text-amber-300 font-semibold'
                          : 'text-slate-500'
                      }
                    >
                      {plan.ballet || 'Livre / Descanso'}
                    </span>
                  </div>
                </div>
              </div>

              {plan.extra && (
                <p className="mt-2.5 text-xs text-slate-400 italic">
                  • {plan.extra}
                </p>
              )}

              {/* Painel de Ajuste / Troca de Dia na Semana */}
              {isEditing && (
                <div className="mt-4 pt-4 border-t border-slate-800 space-y-3 bg-slate-950/90 p-3.5 rounded-xl">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Ajustar {DAY_LABELS[day]} nesta semana
                    </h4>
                    {isOverridden && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateDayOverride(day, null);
                          setEditingDay(null);
                        }}
                        className="text-xs text-rose-400 hover:text-rose-300 font-semibold"
                      >
                        Remover ajuste deste dia
                      </button>
                    )}
                  </div>

                  {/* Troca rápida com outro dia (ex: 3ª aula de ballet mudou de sábado para quarta) */}
                  <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 space-y-2">
                    <label className="block text-xs font-semibold text-slate-300">
                      Trocar programação completa com outro dia da semana:
                    </label>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        aria-label="Selecionar dia para trocar"
                        value={swapTargetDay}
                        onChange={(e) =>
                          setSwapTargetDay(e.target.value as DayKey)
                        }
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white min-h-[44px]"
                      >
                        {ORDERED_DAYS.filter((d) => d !== day).map((d) => (
                          <option key={d} value={d}>
                            {DAY_LABELS[d]}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleSwapDays(day, swapTargetDay)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold min-h-[44px]"
                      >
                        <ArrowLeftRight className="w-4 h-4" />
                        Inverter Dias
                      </button>
                    </div>
                  </div>

                  {/* Edição individual de Bloco de Academia e Ballet */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Bloco de Academia / Velocidade
                      </label>
                      <select
                        aria-label="Bloco de Academia do Dia"
                        value={draftGymBlockId}
                        onChange={(e) => setDraftGymBlockId(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white min-h-[44px]"
                      >
                        <option value="">Sem Academia (Descanso / Recuperação)</option>
                        {workoutBlockList.map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.name} ({b.durationMin} min)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Aula de Ballet / Rotina Noturna
                      </label>
                      <input
                        type="text"
                        value={draftBallet}
                        onChange={(e) => setDraftBallet(e.target.value)}
                        placeholder="Ex.: 3ª Aula de Ballet à noite (ou vazio)"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Instrução de Bike
                      </label>
                      <input
                        type="text"
                        value={draftBike}
                        onChange={(e) => setDraftBike(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white min-h-[44px]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-300 mb-1">
                        Observação Extra
                      </label>
                      <input
                        type="text"
                        value={draftExtra}
                        onChange={(e) => setDraftExtra(e.target.value)}
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-sm text-white min-h-[44px]"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setEditingDay(null)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold min-h-[48px]"
                    >
                      <X className="w-4 h-4" />
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveDayAdjustment(day)}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold min-h-[48px]"
                    >
                      <Check className="w-4 h-4" />
                      Salvar Ajuste do Dia
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default WeekView;
