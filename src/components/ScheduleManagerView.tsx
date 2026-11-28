import React, { useState, useEffect } from 'react';
import {
  Download,
  Upload,
  Copy,
  Check,
  RotateCcw,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Plus,
  Trash2,
  FileJson,
  Save,
} from 'lucide-react';
import { Exercise, ScheduleData, WorkoutBlock } from '../types';

export interface ScheduleManagerViewProps {
  schedule: ScheduleData;
  onUpdateSchedule: (newSchedule: ScheduleData) => void;
  onResetDefaultSchedule: () => void;
}

export function validateScheduleJson(input: unknown): {
  valid: boolean;
  errors: string[];
  data?: ScheduleData;
} {
  const errors: string[] = [];
  if (!input || typeof input !== 'object') {
    return { valid: false, errors: ['O JSON deve ser um objeto válido na raiz.'] };
  }

  const obj = input as Record<string, unknown>;

  if (typeof obj.version !== 'string' || !obj.version.trim()) {
    errors.push('Campo obrigatório ausente ou inválido: "version" (string).');
  }
  if (typeof obj.cycleName !== 'string' || !obj.cycleName.trim()) {
    errors.push('Campo obrigatório ausente ou inválido: "cycleName" (string).');
  }

  if (!obj.workHours || typeof obj.workHours !== 'object') {
    errors.push('Campo obrigatório ausente: "workHours" ({ start, end }).');
  }

  if (!obj.commute || typeof obj.commute !== 'object') {
    errors.push('Campo obrigatório ausente: "commute" (dados da bike e rotina de chuva).');
  } else {
    const commute = obj.commute as Record<string, unknown>;
    if (typeof commute.distanceOneWayKm !== 'number') {
      errors.push('Campo "commute.distanceOneWayKm" deve ser numérico.');
    }
    if (!commute.rainyDayRoutine || typeof commute.rainyDayRoutine !== 'object') {
      errors.push('Campo "commute.rainyDayRoutine" é obrigatório.');
    }
  }

  if (!obj.workoutBlocks || typeof obj.workoutBlocks !== 'object') {
    errors.push('Campo obrigatório ausente: "workoutBlocks".');
  } else {
    const blocks = obj.workoutBlocks as Record<string, unknown>;
    const blockKeys = Object.keys(blocks);
    if (blockKeys.length === 0) {
      errors.push('"workoutBlocks" deve conter pelo menos 1 bloco de treino.');
    }
    blockKeys.forEach((key) => {
      const b = blocks[key] as Record<string, unknown>;
      if (!b || typeof b !== 'object') {
        errors.push(`Bloco "${key}" inválido.`);
        return;
      }
      if (typeof b.name !== 'string') {
        errors.push(`Bloco "${key}" não possui "name" (string).`);
      }
      if (!Array.isArray(b.exercises)) {
        errors.push(`Bloco "${key}" deve possuir uma lista "exercises".`);
      }
    });
  }

  if (!obj.schedules || typeof obj.schedules !== 'object') {
    errors.push('Campo obrigatório ausente: "schedules" (aulas_ballet e ferias_ballet).');
  } else {
    const schedules = obj.schedules as Record<string, unknown>;
    (['aulas_ballet', 'ferias_ballet'] as const).forEach((periodKey) => {
      const periodObj = schedules[periodKey] as Record<string, unknown> | undefined;
      if (!periodObj || typeof periodObj !== 'object' || !periodObj.days) {
        errors.push(`Período obrigatório "${periodKey}" com objeto "days" está ausente em "schedules".`);
      }
    });
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: [],
    data: obj as unknown as ScheduleData,
  };
}

export const ScheduleManagerView: React.FC<ScheduleManagerViewProps> = ({
  schedule,
  onUpdateSchedule,
  onResetDefaultSchedule,
}) => {
  const blockIds = Object.keys(schedule.workoutBlocks);
  const [selectedBlockId, setSelectedBlockId] = useState<string>(
    blockIds[0] || ''
  );
  const [editableExercises, setEditableExercises] = useState<Exercise[]>([]);
  const [editorSavedMsg, setEditorSavedMsg] = useState(false);

  // Estado de Importação/Exportação JSON
  const [jsonInputText, setJsonInputText] = useState<string>('');
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [importSuccessMsg, setImportSuccessMsg] = useState<string | null>(null);
  const [copiedJson, setCopiedJson] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!schedule.workoutBlocks[selectedBlockId]) {
      const firstId = Object.keys(schedule.workoutBlocks)[0] || '';
      setSelectedBlockId(firstId);
    }
  }, [schedule, selectedBlockId]);

  useEffect(() => {
    const currentBlock: WorkoutBlock | undefined =
      schedule.workoutBlocks[selectedBlockId];
    if (currentBlock) {
      setEditableExercises(
        currentBlock.exercises.map((ex) => ({ ...ex }))
      );
    } else {
      setEditableExercises([]);
    }
  }, [schedule, selectedBlockId]);

  const handleExerciseFieldChange = <K extends keyof Exercise>(
    index: number,
    field: K,
    value: Exercise[K]
  ) => {
    setEditableExercises((prev) => {
      const updated = [...prev];
      updated[index] = {
        ...updated[index],
        [field]: value,
      };
      return updated;
    });
  };

  const handleAddExercise = () => {
    const newId = `exercicio_${Date.now()}`;
    setEditableExercises((prev) => [
      ...prev,
      {
        id: newId,
        name: 'Novo Exercício',
        sets: 3,
        reps: '5 reps',
        intensity: '80% 1RM',
        restSeconds: 150,
        notes: 'Controle excêntrico e máxima velocidade concêntrica.',
      },
    ]);
  };

  const handleRemoveExercise = (index: number) => {
    setEditableExercises((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSaveBlockExercises = () => {
    const currentBlock = schedule.workoutBlocks[selectedBlockId];
    if (!currentBlock) return;

    const updatedSchedule: ScheduleData = {
      ...schedule,
      workoutBlocks: {
        ...schedule.workoutBlocks,
        [selectedBlockId]: {
          ...currentBlock,
          exercises: editableExercises,
        },
      },
    };

    onUpdateSchedule(updatedSchedule);
    setEditorSavedMsg(true);
    setTimeout(() => setEditorSavedMsg(false), 2500);
  };

  const handleCopyCurrentJson = async () => {
    const formatted = JSON.stringify(schedule, null, 2);
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(formatted);
      } else {
        const ta = document.createElement('textarea');
        ta.value = formatted;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 3000);
    } catch {
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 3000);
    }
  };

  const handleDownloadJson = () => {
    const formatted = JSON.stringify(schedule, null, 2);
    const blob = new Blob([formatted], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cronograma-treino-${schedule.version || '1.0'}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      const content = String(event.target?.result || '');
      setJsonInputText(content);
      setValidationErrors([]);
      setImportSuccessMsg(null);
    };
    reader.readAsText(file);
  };

  const handleApplyNewSchedule = () => {
    setValidationErrors([]);
    setImportSuccessMsg(null);

    if (!jsonInputText.trim()) {
      setValidationErrors(['Cole um JSON ou selecione um arquivo .json antes de aplicar.']);
      return;
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonInputText);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Erro de sintaxe';
      setValidationErrors([`JSON malformado (erro de sintaxe): ${msg}`]);
      return;
    }

    const validation = validateScheduleJson(parsed);
    if (!validation.valid || !validation.data) {
      setValidationErrors(validation.errors);
      return;
    }

    onUpdateSchedule(validation.data);
    setImportSuccessMsg(
      `Novo cronograma "${validation.data.cycleName}" aplicado com sucesso!`
    );
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Cabeçalho */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 p-4">
        <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
          <FileJson className="w-4 h-4" />
          Gerenciador de Cronograma (JSON)
        </div>
        <h2 className="text-xl font-bold text-white mt-0.5">
          {schedule.cycleName}
        </h2>
        <p className="text-xs text-slate-400 mt-1">
          Versão ativa: <span className="text-slate-200 font-semibold">{schedule.version}</span> • Todo o aplicativo é renderizado dinamicamente a partir deste objeto JSON.
        </p>
      </div>

      {/* 1. EDITOR RÁPIDO DE EXERCÍCIOS */}
      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-4 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Edit3 className="w-4 h-4 text-violet-400" />
              Editor Rápido de Exercícios
            </h3>
            <p className="text-xs text-slate-400">
              Altere nome, séries, repetições, intensidade ou tempo de descanso diretamente na interface
            </p>
          </div>
        </div>

        {/* Seletor de Bloco */}
        <div>
          <label
            htmlFor="block-selector"
            className="block text-xs font-semibold text-slate-300 mb-1.5"
          >
            Selecione o Bloco de Treino para editar:
          </label>
          <select
            id="block-selector"
            value={selectedBlockId}
            onChange={(e) => setSelectedBlockId(e.target.value)}
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-3 text-sm font-semibold text-white min-h-[48px]"
          >
            {Object.values(schedule.workoutBlocks).map((block) => (
              <option key={block.id} value={block.id}>
                {block.name} ({block.exercises.length} exercícios)
              </option>
            ))}
          </select>
        </div>

        {/* Lista de Exercícios Editáveis */}
        <div className="space-y-3">
          {editableExercises.map((ex, idx) => (
            <div
              key={ex.id || idx}
              className="rounded-xl bg-slate-950/90 border border-slate-800 p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-violet-400">
                  Exercício #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemoveExercise(idx)}
                  className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 font-semibold px-2 py-1 rounded-lg hover:bg-rose-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Remover
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Nome do Exercício
                  </label>
                  <input
                    type="text"
                    aria-label={`Nome do exercício ${idx + 1}`}
                    value={ex.name}
                    onChange={(e) =>
                      handleExerciseFieldChange(idx, 'name', e.target.value)
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Séries (sets)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    aria-label={`Séries do exercício ${idx + 1}`}
                    value={ex.sets}
                    onChange={(e) =>
                      handleExerciseFieldChange(
                        idx,
                        'sets',
                        Math.max(1, Number(e.target.value) || 1)
                      )
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Repetições (reps)
                  </label>
                  <input
                    type="text"
                    aria-label={`Repetições do exercício ${idx + 1}`}
                    value={ex.reps}
                    onChange={(e) =>
                      handleExerciseFieldChange(idx, 'reps', e.target.value)
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Intensidade (% 1RM / RIR)
                  </label>
                  <input
                    type="text"
                    aria-label={`Intensidade do exercício ${idx + 1}`}
                    value={ex.intensity}
                    onChange={(e) =>
                      handleExerciseFieldChange(idx, 'intensity', e.target.value)
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Descanso (segundos)
                  </label>
                  <input
                    type="number"
                    min={15}
                    step={15}
                    aria-label={`Descanso em segundos do exercício ${idx + 1}`}
                    value={ex.restSeconds}
                    onChange={(e) =>
                      handleExerciseFieldChange(
                        idx,
                        'restSeconds',
                        Math.max(10, Number(e.target.value) || 60)
                      )
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    Notas Técnicas
                  </label>
                  <input
                    type="text"
                    aria-label={`Notas técnicas do exercício ${idx + 1}`}
                    value={ex.notes}
                    onChange={(e) =>
                      handleExerciseFieldChange(idx, 'notes', e.target.value)
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white min-h-[44px]"
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleAddExercise}
            className="inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs border border-slate-700 transition-all min-h-[48px]"
          >
            <Plus className="w-4 h-4 text-emerald-400" />
            Adicionar Exercício ao Bloco
          </button>

          <button
            type="button"
            onClick={handleSaveBlockExercises}
            className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-sm shadow-lg shadow-violet-600/20 transition-all min-h-[48px]"
          >
            {editorSavedMsg ? (
              <>
                <Check className="w-4 h-4" />
                Alterações Salvas no Cronograma!
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Salvar Exercícios do Bloco
              </>
            )}
          </button>
        </div>
      </section>

      {/* 2. EXPORTAR CRONOGRAMA ATUAL (JSON) */}
      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3">
        <div>
          <h3 className="text-base font-bold text-white">
            1. Exportar Cronograma Atual (JSON)
          </h3>
          <p className="text-xs text-slate-400">
            Copie o JSON atual para enviar à IA ou baixe um backup `.json` no celular.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleCopyCurrentJson}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white font-bold text-sm transition-all min-h-[48px]"
          >
            {copiedJson ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                JSON Copiado!
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-emerald-400" />
                Copiar JSON Atual
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadJson}
            className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-sm transition-all min-h-[48px]"
          >
            <Download className="w-4 h-4" />
            Baixar Arquivo .json
          </button>
        </div>
      </section>

      {/* 3. IMPORTAR NOVO CRONOGRAMA (JSON) */}
      <section className="rounded-2xl bg-slate-900 border border-slate-800 p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-bold text-white">
              2. Importar Novo Cronograma (JSON)
            </h3>
            <p className="text-xs text-slate-400">
              Cole um novo JSON gerado pela IA ou envie um arquivo `.json` para atualizar todo o aplicativo.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setJsonInputText(JSON.stringify(schedule, null, 2));
              setValidationErrors([]);
              setImportSuccessMsg(null);
            }}
            className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline"
          >
            Preencher com JSON atual para editar
          </button>
        </div>

        {/* Upload de arquivo .json */}
        <div className="flex items-center gap-3">
          <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-200 cursor-pointer transition-colors min-h-[44px]">
            <Upload className="w-4 h-4 text-violet-400" />
            Carregar arquivo .json
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileUpload}
              className="hidden"
            />
          </label>
        </div>

        {/* Caixa de texto JSON */}
        <textarea
          aria-label="Caixa de texto para importar JSON de cronograma"
          rows={8}
          value={jsonInputText}
          onChange={(e) => {
            setJsonInputText(e.target.value);
            if (validationErrors.length > 0) setValidationErrors([]);
            if (importSuccessMsg) setImportSuccessMsg(null);
          }}
          placeholder='Cole aqui o objeto JSON completo do novo cronograma (com "version", "cycleName", "workoutBlocks", "schedules"...)'
          className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3.5 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:border-emerald-500"
        />

        {/* Feedback de Erro de Validação */}
        {validationErrors.length > 0 && (
          <div
            role="alert"
            className="rounded-xl bg-rose-950/50 border border-rose-500/50 p-3.5 space-y-1.5"
          >
            <div className="flex items-center gap-2 text-xs font-bold text-rose-300">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              Erro na validação do JSON:
            </div>
            <ul className="list-disc list-inside text-xs text-rose-200 space-y-0.5">
              {validationErrors.map((err, i) => (
                <li key={i}>{err}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Feedback de Sucesso */}
        {importSuccessMsg && (
          <div
            role="status"
            className="rounded-xl bg-emerald-950/50 border border-emerald-500/50 p-3.5 flex items-center gap-2 text-xs font-bold text-emerald-200"
          >
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            {importSuccessMsg}
          </div>
        )}

        <button
          type="button"
          onClick={handleApplyNewSchedule}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 active:bg-emerald-600 text-slate-950 font-extrabold text-sm shadow-lg shadow-emerald-500/20 transition-all min-h-[48px]"
        >
          <CheckCircle2 className="w-5 h-5" />
          Aplicar Novo Cronograma
        </button>
      </section>

      {/* 4. RESTAURAR PADRÃO */}
      <section className="rounded-2xl bg-slate-900/80 border border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-bold text-white">
            3. Restaurar Cronograma Padrão
          </h3>
          <p className="text-xs text-slate-400">
            Volta ao Ciclo 1 original (Força Neural, Ballet e Velocidade Bike) da especificação.
          </p>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-300 text-xs font-bold transition-all min-h-[48px]"
          >
            <RotateCcw className="w-4 h-4" />
            Restaurar Padrão
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="px-3.5 py-2.5 rounded-xl bg-slate-800 text-slate-300 text-xs font-semibold min-h-[48px]"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDefaultSchedule();
                setConfirmReset(false);
                setImportSuccessMsg('Cronograma padrão restaurado com sucesso!');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold min-h-[48px]"
            >
              Confirmar Restauração
            </button>
          </div>
        )}
      </section>
    </div>
  );
};

export default ScheduleManagerView;
