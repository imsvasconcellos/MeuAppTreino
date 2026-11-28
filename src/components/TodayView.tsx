import React, { useState } from 'react';
import {
  Bike,
  CloudRain,
  Briefcase,
  Dumbbell,
  Sparkles,
  CheckCircle2,
  Circle,
  Coffee,
  Clock,
  Timer,
  RotateCcw,
  ChevronRight,
  Info,
  Zap,
} from 'lucide-react';
import {
  DayKey,
  DayPlan,
  PeriodKey,
  ScheduleData,
  DailyChecklist,
} from '../types';

export const DAY_LABELS: Record<DayKey, string> = {
  segunda: 'Segunda-feira',
  terca: 'Terça-feira',
  quarta: 'Quarta-feira',
  quinta: 'Quinta-feira',
  sexta: 'Sexta-feira',
  sabado: 'Sábado',
  domingo: 'Domingo',
};

export const DAY_SHORT_LABELS: Record<DayKey, string> = {
  segunda: 'Seg',
  terca: 'Ter',
  quarta: 'Qua',
  quinta: 'Qui',
  sexta: 'Sex',
  sabado: 'Sáb',
  domingo: 'Dom',
};

export const ORDERED_DAYS: DayKey[] = [
  'segunda',
  'terca',
  'quarta',
  'quinta',
  'sexta',
  'sabado',
  'domingo',
];

export interface TodayViewProps {
  schedule: ScheduleData;
  period: PeriodKey;
  selectedDay: DayKey;
  todayDay: DayKey;
  onSelectDay: (day: DayKey) => void;
  dayPlan: DayPlan;
  isRainyDay: boolean;
  checklist: DailyChecklist;
  onToggleChecklist: (key: keyof DailyChecklist) => void;
  onOpenWorkoutBlock: (blockId: string) => void;
  onOpenSprintTimer?: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  schedule,
  period,
  selectedDay,
  todayDay,
  onSelectDay,
  dayPlan,
  isRainyDay,
  checklist,
  onToggleChecklist,
  onOpenWorkoutBlock,
  onOpenSprintTimer,
}) => {
  const [rainyItemsChecked, setRainyItemsChecked] = useState<Record<number, boolean>>({});

  const isViewingToday = selectedDay === todayDay;
  const gymBlock = dayPlan.gymBlockId
    ? schedule.workoutBlocks[dayPlan.gymBlockId]
    : null;

  const toggleRainyItem = (idx: number) => {
    setRainyItemsChecked((prev) => ({
      ...prev,
      [idx]: !prev[idx],
    }));
  };

  const completedChecklistCount = [
    isRainyDay ? Boolean(checklist.rainyRoutine || checklist.bike) : checklist.bike,
    checklist.gym,
    checklist.ballet,
    checklist.nutrition,
  ].filter(Boolean).length;

  return (
    <div className="space-y-5 pb-8">
      {/* Header do Dia + Seletor Rápido de Dias */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4 shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                {isViewingToday ? 'Roteiro de Hoje' : 'Visualizando Outro Dia'}
              </span>
              <span className="text-xs text-slate-400 bg-slate-800 px-2 py-0.5 rounded-full">
                {schedule.schedules[period]?.label || period}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-white mt-0.5">
              {DAY_LABELS[selectedDay]}
            </h2>
          </div>

          {!isViewingToday && (
            <button
              type="button"
              onClick={() => onSelectDay(todayDay)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 text-xs font-semibold transition-colors min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Voltar para Hoje ({DAY_SHORT_LABELS[todayDay]})
            </button>
          )}
        </div>

        {/* Barra de dias da semana para consulta rápida */}
        <div className="grid grid-cols-7 gap-1.5 pt-2 border-t border-slate-800/80">
          {ORDERED_DAYS.map((day) => {
            const isSelected = day === selectedDay;
            const isToday = day === todayDay;
            return (
              <button
                key={day}
                type="button"
                onClick={() => onSelectDay(day)}
                className={`flex flex-col items-center justify-center py-2 rounded-xl text-xs font-medium transition-all min-h-[44px] ${
                  isSelected
                    ? 'bg-emerald-500 text-slate-950 font-bold shadow-md shadow-emerald-500/20'
                    : isToday
                    ? 'bg-slate-800 text-emerald-400 border border-emerald-500/40'
                    : 'bg-slate-950/60 text-slate-400 hover:bg-slate-800/60 hover:text-slate-200'
                }`}
              >
                <span>{DAY_SHORT_LABELS[day]}</span>
                {isToday && (
                  <span
                    className={`text-[9px] uppercase tracking-tighter mt-0.5 ${
                      isSelected ? 'text-slate-950 font-extrabold' : 'text-emerald-400'
                    }`}
                  >
                    Hoje
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* LINHA DO TEMPO DO DIA */}
      <div className="space-y-4">
        {/* 1. MANHÃ (PRÉ-07H) */}
        <section
          aria-label="Manhã"
          className={`rounded-2xl border p-4 transition-all ${
            isRainyDay
              ? 'bg-sky-950/30 border-sky-500/40'
              : 'bg-slate-900 border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              <div
                className={`p-2 rounded-xl ${
                  isRainyDay
                    ? 'bg-sky-500/20 text-sky-400'
                    : 'bg-emerald-500/20 text-emerald-400'
                }`}
              >
                {isRainyDay ? (
                  <CloudRain className="w-5 h-5" />
                ) : (
                  <Bike className="w-5 h-5" />
                )}
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Manhã • Pré-07h00
                </span>
                <h3 className="text-base font-bold text-white">
                  {isRainyDay
                    ? schedule.commute.rainyDayRoutine.title
                    : 'Deslocamento de Bike (Ida + Volta)'}
                </h3>
              </div>
            </div>

            {!isRainyDay && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {String(schedule.commute.distanceOneWayKm).replace('.', ',')} km ida +{' '}
                {String(schedule.commute.distanceOneWayKm).replace('.', ',')} km volta ={' '}
                {String(schedule.commute.distanceTotalKm).replace('.', ',')} km/dia
              </span>
            )}
          </div>

          {!isRainyDay ? (
            <div className="mt-2 space-y-2">
              <div className="bg-slate-950/70 border border-slate-800/80 rounded-xl p-3">
                <p className="text-xs text-slate-400 uppercase font-semibold mb-1">
                  Meta de Pedal do Dia ({String(schedule.commute.distanceTotalKm).replace('.', ',')} km/dia)
                </p>
                <p className="text-sm font-medium text-emerald-300">
                  {dayPlan.bike}
                </p>
              </div>
            </div>
          ) : (
            <div className="mt-2 space-y-3">
              <p className="text-sm text-sky-200/90">
                {schedule.commute.rainyDayRoutine.description}
              </p>
              <div className="space-y-2">
                {schedule.commute.rainyDayRoutine.items.map((item, idx) => {
                  const checked = Boolean(rainyItemsChecked[idx]);
                  return (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => toggleRainyItem(idx)}
                      className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all min-h-[48px] ${
                        checked
                          ? 'bg-sky-500/20 border-sky-400/50 text-sky-100'
                          : 'bg-slate-950/60 border-slate-800 text-slate-200 hover:border-sky-500/40'
                      }`}
                    >
                      {checked ? (
                        <CheckCircle2 className="w-5 h-5 text-sky-400 shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-slate-500 shrink-0" />
                      )}
                      <span
                        className={`text-sm ${
                          checked ? 'line-through text-sky-200/70' : ''
                        }`}
                      >
                        {item}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* 2. TRABALHO & LANCHE PRÉ-TREINO */}
        <section
          aria-label="Trabalho"
          className="rounded-2xl bg-slate-900/70 border border-slate-800/90 p-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-slate-800 text-slate-300">
                <Briefcase className="w-4 h-4" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Trabalho • {schedule.workHours.start} – {schedule.workHours.end}
                </span>
                <p className="text-sm font-medium text-slate-200">
                  Rotina profissional + hidratação constante
                </p>
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2.5 bg-amber-500/10 border border-amber-500/30 rounded-xl p-3">
            <Coffee className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="text-xs text-amber-200">
              <span className="font-bold text-amber-300">Alerta Pré-Treino (~15:30): </span>
              Lanche com carboidrato 45–60 min antes do treino — por volta de 15:30.
            </div>
          </div>
        </section>

        {/* 3. TARDE (16:30 / ACADEMIA OU SPRINTS) */}
        <section
          aria-label="Tarde"
          className="rounded-2xl bg-slate-900 border border-slate-800 p-4 shadow-md"
        >
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-violet-500/20 text-violet-400">
                <Dumbbell className="w-5 h-5" />
              </div>
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
                  Tarde • {dayPlan.gymTime || '16:30'}
                </span>
                <h3 className="text-base font-bold text-white">
                  {gymBlock ? gymBlock.name : 'Recuperação Neural / Volta de Bike'}
                </h3>
              </div>
            </div>

            {gymBlock && (
              <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full bg-violet-500/15 text-violet-300 border border-violet-500/30">
                <Clock className="w-3.5 h-3.5" />
                {gymBlock.durationMin} min
              </span>
            )}
          </div>

          {gymBlock ? (
            <div className="space-y-3">
              <div
                onClick={() => onOpenWorkoutBlock(gymBlock.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpenWorkoutBlock(gymBlock.id);
                  }
                }}
                className="group cursor-pointer rounded-xl bg-slate-950/80 hover:bg-slate-950 border border-violet-500/30 hover:border-violet-400 p-3.5 transition-all"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-violet-300 mb-1">
                      Foco do Bloco ({gymBlock.exercises.length} exercícios)
                    </p>
                    <p className="text-sm text-slate-200 font-medium">
                      {gymBlock.focus}
                    </p>
                  </div>
                  <ChevronRight className="w-5 h-5 text-violet-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  {gymBlock.exercises.map((ex) => (
                    <span
                      key={ex.id}
                      className="text-xs bg-slate-900 text-slate-300 border border-slate-800 px-2.5 py-1 rounded-lg"
                    >
                      {ex.name} ({ex.sets}x)
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={() => onOpenWorkoutBlock(gymBlock.id)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 active:bg-violet-700 text-white font-bold text-sm shadow-lg shadow-violet-600/25 transition-all min-h-[48px]"
                >
                  <Zap className="w-4 h-4" />
                  Iniciar Treino ({gymBlock.name})
                </button>

                {(gymBlock.id === 'sprints_bike' || onOpenSprintTimer) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenSprintTimer) {
                        onOpenSprintTimer();
                      } else {
                        onOpenWorkoutBlock(gymBlock.id);
                      }
                    }}
                    className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 font-semibold text-sm transition-all min-h-[48px]"
                  >
                    <Timer className="w-4 h-4" />
                    Timer de Sprints (6x 15s/3m)
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-3.5 text-sm text-slate-300">
              <p className="font-medium text-slate-200">
                Sem bloco de academia hoje.
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Aproveite para preservar o sistema nervoso central ou focar no pedal da volta ({dayPlan.bike}).
              </p>
            </div>
          )}
        </section>

        {/* 4. NOITE (BALLET & NOTA EXTRA) */}
        <section
          aria-label="Noite"
          className="rounded-2xl bg-slate-900 border border-slate-800 p-4"
        >
          <div className="flex items-center gap-2.5 mb-2">
            <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Noite • Ballet & Recuperação
              </span>
              <h3 className="text-base font-bold text-white">
                {dayPlan.ballet ? dayPlan.ballet : 'Noite Livre / Descanso Técnico'}
              </h3>
            </div>
          </div>

          {dayPlan.extra && (
            <div className="mt-2.5 flex items-start gap-2.5 bg-slate-950/70 border border-slate-800 rounded-xl p-3">
              <Info className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-white">Observação do dia: </span>
                {dayPlan.extra}
              </p>
            </div>
          )}
        </section>
      </div>

      {/* 5. CHECKLIST RÁPIDO DO DIA */}
      <section
        aria-label="Checklist Rápido do Dia"
        className="rounded-2xl bg-slate-900 border border-slate-800 p-4 shadow-lg"
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base font-bold text-white">
              Checklist Rápido do Dia
            </h3>
            <p className="text-xs text-slate-400">
              Toque para registrar os pilares concluídos hoje
            </p>
          </div>
          <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            {completedChecklistCount}/4 concluídos
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {/* Botão 1: Bike ou Rotina de Chuva */}
          <button
            type="button"
            onClick={() =>
              onToggleChecklist(isRainyDay ? 'rainyRoutine' : 'bike')
            }
            className={`flex items-center justify-between px-4 py-3 rounded-xl border font-semibold text-sm transition-all min-h-[48px] ${
              (isRainyDay ? checklist.rainyRoutine : checklist.bike)
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <span className="flex items-center gap-2.5">
              {isRainyDay ? (
                <CloudRain className="w-4 h-4 text-sky-400" />
              ) : (
                <Bike className="w-4 h-4 text-emerald-400" />
              )}
              {isRainyDay ? 'Rotina Chuva (15–20m)' : 'Bike (15,6 km)'}
            </span>
            {(isRainyDay ? checklist.rainyRoutine : checklist.bike) ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Circle className="w-5 h-5 text-slate-600" />
            )}
          </button>

          {/* Botão 2: Academia */}
          <button
            type="button"
            onClick={() => onToggleChecklist('gym')}
            className={`flex items-center justify-between px-4 py-3 rounded-xl border font-semibold text-sm transition-all min-h-[48px] ${
              checklist.gym
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Dumbbell className="w-4 h-4 text-violet-400" />
              Academia / Força
            </span>
            {checklist.gym ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Circle className="w-5 h-5 text-slate-600" />
            )}
          </button>

          {/* Botão 3: Ballet */}
          <button
            type="button"
            onClick={() => onToggleChecklist('ballet')}
            className={`flex items-center justify-between px-4 py-3 rounded-xl border font-semibold text-sm transition-all min-h-[48px] ${
              checklist.ballet
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Sparkles className="w-4 h-4 text-amber-400" />
              Ballet / Técnica
            </span>
            {checklist.ballet ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Circle className="w-5 h-5 text-slate-600" />
            )}
          </button>

          {/* Botão 4: Alimentação Pré-treino */}
          <button
            type="button"
            onClick={() => onToggleChecklist('nutrition')}
            className={`flex items-center justify-between px-4 py-3 rounded-xl border font-semibold text-sm transition-all min-h-[48px] ${
              checklist.nutrition
                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-200'
                : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
            }`}
          >
            <span className="flex items-center gap-2.5">
              <Coffee className="w-4 h-4 text-amber-300" />
              Alimentação (Pré-treino)
            </span>
            {checklist.nutrition ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            ) : (
              <Circle className="w-5 h-5 text-slate-600" />
            )}
          </button>
        </div>
      </section>
    </div>
  );
};

export default TodayView;
