import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  X,
  CircleAlert,
  AlertCircle,
  AlertTriangle,
  BellRing,
  CalendarClock,
  Signal,
  ListChecks,
  Repeat2,
  Trash2,
} from "lucide-react";
import type {
  CreateTaskDTO,
  Task,
  Category,
  Tag as TaskTag,
  RecorrenciaTipo,
  Subtask,
  TipoItem,
} from "../../../types/focus.types";
import {
  RecorrenciaTipo as RecorrenciaTipoValues,
  TaskPriority,
  TipoItem as TipoItemValues,
} from "../../../types/focus.types";
import CategorySelect from "../categoria/CategorySelect";
import TaskDateRangePicker from "./TaskDateRangePicker";
import TagSelectorInput from "./TagSelectorInput";

interface AddTaskFormProps {
  categories: Category[];
  onAdd: (task: CreateTaskDTO) => Promise<void | Task | null>;
  onAddTagToTask?: (taskId: string, nome: string) => Promise<TaskTag | null>;
  onAddSubtaskToTask?: (taskId: string, title: string) => Promise<Subtask | null>;
  availableTagOptions?: string[];
  defaultOpen?: boolean;
  hideLauncher?: boolean;
  onClose?: () => void;
  storageKey?: string;
}

interface AddTaskFormDraft {
  title: string;
  description: string;
  categoryId: string;
  startDate?: string;
  endDate?: string;
  tipoItem: TipoItem;
  recorrenciaTipo: RecorrenciaTipo;
  recorrenciaIntervalo: number;
  recorrenciaProximaExecucao: string;
  recorrenciaDataFim: string;
  selectedTags: string[];
  draftSubtaskTitle: string;
  draftSubtasks: string[];
  priority: TaskPriority;
}

const DEFAULT_ADD_TASK_STORAGE_KEY = "janus:add-task-form-draft:v1";

const PRIORITY_OPTIONS = [
  {
    value: TaskPriority.BAIXA,
    label: "Baixa",
    icon: Signal,
    selectedClasses:
      "border-emerald-300 bg-emerald-50 shadow-emerald-100 dark:border-emerald-500/70 dark:bg-emerald-900/35 dark:shadow-emerald-950/40",
    iconClasses: "text-emerald-600 dark:text-emerald-300",
    textClasses: "text-emerald-700 dark:text-emerald-200",
  },
  {
    value: TaskPriority.MEDIA,
    label: "Media",
    icon: CircleAlert,
    selectedClasses:
      "border-amber-300 bg-amber-50 shadow-amber-100 dark:border-amber-500/70 dark:bg-amber-900/35 dark:shadow-amber-950/40",
    iconClasses: "text-amber-600 dark:text-amber-300",
    textClasses: "text-amber-700 dark:text-amber-200",
  },
  {
    value: TaskPriority.ALTA,
    label: "Alta",
    icon: AlertTriangle,
    selectedClasses:
      "border-orange-300 bg-orange-50 shadow-orange-100 dark:border-orange-500/70 dark:bg-orange-900/35 dark:shadow-orange-950/40",
    iconClasses: "text-orange-600 dark:text-orange-300",
    textClasses: "text-orange-700 dark:text-orange-200",
  },
  {
    value: TaskPriority.URGENTE,
    label: "Urgente",
    icon: AlertCircle,
    selectedClasses:
      "border-red-300 bg-red-50 shadow-red-100 dark:border-red-500/70 dark:bg-red-900/35 dark:shadow-red-950/40",
    iconClasses: "text-red-600 dark:text-red-300",
    textClasses: "text-red-700 dark:text-red-200",
  },
];

const ITEM_TYPE_OPTIONS: Array<{
  value: TipoItem;
  label: string;
  icon: typeof ListChecks;
}> = [
  { value: TipoItemValues.TAREFA, label: "Tarefa", icon: ListChecks },
  { value: TipoItemValues.LEMBRETE, label: "Lembrete", icon: BellRing },
  { value: TipoItemValues.EVENTO, label: "Evento", icon: CalendarClock },
];

const RECORRENCIA_LABELS: Record<RecorrenciaTipo, string> = {
  [RecorrenciaTipoValues.NENHUMA]: "Sem recorrencia",
  [RecorrenciaTipoValues.DIARIA]: "Diaria",
  [RecorrenciaTipoValues.SEMANAL]: "Semanal",
  [RecorrenciaTipoValues.MENSAL]: "Mensal",
};

function buildRecurrencePreview(
  tipo: RecorrenciaTipo,
  intervalo: number,
  proximaExecucao?: string,
  dataFim?: string,
): string {
  if (tipo === RecorrenciaTipoValues.NENHUMA) {
    return "Sem recorrencia";
  }

  const unidade =
    tipo === RecorrenciaTipoValues.DIARIA
      ? intervalo === 1
        ? "dia"
        : "dias"
      : tipo === RecorrenciaTipoValues.SEMANAL
        ? intervalo === 1
          ? "semana"
          : "semanas"
        : intervalo === 1
          ? "mes"
          : "meses";

  const dataFimLabel = dataFim
    ? new Date(`${dataFim}T00:00:00`).toLocaleDateString("pt-BR")
    : "sem data fim";

  const proximaLabel = proximaExecucao
    ? new Date(proximaExecucao).toLocaleString("pt-BR")
    : "proxima execucao pendente";

  return `Repetir a cada ${intervalo} ${unidade}, proxima em ${proximaLabel}, ate ${dataFimLabel}`;
}

function toDateTimeLocalValue(date: Date): string {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function toIsoFromLocalDateTime(value: string): string | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }

  return parsed.toISOString();
}

export default function AddTaskForm({
  categories,
  onAdd,
  onAddTagToTask,
  onAddSubtaskToTask,
  availableTagOptions = [],
  defaultOpen = false,
  hideLauncher = false,
  onClose,
  storageKey = DEFAULT_ADD_TASK_STORAGE_KEY,
}: AddTaskFormProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [startDate, setStartDate] = useState<string | undefined>(undefined);
  const [endDate, setEndDate] = useState<string | undefined>(undefined);
  const [tipoItem, setTipoItem] = useState<TipoItem>(TipoItemValues.TAREFA);
  const [recorrenciaTipo, setRecorrenciaTipo] = useState<RecorrenciaTipo>(
    RecorrenciaTipoValues.NENHUMA,
  );
  const [recorrenciaIntervalo, setRecorrenciaIntervalo] = useState(1);
  const [recorrenciaProximaExecucao, setRecorrenciaProximaExecucao] = useState("");
  const [recorrenciaDataFim, setRecorrenciaDataFim] = useState("");
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [draftSubtaskTitle, setDraftSubtaskTitle] = useState("");
  const [draftSubtasks, setDraftSubtasks] = useState<string[]>([]);
  const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIA);
  const [loading, setLoading] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const isTaskType = tipoItem === TipoItemValues.TAREFA;
  const isReminderType = tipoItem === TipoItemValues.LEMBRETE;
  const isEventType = tipoItem === TipoItemValues.EVENTO;
  const hasRecurrence = recorrenciaTipo !== RecorrenciaTipoValues.NENHUMA;

  const recurrenceDefaultDateTime = useMemo(() => {
    if (startDate) {
      return `${startDate}T09:00`;
    }

    return toDateTimeLocalValue(new Date());
  }, [startDate]);

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setCategoryId("");
    setStartDate(undefined);
    setEndDate(undefined);
    setTipoItem(TipoItemValues.TAREFA);
    setRecorrenciaTipo(RecorrenciaTipoValues.NENHUMA);
    setRecorrenciaIntervalo(1);
    setRecorrenciaProximaExecucao("");
    setRecorrenciaDataFim("");
    setSelectedTags([]);
    setDraftSubtaskTitle("");
    setDraftSubtasks([]);
    setPriority(TaskPriority.MEDIA);
    setFormError(null);
    localStorage.removeItem(storageKey);
  };

  const handleAddDraftSubtask = () => {
    const normalizedTitle = draftSubtaskTitle.trim();
    if (!normalizedTitle) {
      return;
    }

    setDraftSubtasks((current) => {
      if (current.includes(normalizedTitle)) {
        return current;
      }

      return [...current, normalizedTitle];
    });

    setDraftSubtaskTitle("");
  };

  const handleRemoveDraftSubtask = (indexToRemove: number) => {
    setDraftSubtasks((current) => current.filter((_, index) => index !== indexToRemove));
  };

  useEffect(() => {
    if (defaultOpen) {
      setIsOpen(true);
    }
  }, [defaultOpen]);

  useEffect(() => {
    const rawDraft = localStorage.getItem(storageKey);
    if (!rawDraft) {
      return;
    }

    try {
      const parsedDraft = JSON.parse(rawDraft) as Partial<AddTaskFormDraft>;
      setTitle(parsedDraft.title ?? "");
      setDescription(parsedDraft.description ?? "");
      setCategoryId(parsedDraft.categoryId ?? "");
      setStartDate(parsedDraft.startDate);
      setEndDate(parsedDraft.endDate);
      setTipoItem(parsedDraft.tipoItem ?? TipoItemValues.TAREFA);
      setRecorrenciaTipo(parsedDraft.recorrenciaTipo ?? RecorrenciaTipoValues.NENHUMA);
      setRecorrenciaIntervalo(Math.max(1, Number(parsedDraft.recorrenciaIntervalo ?? 1)));
      setRecorrenciaProximaExecucao(parsedDraft.recorrenciaProximaExecucao ?? "");
      setRecorrenciaDataFim(parsedDraft.recorrenciaDataFim ?? "");
      setSelectedTags(Array.isArray(parsedDraft.selectedTags) ? parsedDraft.selectedTags : []);
      setDraftSubtaskTitle(parsedDraft.draftSubtaskTitle ?? "");
      setDraftSubtasks(Array.isArray(parsedDraft.draftSubtasks) ? parsedDraft.draftSubtasks : []);
      setPriority(parsedDraft.priority ?? TaskPriority.MEDIA);
    } catch {
      localStorage.removeItem(storageKey);
    }
  }, [storageKey]);

  useEffect(() => {
    const payload: AddTaskFormDraft = {
      title,
      description,
      categoryId,
      startDate,
      endDate,
      tipoItem,
      recorrenciaTipo,
      recorrenciaIntervalo,
      recorrenciaProximaExecucao,
      recorrenciaDataFim,
      selectedTags,
      draftSubtaskTitle,
      draftSubtasks,
      priority,
    };

    localStorage.setItem(storageKey, JSON.stringify(payload));
  }, [
    categoryId,
    description,
    draftSubtaskTitle,
    draftSubtasks,
    endDate,
    priority,
    recorrenciaDataFim,
    recorrenciaIntervalo,
    recorrenciaProximaExecucao,
    recorrenciaTipo,
    selectedTags,
    startDate,
    storageKey,
    tipoItem,
    title,
  ]);

  useEffect(() => {
    if (!hasRecurrence) {
      setRecorrenciaProximaExecucao("");
      return;
    }

    setRecorrenciaProximaExecucao((current) => current || recurrenceDefaultDateTime);
  }, [hasRecurrence, recurrenceDefaultDateTime]);

  useEffect(() => {
    setFormError(null);

    if (!isTaskType) {
      setDraftSubtaskTitle("");
      setDraftSubtasks([]);
    }

    if (isReminderType) {
      setEndDate(undefined);
    }
  }, [isReminderType, isTaskType]);

  const closeForm = () => {
    setIsOpen(false);
    onClose?.();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();

    setFormError(null);

    const normalizedTitle = title.trim();
    if (!normalizedTitle) {
      setFormError("Informe um titulo para continuar.");
      return;
    }

    if (isTaskType && !categoryId) {
      setFormError("Tarefa precisa de categoria.");
      return;
    }

    if (isReminderType && !startDate) {
      setFormError("Lembrete precisa da data inicial.");
      return;
    }

    if (isEventType && (!startDate || !endDate)) {
      setFormError("Evento precisa de data de inicio e fim.");
      return;
    }

    if (hasRecurrence && Math.max(1, Number(recorrenciaIntervalo || 1)) < 1) {
      setFormError("Intervalo de recorrencia invalido.");
      return;
    }

    const normalizedNextExecution = hasRecurrence
      ? toIsoFromLocalDateTime(recorrenciaProximaExecucao)
      : undefined;

    if (hasRecurrence && !normalizedNextExecution) {
      setFormError("Informe a proxima execucao da recorrencia.");
      return;
    }

    setLoading(true);
    try {
      const payload: CreateTaskDTO = {
        titulo: normalizedTitle,
        desc: description.trim() || undefined,
        tipoItem,
        dt_ini: startDate || undefined,
        recorrenciaTipo,
        recorrenciaIntervalo: hasRecurrence ? Math.max(1, recorrenciaIntervalo) : undefined,
        proximaExecucao: hasRecurrence ? normalizedNextExecution : undefined,
        recorrenciaDataFim: hasRecurrence ? recorrenciaDataFim || undefined : undefined,
      };

      if (!isReminderType && categoryId) {
        payload.categoriaId = categoryId;
      }

      if (!isReminderType) {
        payload.prioridade = priority;
      }

      if (isEventType) {
        payload.dt_fim = endDate || undefined;
      } else if (!isReminderType) {
        payload.dt_fim = endDate || undefined;
      }

      const createdTask = await onAdd(payload);

      if (isTaskType && createdTask?.id && onAddSubtaskToTask && draftSubtasks.length > 0) {
        for (const subtaskTitle of draftSubtasks) {
          await onAddSubtaskToTask(createdTask.id, subtaskTitle);
        }
      }

      if (createdTask?.id && onAddTagToTask && selectedTags.length > 0) {
        const tags = Array.from(new Set(selectedTags.map((tag) => tag.trim()).filter(Boolean)));

        for (const tag of tags) {
          await onAddTagToTask(createdTask.id, tag);
        }
      }

      resetForm();
      closeForm();
    } catch (error) {
      console.error("Failed to add task:", error);
    } finally {
      setLoading(false);
    }
  };

  const isSubmitDisabled =
    loading ||
    !title.trim() ||
    (isTaskType && !categoryId) ||
    (isReminderType && !startDate) ||
    (isEventType && (!startDate || !endDate)) ||
    (hasRecurrence && (!recorrenciaProximaExecucao || recorrenciaIntervalo < 1));

  const submitLabel = isReminderType
    ? "Criar lembrete"
    : isEventType
      ? "Criar evento"
      : "Criar tarefa";

  if (!isOpen) {
    if (hideLauncher) {
      return null;
    }

    return (
      <motion.button
        onClick={() => setIsOpen(true)}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.99 }}
        className="w-full rounded-xl bg-linear-to-r from-blue-500 to-indigo-600 p-5 text-white shadow-md transition-all hover:from-blue-600 hover:to-indigo-700 hover:shadow-xl dark:from-sky-500 dark:to-blue-600 dark:hover:from-sky-400 dark:hover:to-blue-500"
      >
        <span className="flex items-center justify-center gap-3">
          <Plus className="h-6 w-6" />
          <span className="text-lg font-semibold">Nova Tarefa</span>
        </span>
      </motion.button>
    );
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
        onClick={closeForm}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
          onClick={(event) => event.stopPropagation()}
        >
          <div className="sticky top-0 z-10 rounded-t-2xl border-b border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-blue-500 to-indigo-600 dark:from-sky-500 dark:to-blue-600">
                  <Plus className="h-6 w-6 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-slate-100">Nova Tarefa</h3>
              </div>
              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                aria-label="Fechar formulario"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 p-6">
            <div>
              <label className="mb-3 block text-sm font-semibold text-gray-700 dark:text-slate-200">
                Tipo de item
              </label>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {ITEM_TYPE_OPTIONS.map((option) => {
                  const Icon = option.icon;
                  const isSelected = tipoItem === option.value;

                  return (
                    <motion.button
                      key={option.value}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setTipoItem(option.value)}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors ${
                        isSelected
                          ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-sky-500 dark:bg-sky-900/30 dark:text-sky-200"
                          : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {option.label}
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="task-title"
                className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-200"
              >
                Titulo
              </label>
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="O que voce precisa fazer?"
                required
                className="w-full rounded-xl border-2 border-gray-200 px-4 py-3 text-base transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="task-description"
                className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-200"
              >
                Descricao (opcional)
              </label>
              <textarea
                id="task-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Adicione mais detalhes sobre a tarefa..."
                rows={3}
                className="w-full resize-none rounded-xl border-2 border-gray-200 px-4 py-3 text-base transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
              />
            </div>

            <div>
              <label
                htmlFor="task-tags"
                className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-200"
              >
                Tags (opcional)
              </label>
              <div id="task-tags">
                <TagSelectorInput
                  value={selectedTags}
                  onChange={setSelectedTags}
                  availableTags={availableTagOptions}
                  placeholder="Escolha uma tag existente ou crie uma nova"
                />
              </div>
              <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                Voce pode reutilizar tags existentes ou criar novas no mesmo campo.
              </p>
            </div>

            {tipoItem === TipoItemValues.TAREFA && (
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-200">
                  Subtarefas (opcional)
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={draftSubtaskTitle}
                    onChange={(event) => setDraftSubtaskTitle(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        handleAddDraftSubtask();
                      }
                    }}
                    placeholder="Ex: revisar anexos"
                    className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                  />
                  <button
                    type="button"
                    onClick={handleAddDraftSubtask}
                    className="inline-flex items-center gap-1 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <Plus className="h-4 w-4" />
                    Adicionar
                  </button>
                </div>

                {draftSubtasks.length > 0 && (
                  <div className="mt-2.5 max-h-44 space-y-2 overflow-y-auto pr-1 janus-scrollbar">
                    {draftSubtasks.map((subtask, index) => (
                      <div
                        key={`${subtask}-${index}`}
                        className="flex items-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
                      >
                        <ListChecks className="h-4 w-4 text-emerald-500 dark:text-emerald-300" />
                        <span className="min-w-0 flex-1 truncate text-gray-700 dark:text-slate-200">
                          {subtask}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveDraftSubtask(index)}
                          className="rounded-md p-1 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 dark:text-slate-400 dark:hover:bg-red-900/30 dark:hover:text-red-300"
                          aria-label={`Remover subtarefa ${subtask}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div
              className={`grid grid-cols-1 gap-4 ${isReminderType ? "" : "md:grid-cols-[1.7fr_1fr]"}`}
            >
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-200">
                  {isReminderType
                    ? "Data do lembrete"
                    : isEventType
                      ? "Periodo do evento"
                      : "Periodo da tarefa"}
                </label>

                {isReminderType ? (
                  <input
                    type="date"
                    value={startDate ?? ""}
                    onChange={(event) => setStartDate(event.target.value || undefined)}
                    required
                    className="w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-sm text-gray-700 transition-all focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                ) : (
                  <TaskDateRangePicker
                    startDate={startDate}
                    endDate={endDate}
                    onChange={({ startDate: nextStartDate, endDate: nextEndDate }) => {
                      setStartDate(nextStartDate);
                      setEndDate(nextEndDate);
                    }}
                  />
                )}

                {isEventType && (
                  <p className="mt-1 text-xs text-gray-500 dark:text-slate-400">
                    Evento precisa de inicio e fim.
                  </p>
                )}
              </div>

              {!isReminderType && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-200">
                    {isTaskType ? "Categoria" : "Categoria (opcional)"}
                  </label>
                  <CategorySelect
                    categories={categories}
                    value={categoryId}
                    onChange={setCategoryId}
                    placeholder={isTaskType ? "Categorias..." : "Sem categoria"}
                    required={isTaskType}
                  />

                  {!isTaskType && categoryId && (
                    <button
                      type="button"
                      onClick={() => setCategoryId("")}
                      className="mt-2 text-xs font-semibold text-gray-500 transition-colors hover:text-gray-700 dark:text-slate-400 dark:hover:text-slate-200"
                    >
                      Remover categoria
                    </button>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-slate-700 dark:bg-slate-800/60">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2">
                  <Repeat2 className="h-4 w-4 text-indigo-600 dark:text-indigo-300" />
                  <label className="text-sm font-semibold text-gray-700 dark:text-slate-200">
                    Recorrencia
                  </label>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={hasRecurrence}
                  onClick={() =>
                    setRecorrenciaTipo((current) =>
                      current === RecorrenciaTipoValues.NENHUMA
                        ? RecorrenciaTipoValues.DIARIA
                        : RecorrenciaTipoValues.NENHUMA,
                    )
                  }
                  className={`inline-flex items-center gap-2 rounded-full border px-2 py-1 text-xs font-semibold transition-colors ${
                    hasRecurrence
                      ? "border-blue-500 bg-blue-50 text-blue-700 dark:border-sky-500 dark:bg-sky-900/30 dark:text-sky-200"
                      : "border-gray-300 bg-white text-gray-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300"
                  }`}
                >
                  <span
                    className={`h-5 w-9 rounded-full p-0.5 transition-colors ${
                      hasRecurrence
                        ? "bg-blue-500 dark:bg-sky-500"
                        : "bg-gray-300 dark:bg-slate-600"
                    }`}
                  >
                    <span
                      className={`block h-4 w-4 rounded-full bg-white transition-transform ${
                        hasRecurrence ? "translate-x-4" : "translate-x-0"
                      }`}
                    />
                  </span>
                  Ativa
                </button>
              </div>

              {hasRecurrence && (
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Tipo
                    </label>
                    <select
                      value={recorrenciaTipo}
                      onChange={(event) =>
                        setRecorrenciaTipo(event.target.value as RecorrenciaTipo)
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {Object.values(RecorrenciaTipoValues)
                        .filter((option) => option !== RecorrenciaTipoValues.NENHUMA)
                        .map((option) => (
                          <option key={option} value={option}>
                            {RECORRENCIA_LABELS[option]}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Intervalo
                    </label>
                    <input
                      type="number"
                      min={1}
                      value={recorrenciaIntervalo}
                      onChange={(event) =>
                        setRecorrenciaIntervalo(Math.max(1, Number(event.target.value) || 1))
                      }
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Proxima execucao
                    </label>
                    <input
                      type="datetime-local"
                      value={recorrenciaProximaExecucao}
                      onChange={(event) => setRecorrenciaProximaExecucao(event.target.value)}
                      required={hasRecurrence}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Data limite (opcional)
                    </label>
                    <input
                      type="date"
                      value={recorrenciaDataFim}
                      onChange={(event) => setRecorrenciaDataFim(event.target.value)}
                      className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              )}

              {hasRecurrence && (
                <p className="mt-3 text-xs font-medium text-indigo-600 dark:text-indigo-300">
                  {buildRecurrencePreview(
                    recorrenciaTipo,
                    recorrenciaIntervalo,
                    recorrenciaProximaExecucao,
                    recorrenciaDataFim || undefined,
                  )}
                </p>
              )}
            </div>

            {!isReminderType && (
              <div>
                <label className="mb-3 block text-sm font-semibold text-gray-700 dark:text-slate-200">
                  Prioridade
                </label>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {PRIORITY_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const isSelected = priority === option.value;

                    return (
                      <motion.button
                        key={option.value}
                        type="button"
                        onClick={() => setPriority(option.value)}
                        whileHover={{ scale: 1.03, y: -1 }}
                        whileTap={{ scale: 0.98 }}
                        className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 transition-all ${
                          isSelected
                            ? `${option.selectedClasses} shadow-lg ring-1 ring-inset ring-white/30`
                            : "border-gray-200 bg-gray-50 hover:border-gray-300 hover:shadow-md dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-slate-500"
                        }`}
                        aria-pressed={isSelected}
                      >
                        <Icon
                          className={`h-6 w-6 ${isSelected ? option.iconClasses : "text-gray-400 dark:text-slate-500"}`}
                        />
                        <span
                          className={`text-sm font-semibold ${
                            isSelected ? option.textClasses : "text-gray-600 dark:text-slate-300"
                          }`}
                        >
                          {option.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>
            )}

            {formError && (
              <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
                {formError}
              </p>
            )}

            <div className="flex flex-col gap-3 pt-4 sm:flex-row">
              <button
                type="submit"
                disabled={isSubmitDisabled}
                className="flex-1 rounded-xl bg-linear-to-r from-blue-500 to-indigo-600 px-6 py-4 text-base font-semibold text-white shadow-md transition-all hover:from-blue-600 hover:to-indigo-700 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50 dark:from-sky-500 dark:to-blue-600 dark:hover:from-sky-400 dark:hover:to-blue-500"
              >
                {loading ? "Criando..." : submitLabel}
              </button>
              <button
                type="button"
                onClick={closeForm}
                disabled={loading}
                className="rounded-xl bg-gray-100 px-6 py-4 font-semibold text-gray-700 transition-colors hover:bg-gray-200 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
              >
                Cancelar
              </button>
            </div>
          </form>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
