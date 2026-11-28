import React, { useMemo, useState } from 'react';
import {
  Bell,
  Copy,
  Check,
  Save,
  TrendingUp,
  Activity,
  Bike,
  Sparkles,
  Dumbbell,
  FileText,
  History,
} from 'lucide-react';
import {
  DailyChecklist,
  ExerciseLogEntry,
  PeriodKey,
  ScheduleData,
  WeeklyReviewEntry,
} from '../types';

export interface ReviewViewProps {
  schedule: ScheduleData;
  period: PeriodKey;
  logs: ExerciseLogEntry[];
  checklistsByDate: Record<string, DailyChecklist>;
  reviews: WeeklyReviewEntry[];
  onSaveReview: (review: Omit<WeeklyReviewEntry, 'id' | 'dateISO'> & { id?: string; dateISO?: string }) => void;
}

const FATIGUE_LABELS: Record<1 | 2 | 3 | 4 | 5, { short: string; desc: string }> = {
  1: { short: '1 • Pernas leves', desc: 'Recuperação total, explosão máxima' },
  2: { short: '2 • Boa disposição', desc: 'Leve tônus muscular, sem perda de força' },
  3: { short: '3 • Fadiga moderada', desc: 'Cansaço normal do ciclo, técnica estável' },
  4: { short: '4 • Pernas pesadas', desc: 'Velocidade reduzida nos saltos/arrancadas' },
  5: { short: '5 • Fadiga alta', desc: 'Sobrecarga neural/muscular — considerar deload' },
};

export function checkExerciseProgression(
  exerciseId: string,
  logs: ExerciseLogEntry[]
): { shouldProgress: boolean; currentWeightKg: number | null; suggestedMinKg: number | null; suggestedMaxKg: number | null } {
  const exLogs = logs
    .filter((l) => l.exerciseId === exerciseId && l.topWeightKg > 0)
    .sort((a, b) => b.dateISO.localeCompare(a.dateISO));

  if (exLogs.length === 0) {
    return { shouldProgress: false, currentWeightKg: null, suggestedMinKg: null, suggestedMaxKg: null };
  }

  const latest = exLogs[0];
  if (exLogs.length >= 2) {
    const previous = exLogs[1];
    if (
      latest.topWeightKg === previous.topWeightKg &&
      latest.goodSpeed &&
      previous.goodSpeed
    ) {
      const minKg = Math.round(latest.topWeightKg * 1.02 * 2) / 2;
      const maxKg = Math.round(latest.topWeightKg * 1.05 * 2) / 2;
      return {
        shouldProgress: true,
        currentWeightKg: latest.topWeightKg,
        suggestedMinKg: minKg,
        suggestedMaxKg: maxKg,
      };
    }
  }

  return {
    shouldProgress: false,
    currentWeightKg: latest.topWeightKg,
    suggestedMinKg: null,
    suggestedMaxKg: null,
  };
}

export const ReviewView: React.FC<ReviewViewProps> = ({
  schedule,
  period,
  logs,
  checklistsByDate,
  reviews,
  onSaveReview,
}) => {
  const latestReview = reviews.length > 0 ? reviews[0] : null;

  const [legFatigue, setLegFatigue] = useState<1 | 2 | 3 | 4 | 5>(
    latestReview?.legFatigue || 2
  );
  const [bikeSpeedScore, setBikeSpeedScore] = useState<number>(
    latestReview?.bikeSpeedScore || 4
  );
  const [bikeSpeedNotes, setBikeSpeedNotes] = useState<string>(
    latestReview?.bikeSpeedNotes || ''
  );
  const [balletStabilityScore, setBalletStabilityScore] = useState<number>(
    latestReview?.balletStabilityScore || 4
  );
  const [balletStabilityNotes, setBalletStabilityNotes] = useState<string>(
    latestReview?.balletStabilityNotes || ''
  );

  const [savedFeedback, setSavedFeedback] = useState(false);
  const [copiedFeedback, setCopiedFeedback] = useState(false);

  // Resumo dos checklists da semana
  const checklistStats = useMemo(() => {
    const entries = Object.entries(checklistsByDate);
    let bikeDays = 0;
    let gymDays = 0;
    let balletDays = 0;
    let nutritionDays = 0;
    let rainyDays = 0;

    entries.forEach(([, item]) => {
      if (item.bike) bikeDays += 1;
      if (item.gym) gymDays += 1;
      if (item.ballet) balletDays += 1;
      if (item.nutrition) nutritionDays += 1;
      if (item.rainyRoutine) rainyDays += 1;
    });

    return {
      totalTrackedDays: entries.length,
      bikeDays,
      gymDays,
      balletDays,
      nutritionDays,
      rainyDays,
    };
  }, [checklistsByDate]);

  // Resumo de cargas e progressões por exercício
  const exerciseSummaries = useMemo(() => {
    const allExercises: {
      id: string;
      name: string;
      blockName: string;
      sets: number;
      reps: string;
      latestWeightKg: number | null;
      latestDate: string | null;
      shouldProgress: boolean;
      suggestedMinKg: number | null;
      suggestedMaxKg: number | null;
    }[] = [];

    Object.values(schedule.workoutBlocks).forEach((block) => {
      block.exercises.forEach((ex) => {
        const exLogs = logs
          .filter((l) => l.exerciseId === ex.id && l.topWeightKg > 0)
          .sort((a, b) => b.dateISO.localeCompare(a.dateISO));
        const prog = checkExerciseProgression(ex.id, logs);

        allExercises.push({
          id: ex.id,
          name: ex.name,
          blockName: block.name,
          sets: ex.sets,
          reps: ex.reps,
          latestWeightKg: prog.currentWeightKg,
          latestDate: exLogs[0]?.dateISO || null,
          shouldProgress: prog.shouldProgress,
          suggestedMinKg: prog.suggestedMinKg,
          suggestedMaxKg: prog.suggestedMaxKg,
        });
      });
    });

    return allExercises;
  }, [schedule, logs]);

  // Relatório formatado pronto para colar no chat de IA (Gemini)
  const formattedReportText = useMemo(() => {
    const todayISO = new Date().toISOString().slice(0, 10);
    const periodLabel = schedule.schedules[period]?.label || period;

    const exerciseLines = exerciseSummaries.map((ex) => {
      const weightText =
        ex.latestWeightKg !== null ? `${ex.latestWeightKg} kg` : 'Sem carga registrada';
      const progText = ex.shouldProgress
        ? ` [SUGESTÃO DE PROGRESSÃO +2% a +5%: testar ${ex.suggestedMinKg}–${ex.suggestedMaxKg} kg]`
        : '';
      return `- ${ex.name} (${ex.sets}x ${ex.reps}): ${weightText}${progText}`;
    });

    return [
      `=== RESUMO SEMANAL DE TREINO (${schedule.cycleName}) ===`,
      `Data do Check-in: ${todayISO}`,
      `Período Ativo: ${periodLabel}`,
      ``,
      `1. INDICADORES SUBJETIVOS (1 a 5):`,
      `- Percepção de Fadiga nas Pernas: ${legFatigue}/5 (${FATIGUE_LABELS[legFatigue].short})`,
      `- Evolução na Velocidade da Bike: ${bikeSpeedScore}/5${
        bikeSpeedNotes.trim() ? ` — Obs: ${bikeSpeedNotes.trim()}` : ''
      }`,
      `- Estabilidade e Salto no Ballet: ${balletStabilityScore}/5${
        balletStabilityNotes.trim() ? ` — Obs: ${balletStabilityNotes.trim()}` : ''
      }`,
      ``,
      `2. FREQUÊNCIA ACUMULADA (CHECKLISTS):`,
      `- Pedal (15,6 km/dia): ${checklistStats.bikeDays} dia(s)${
        checklistStats.rainyDays > 0
          ? ` + ${checklistStats.rainyDays} dia(s) de Rotina de Chuva`
          : ''
      }`,
      `- Treinos de Força / Academia: ${checklistStats.gymDays} sessão(ões) (${logs.length} registros de exercícios)`,
      `- Aulas / Técnica de Ballet: ${checklistStats.balletDays} sessão(ões)`,
      `- Lanche Pré-Treino (15h30): ${checklistStats.nutritionDays} dia(s)`,
      ``,
      `3. CARGAS ATUAIS E ALERTAS DE PROGRESSÃO NEURAL:`,
      ...exerciseLines,
      ``,
      `4. SOLICITAÇÃO PARA REAVALIAÇÃO (IA / GEMINI):`,
      `Com base nos indicadores de fadiga nas pernas, velocidade nos 15,6 km de bike, estabilidade no ballet e cargas acima, avalie se devo manter, progredir (+2% a +5%) ou ajustar o volume/intensidade do cronograma JSON para a próxima semana.`,
    ].join('\n');
  }, [
    schedule,
    period,
    legFatigue,
    bikeSpeedScore,
    bikeSpeedNotes,
    balletStabilityScore,
    balletStabilityNotes,
    checklistStats,
    exerciseSummaries,
    logs.length,
  ]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveReview({
      legFatigue,
      bikeSpeedScore,
      bikeSpeedNotes: bikeSpeedNotes.trim(),
      balletStabilityScore,
      balletStabilityNotes: balletStabilityNotes.trim(),
    });
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 3000);
  };

  const handleCopyReport = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(formattedReportText);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = formattedReportText;
        textArea.style.position = 'fixed';
        textArea.style.opacity = '0';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 3500);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = formattedReportText;
      textArea.style.position = 'fixed';
      textArea.style.opacity = '0';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopiedFeedback(true);
      setTimeout(() => setCopiedFeedback(false), 3500);
    }
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Banner de Lembrete Domingos às 18h */}
      <div className="rounded-2xl bg-gradient-to-r from-violet-950/80 via-slate-900 to-emerald-950/60 border border-violet-500/40 p-4 shadow-lg">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-violet-500/20 text-violet-300 shrink-0">
            <Bell className="w-5 h-5" />
          </div>
          <div>
            <span className="text-xs font-extrabold uppercase tracking-wider text-violet-300">
              Check-in Semanal — Domingos às 18h
            </span>
            <h2 className="text-lg font-bold text-white mt-0.5">
              Reavaliação de Força Neural, Bike & Ballet
            </h2>
            <p className="text-xs text-slate-300 mt-1 leading-relaxed">
              Registre como suas pernas responderam à semana e copie o resumo estruturado para ajustar cargas ou periodização com a IA.
            </p>
          </div>
        </div>
      </div>

      {/* Formulário Interativo */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-5 shadow-md"
      >
        {/* 1. Fadiga nas pernas */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-sm font-bold text-white flex items-center gap-2">
              <Activity className="w-4 h-4 text-rose-400" />
              1. Percepção de fadiga nas pernas (1 a 5)
            </label>
            <span className="text-xs font-semibold text-emerald-400">
              {FATIGUE_LABELS[legFatigue].short}
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {([1, 2, 3, 4, 5] as const).map((level) => {
              const isSelected = legFatigue === level;
              return (
                <button
                  key={level}
                  type="button"
                  onClick={() => setLegFatigue(level)}
                  className={`flex flex-col items-center justify-center py-2.5 px-2 rounded-xl border font-bold text-sm transition-all min-h-[48px] ${
                    isSelected
                      ? level <= 2
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 shadow-md'
                        : level === 3
                        ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md'
                        : 'bg-rose-500 text-white border-rose-400 shadow-md'
                      : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span className="text-base">{level}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-400">
            {FATIGUE_LABELS[legFatigue].desc}
          </p>
        </div>

        {/* 2. Evolução na velocidade da bike */}
        <div className="space-y-2.5 pt-3 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <label className="text-sm font-bold text-white flex items-center gap-2">
              <Bike className="w-4 h-4 text-emerald-400" />
              2. Evolução na velocidade da Bike (15,6 km / Sprints)
            </label>
            <span className="text-xs font-semibold text-emerald-400">
              Nota: {bikeSpeedScore}/5
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                type="button"
                onClick={() => setBikeSpeedScore(score)}
                className={`py-2.5 rounded-xl border font-bold text-sm transition-all min-h-[48px] ${
                  bikeSpeedScore === score
                    ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {score}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={bikeSpeedNotes}
            onChange={(e) => setBikeSpeedNotes(e.target.value)}
            placeholder="Observação na bike (ex.: arrancada mais rápida nos semáforos, cadência 90+ rpm fácil)"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 min-h-[44px]"
          />
        </div>

        {/* 3. Estabilidade e salto no Ballet */}
        <div className="space-y-2.5 pt-3 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <label className="text-sm font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              3. Estabilidade / Salto no Ballet
            </label>
            <span className="text-xs font-semibold text-amber-400">
              Nota: {balletStabilityScore}/5
            </span>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {[1, 2, 3, 4, 5].map((score) => (
              <button
                key={score}
                type="button"
                onClick={() => setBalletStabilityScore(score)}
                className={`py-2.5 rounded-xl border font-bold text-sm transition-all min-h-[48px] ${
                  balletStabilityScore === score
                    ? 'bg-amber-500 text-slate-950 border-amber-400'
                    : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                {score}
              </button>
            ))}
          </div>

          <input
            type="text"
            value={balletStabilityNotes}
            onChange={(e) => setBalletStabilityNotes(e.target.value)}
            placeholder="Observação no ballet (ex.: relevé mais firme, petit allegro com aterrissagem macia)"
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-500 min-h-[44px]"
          />
        </div>

        {/* Botões de Ação */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700 transition-all min-h-[48px]"
          >
            {savedFeedback ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                Check-in Salvo!
              </>
            ) : (
              <>
                <Save className="w-4 h-4 text-emerald-400" />
                Salvar Check-in
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopyReport}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 font-extrabold text-sm shadow-lg shadow-emerald-500/20 transition-all min-h-[48px]"
          >
            {copiedFeedback ? (
              <>
                <Check className="w-5 h-5" />
                Copiado para a área de transferência!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                Copiar Resumo para Reavaliação
              </>
            )}
          </button>
        </div>

        {copiedFeedback && (
          <div
            role="status"
            className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 p-3 text-xs text-emerald-200 font-medium text-center"
          >
            Copiado para a área de transferência! Agora basta colar no chat da IA para solicitar ajustes de carga ou novo ciclo JSON.
          </div>
        )}
      </form>

      {/* Resumo Automático de Treinos Concluídos e Cargas da Semana */}
      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Dumbbell className="w-4 h-4 text-violet-400" />
            <h3 className="text-base font-bold text-white">
              Resumo Automático & Cargas Registradas
            </h3>
          </div>
          <span className="text-xs text-slate-400">
            {logs.length} registro(s) no histórico
          </span>
        </div>

        {/* Mini placar de frequência */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
            <span className="text-[11px] text-slate-400 block">Bike / Chuva</span>
            <span className="text-base font-bold text-emerald-400">
              {checklistStats.bikeDays + checklistStats.rainyDays} dias
            </span>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
            <span className="text-[11px] text-slate-400 block">Academia</span>
            <span className="text-base font-bold text-violet-400">
              {checklistStats.gymDays} sessões
            </span>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
            <span className="text-[11px] text-slate-400 block">Ballet</span>
            <span className="text-base font-bold text-amber-400">
              {checklistStats.balletDays} aulas
            </span>
          </div>
          <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-2.5">
            <span className="text-[11px] text-slate-400 block">Pré-Treino</span>
            <span className="text-base font-bold text-sky-400">
              {checklistStats.nutritionDays} dias
            </span>
          </div>
        </div>

        {/* Lista de últimas cargas e alertas de progressão */}
        <div className="space-y-2">
          {exerciseSummaries.map((ex) => (
            <div
              key={ex.id}
              className="flex flex-wrap items-center justify-between gap-2 bg-slate-950/70 border border-slate-800/80 rounded-xl p-3 text-xs"
            >
              <div>
                <p className="font-bold text-slate-200">{ex.name}</p>
                <p className="text-slate-400">
                  {ex.blockName} • {ex.sets}x {ex.reps}
                </p>
              </div>

              <div className="flex items-center gap-2">
                {ex.shouldProgress && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 font-bold">
                    <TrendingUp className="w-3.5 h-3.5" />
                    +2% a +5% ({ex.suggestedMinKg}–{ex.suggestedMaxKg} kg)
                  </span>
                )}
                <span
                  className={`px-2.5 py-1 rounded-lg font-bold ${
                    ex.latestWeightKg !== null
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-900 text-slate-500'
                  }`}
                >
                  {ex.latestWeightKg !== null
                    ? `${ex.latestWeightKg} kg`
                    : 'Sem carga'}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Pré-visualização do texto que será copiado */}
        <div className="pt-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-1.5">
            <FileText className="w-3.5 h-3.5" />
            Pré-visualização do Resumo para IA:
          </div>
          <pre className="bg-slate-950 border border-slate-800 rounded-xl p-3 text-[11px] text-slate-300 whitespace-pre-wrap font-mono max-h-48 overflow-y-auto">
            {formattedReportText}
          </pre>
        </div>
      </section>

      {/* Histórico de Check-ins Salvos */}
      {reviews.length > 0 && (
        <section className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 space-y-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-400">
            <History className="w-4 h-4" />
            Últimos Check-ins Salvos ({reviews.length})
          </div>
          <div className="space-y-2">
            {reviews.slice(0, 5).map((rev) => (
              <div
                key={rev.id}
                className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 text-xs flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold text-white">{rev.dateISO}</span>
                  <span className="text-slate-400 ml-2">
                    Fadiga: {rev.legFatigue}/5 • Bike: {rev.bikeSpeedScore}/5 • Ballet: {rev.balletStabilityScore}/5
                  </span>
                </div>
                {(rev.bikeSpeedNotes || rev.balletStabilityNotes) && (
                  <p className="w-full text-slate-300 mt-1">
                    {[rev.bikeSpeedNotes, rev.balletStabilityNotes]
                      .filter(Boolean)
                      .join(' | ')}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ReviewView;
