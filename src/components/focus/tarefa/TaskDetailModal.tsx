import { useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BellRing,
  CalendarClock,
  X,
  Calendar as CalendarIcon,
  Tag,
  AlertCircle,
  AlertTriangle,
  CircleAlert,
  Signal,
  CheckCircle2,
  Circle,
  ListChecks,
  Plus,
  PenSquare,
  Repeat2,
  Save,
  Trash2,
} from "lucide-react";
import type {
  Category,
  MatrizEisenhower,
  RecorrenciaTipo,
  Subtask,
  Tag as TaskTag,
  Task,
  TipoItem,
  UpdateTaskDTO,
} from "../../../types/focus.types";
import {
  MatrizEisenhower as MatrizEisenhowerValues,
  RecorrenciaTipo as RecorrenciaTipoValues,
  TaskPriority,
  TaskStatus,
  TipoItem as TipoItemValues,
} from "../../../types/focus.types";
import CategoryIcon from "../categoria/CategoryIcon";
import CategorySelect from "../categoria/CategorySelect";
import TaskDateRangePicker from "./TaskDateRangePicker";
import { isSameDay, parseApiDate } from "../../../utils/dateUtils";
import { getApiErrorMessage } from "../../../service/api";

interface TaskDetailModalProps {
  task: Task | null;
  categories?: Category[];
  category?: Category;
  onClose: () => void;
  onUpdateTask?: (taskId: string, data: UpdateTaskDTO) => Promise<Task | null>;
  onCreateSubtask?: (taskId: string, title: string) => Promise<Subtask | null>;
  onToggleSubtask?: (taskId: string, subtaskId: string) => Promise<boolean>;
  onDeleteSubtask?: (taskId: string, subtaskId: string) => Promise<boolean>;
  onCreateTag?: (taskId: string, nome: string) => Promise<TaskTag | null>;
  onDetachTag?: (taskId: string, tagId: string) => Promise<boolean>;
  onLoadTags?: (taskId: string) => Promise<TaskTag[]>;
}

const PRIORITY_CONFIG = {
  [TaskPriority.BAIXA]: {
    label: "Baixa",
    icon: Signal,
    iconClass: "text-emerald-600 dark:text-emerald-300",
    textClass: "text-emerald-700 dark:text-emerald-200",
    chipClass: "bg-emerald-50 dark:bg-emerald-900/35",
  },
  [TaskPriority.MEDIA]: {
    label: "Média",
    icon: CircleAlert,
    iconClass: "text-amber-600 dark:text-amber-300",
    textClass: "text-amber-700 dark:text-amber-200",
    chipClass: "bg-amber-50 dark:bg-amber-900/35",
  },
  [TaskPriority.ALTA]: {
    label: "Alta",
    icon: AlertTriangle,
    iconClass: "text-orange-600 dark:text-orange-300",
    textClass: "text-orange-700 dark:text-orange-200",
    chipClass: "bg-orange-50 dark:bg-orange-900/35",
  },
  [TaskPriority.URGENTE]: {
    label: "Urgente",
    icon: AlertCircle,
    iconClass: "text-red-600 dark:text-red-300",
    textClass: "text-red-700 dark:text-red-200",
    chipClass: "bg-red-50 dark:bg-red-900/35",
  },
};

const ITEM_TYPE_CONFIG: Record<
  TipoItem,
  { label: string; icon: typeof ListChecks; className: string }
> = {
  [TipoItemValues.TAREFA]: {
    label: "Tarefa",
    icon: ListChecks,
    className: "bg-blue-50 text-blue-700 dark:bg-sky-900/35 dark:text-sky-200",
  },
  [TipoItemValues.LEMBRETE]: {
    label: "Lembrete",
    icon: BellRing,
    className: "bg-amber-50 text-amber-700 dark:bg-amber-900/35 dark:text-amber-200",
  },
  [TipoItemValues.EVENTO]: {
    label: "Evento",
    icon: CalendarClock,
    className: "bg-violet-50 text-violet-700 dark:bg-violet-900/35 dark:text-violet-200",
  },
};

const MATRIX_OPTIONS: Array<{ value: MatrizEisenhower | null; label: string }> = [
  { value: null, label: "Sem matriz" },
  {
    value: MatrizEisenhowerValues.IMPORTANTE_E_URGENTE,
    label: "Importante e urgente",
  },
  {
    value: MatrizEisenhowerValues.IMPORTANTE_E_NAO_URGENTE,
    label: "Importante e nao urgente",
  },
  {
    value: MatrizEisenhowerValues.NAO_IMPORTANTE_E_URGENTE,
    label: "Nao importante e urgente",
  },
  {
    value: MatrizEisenhowerValues.NAO_IMPORTANTE_E_NAO_URGENTE,
    label: "Nao importante e nao urgente",
  },
];

interface TaskEditDraft {
  titulo: string;
  desc: string;
  categoriaId: string;
  tipoItem: TipoItem;
  status: TaskStatus;
  prioridade: TaskPriority;
  matriz: MatrizEisenhower | null;
  dtIni: string;
  dtFim: string;
  recorrenciaTipo: RecorrenciaTipo;
  recorrenciaIntervalo: number;
  proximaExecucao: string;
  recorrenciaDataFim: string;
}

function toDateInputValue(value: string | null | undefined): string {
  if (!value) {
    return "";
  }

  return value.slice(0, 10);
}

function toDateTimeLocalInputValue(value: string | null | undefined): string {
  if (!value) {
    return "";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  const localDate = new Date(parsed.getTime() - parsed.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 16);
}

function toIsoFromLocalDateTime(value: string): string | null {
  if (!value) {
    return null;
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toISOString();
}

function buildTaskEditDraft(task: Task): TaskEditDraft {
  return {
    titulo: task.titulo,
    desc: task.desc ?? "",
    categoriaId: task.categoriaId,
    tipoItem: task.tipoItem,
    status: task.status,
    prioridade: task.prioridade,
    matriz: task.matriz ?? null,
    dtIni: toDateInputValue(task.dt_ini),
    dtFim: toDateInputValue(task.dt_fim),
    recorrenciaTipo: task.recorrenciaTipo ?? RecorrenciaTipoValues.NENHUMA,
    recorrenciaIntervalo: Math.max(1, Number(task.recorrenciaIntervalo ?? 1)),
    proximaExecucao: toDateTimeLocalInputValue(task.proximaExecucao ?? null),
    recorrenciaDataFim: toDateInputValue(task.recorrenciaDataFim ?? null),
  };
}

function buildRecurrenceLabel(
  tipo: RecorrenciaTipo | undefined,
  intervalo: number | null | undefined,
  dataFim: string | null | undefined,
): string {
  if (!tipo || tipo === RecorrenciaTipoValues.NENHUMA) {
    return "Sem recorrencia";
  }

  const normalizedInterval = Math.max(1, Number(intervalo ?? 1));
  const unidade =
    tipo === RecorrenciaTipoValues.DIARIA
      ? normalizedInterval === 1
        ? "dia"
        : "dias"
      : tipo === RecorrenciaTipoValues.SEMANAL
        ? normalizedInterval === 1
          ? "semana"
          : "semanas"
        : normalizedInterval === 1
          ? "mes"
          : "meses";

  const fimLabel = dataFim
    ? new Date(`${dataFim}T00:00:00`).toLocaleDateString("pt-BR")
    : "sem data fim";

  return `Repetir a cada ${normalizedInterval} ${unidade} ate ${fimLabel}`;
}

export default function TaskDetailModal({
  task,
  categories = [],
  category,
  onClose,
  onUpdateTask,
  onCreateSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onCreateTag,
  onDetachTag,
  onLoadTags,
}: TaskDetailModalProps) {
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [tagName, setTagName] = useState("");
  const [creatingSubtask, setCreatingSubtask] = useState(false);
  const [creatingTag, setCreatingTag] = useState(false);
  const [busySubtasks, setBusySubtasks] = useState<Record<string, boolean>>({});
  const [busyTags, setBusyTags] = useState<Record<string, boolean>>({});
  const [animatedSubtaskId, setAnimatedSubtaskId] = useState<string | null>(null);
  const lastRequestedTagsTaskIdRef = useRef<string | null>(null);
  const [isEditingTask, setIsEditingTask] = useState(false);
  const [isSavingTask, setIsSavingTask] = useState(false);
  const [saveTaskError, setSaveTaskError] = useState<string | null>(null);
  const [taskDraft, setTaskDraft] = useState<TaskEditDraft | null>(null);

  useEffect(() => {
    setSubtaskTitle("");
    setTagName("");
    setBusySubtasks({});
    setBusyTags({});
    setAnimatedSubtaskId(null);
    setIsEditingTask(false);
    setIsSavingTask(false);
    setSaveTaskError(null);

    if (!task) {
      setTaskDraft(null);
      return;
    }

    setTaskDraft(buildTaskEditDraft(task));

    if (
      (!task.tags || task.tags.length === 0) &&
      onLoadTags &&
      lastRequestedTagsTaskIdRef.current !== task.id
    ) {
      lastRequestedTagsTaskIdRef.current = task.id;
      void onLoadTags(task.id);
    }

    if (task.tags && task.tags.length > 0) {
      lastRequestedTagsTaskIdRef.current = task.id;
    }
  }, [onLoadTags, task]);

  const subtasks = task?.subtasks ?? [];
  const completedSubtasks = subtasks.filter((subtask) => subtask.completed).length;

  const progress = useMemo(() => {
    if (!task) {
      return 0;
    }

    if (typeof task.progress === "number") {
      return Math.min(1, Math.max(0, task.progress));
    }

    if (subtasks.length > 0) {
      return completedSubtasks / subtasks.length;
    }

    return task.status === TaskStatus.CONCLUIDO ? 1 : 0;
  }, [completedSubtasks, subtasks.length, task]);

  if (!task) return null;

  const priorityConfig = task.prioridade
    ? PRIORITY_CONFIG[task.prioridade]
    : PRIORITY_CONFIG[TaskPriority.BAIXA];
  const PriorityIcon = priorityConfig.icon;

  const progressPercent = Math.round(progress * 100);
  const shouldShowProgress = subtasks.length > 0;

  const formatDate = (date: string | undefined) => {
    if (!date) return "Sem data";
    const parsedDate = parseApiDate(date);
    return parsedDate.toLocaleDateString("pt-BR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const startDate = task.dt_ini ?? task.dt_fim;
  const endDate = task.dt_fim ?? task.dt_ini;
  const hasDateRange = Boolean(startDate || endDate);

  const isSameRangeDay = (() => {
    if (!startDate || !endDate) return false;

    return isSameDay(startDate, endDate);
  })();

  const startEditingTask = () => {
    setTaskDraft(buildTaskEditDraft(task));
    setSaveTaskError(null);
    setIsEditingTask(true);
  };

  const cancelEditingTask = () => {
    setTaskDraft(buildTaskEditDraft(task));
    setSaveTaskError(null);
    setIsEditingTask(false);
  };

  const saveTaskChanges = async () => {
    if (!onUpdateTask || !taskDraft) {
      return;
    }

    const isReminderType = taskDraft.tipoItem === TipoItemValues.LEMBRETE;
    const isEventType = taskDraft.tipoItem === TipoItemValues.EVENTO;
    const hasRecurrence = taskDraft.recorrenciaTipo !== RecorrenciaTipoValues.NENHUMA;

    const normalizedTitle = taskDraft.titulo.trim();
    if (!normalizedTitle) {
      setSaveTaskError("Informe um titulo para salvar a tarefa.");
      return;
    }

    if (!isReminderType && taskDraft.tipoItem === TipoItemValues.TAREFA && !taskDraft.categoriaId) {
      setSaveTaskError("Selecione uma categoria para salvar a tarefa.");
      return;
    }

    if (isReminderType && !taskDraft.dtIni) {
      setSaveTaskError("Lembrete precisa da data inicial.");
      return;
    }

    if (isEventType && (!taskDraft.dtIni || !taskDraft.dtFim)) {
      setSaveTaskError("Evento precisa de data de inicio e fim.");
      return;
    }

    const normalizedNextExecution = hasRecurrence
      ? toIsoFromLocalDateTime(taskDraft.proximaExecucao)
      : null;

    if (hasRecurrence && !normalizedNextExecution) {
      setSaveTaskError("Informe a proxima execucao da recorrencia.");
      return;
    }

    setIsSavingTask(true);
    setSaveTaskError(null);

    const normalizedStartDate = taskDraft.dtIni || undefined;
    const normalizedEndDate = isReminderType ? undefined : taskDraft.dtFim || undefined;

    const payload: UpdateTaskDTO = {
      titulo: normalizedTitle,
      desc: taskDraft.desc.trim() || undefined,
      categoriaId: isReminderType ? null : taskDraft.categoriaId || undefined,
      tipoItem: taskDraft.tipoItem,
      status: taskDraft.status,
      prioridade: isReminderType ? undefined : taskDraft.prioridade,
      matriz: taskDraft.matriz,
      dt_ini: normalizedStartDate,
      dt_fim: normalizedEndDate,
      recorrenciaTipo: taskDraft.recorrenciaTipo,
      recorrenciaIntervalo:
        taskDraft.recorrenciaTipo === RecorrenciaTipoValues.NENHUMA
          ? null
          : Math.max(1, taskDraft.recorrenciaIntervalo),
      proximaExecucao:
        taskDraft.recorrenciaTipo === RecorrenciaTipoValues.NENHUMA
          ? null
          : normalizedNextExecution,
      recorrenciaDataFim:
        taskDraft.recorrenciaTipo === RecorrenciaTipoValues.NENHUMA
          ? null
          : taskDraft.recorrenciaDataFim || null,
    };

    try {
      const updatedTask = await onUpdateTask(task.id, payload);
      if (!updatedTask) {
        setSaveTaskError("Nao foi possivel salvar as alteracoes da tarefa.");
        return;
      }

      setIsEditingTask(false);
    } catch (requestError) {
      setSaveTaskError(
        getApiErrorMessage(requestError, "Nao foi possivel salvar as alteracoes da tarefa."),
      );
    } finally {
      setIsSavingTask(false);
    }
  };

  const handleCreateSubtask = async () => {
    if (!onCreateSubtask || !subtaskTitle.trim()) {
      return;
    }

    setCreatingSubtask(true);
    try {
      const created = await onCreateSubtask(task.id, subtaskTitle.trim());
      if (created) {
        setSubtaskTitle("");
      }
    } finally {
      setCreatingSubtask(false);
    }
  };

  const handleToggleSubtask = async (subtaskId: string) => {
    if (!onToggleSubtask) {
      return;
    }

    const targetSubtask = subtasks.find((subtask) => subtask.id === subtaskId);
    const willComplete = Boolean(targetSubtask && !targetSubtask.completed);

    setBusySubtasks((current) => ({ ...current, [subtaskId]: true }));

    try {
      const updated = await onToggleSubtask(task.id, subtaskId);

      if (updated && willComplete) {
        setAnimatedSubtaskId(subtaskId);
        window.setTimeout(() => {
          setAnimatedSubtaskId((current) => (current === subtaskId ? null : current));
        }, 550);
      }
    } finally {
      setBusySubtasks((current) => ({ ...current, [subtaskId]: false }));
    }
  };

  const handleDeleteSubtask = async (subtaskId: string) => {
    if (!onDeleteSubtask) {
      return;
    }

    setBusySubtasks((current) => ({ ...current, [subtaskId]: true }));

    try {
      await onDeleteSubtask(task.id, subtaskId);
    } finally {
      setBusySubtasks((current) => ({ ...current, [subtaskId]: false }));
    }
  };

  const handleCreateTag = async () => {
    if (!onCreateTag || !tagName.trim()) {
      return;
    }

    setCreatingTag(true);
    try {
      const created = await onCreateTag(task.id, tagName.trim());
      if (created) {
        setTagName("");
      }
    } finally {
      setCreatingTag(false);
    }
  };

  const handleDetachTag = async (tagId: string) => {
    if (!onDetachTag) {
      return;
    }

    setBusyTags((current) => ({ ...current, [tagId]: true }));

    try {
      await onDetachTag(task.id, tagId);
    } finally {
      setBusyTags((current) => ({ ...current, [tagId]: false }));
    }
  };

  const itemType = ITEM_TYPE_CONFIG[task.tipoItem] ?? ITEM_TYPE_CONFIG[TipoItemValues.TAREFA];
  const ItemTypeIcon = itemType.icon;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-2xl dark:bg-slate-900"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="sticky top-0 z-10 rounded-t-2xl border-b border-gray-200 bg-white p-6 dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <h2 className="mb-2 text-2xl font-bold text-gray-900 dark:text-slate-100">
                  {task.titulo}
                </h2>
                {task.status === TaskStatus.CONCLUIDO && (
                  <span className="inline-flex items-center rounded-full bg-green-100 px-3 py-1 text-sm font-medium text-green-700 dark:bg-emerald-900/40 dark:text-emerald-200">
                    ✓ Concluída
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2">
                {onUpdateTask && taskDraft && (
                  <button
                    type="button"
                    onClick={isEditingTask ? cancelEditingTask : startEditingTask}
                    disabled={isSavingTask}
                    className={`inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      isEditingTask
                        ? "bg-amber-100 text-amber-700 hover:bg-amber-200 dark:bg-amber-900/35 dark:text-amber-200 dark:hover:bg-amber-900/50"
                        : "bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-sky-900/35 dark:text-sky-200 dark:hover:bg-sky-900/50"
                    }`}
                  >
                    <PenSquare className="h-3.5 w-3.5" />
                    {isEditingTask ? "Cancelar edicao" : "Editar tarefa"}
                  </button>
                )}

                <button
                  onClick={onClose}
                  className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {shouldShowProgress && (
              <div className="rounded-xl border border-emerald-200 bg-linear-to-r from-emerald-50 to-blue-50 p-4 dark:border-emerald-700/40 dark:from-emerald-950/30 dark:to-blue-950/30">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      Progresso da tarefa
                    </p>
                    <p className="mt-1 text-sm text-gray-600 dark:text-slate-300">
                      {subtasks.length > 0
                        ? `${completedSubtasks}/${subtasks.length} subtarefas concluidas`
                        : "Progresso geral da tarefa"}
                    </p>
                  </div>

                  <div
                    className="relative h-20 w-20 rounded-full"
                    style={{
                      background: `conic-gradient(#10B981 ${progressPercent * 3.6}deg, #D1D5DB 0deg)`,
                    }}
                  >
                    <div className="absolute inset-1.75 flex items-center justify-center rounded-full bg-white text-sm font-bold text-gray-800 dark:bg-slate-900 dark:text-slate-100">
                      {progressPercent}%
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Description */}
            {task.desc && (
              <div>
                <h3 className="mb-2 text-sm font-semibold uppercase text-gray-500 dark:text-slate-400">
                  Descrição
                </h3>
                <p className="whitespace-pre-wrap leading-relaxed text-gray-700 dark:text-slate-300">
                  {task.desc}
                </p>
              </div>
            )}

            {isEditingTask && taskDraft && (
              <div className="space-y-4 rounded-xl border border-blue-200 bg-blue-50/65 p-4 dark:border-sky-700/60 dark:bg-sky-950/25">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-semibold uppercase tracking-wide text-blue-700 dark:text-sky-200">
                    Edicao completa da tarefa
                  </h3>

                  <button
                    type="button"
                    onClick={() => {
                      void saveTaskChanges();
                    }}
                    disabled={isSavingTask}
                    className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:hover:bg-sky-400"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {isSavingTask ? "Salvando..." : "Salvar alteracoes"}
                  </button>
                </div>

                {saveTaskError && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-800 dark:bg-red-900/30 dark:text-red-200">
                    {saveTaskError}
                  </p>
                )}

                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                    Titulo
                  </label>
                  <input
                    type="text"
                    value={taskDraft.titulo}
                    onChange={(event) =>
                      setTaskDraft((current) =>
                        current
                          ? {
                              ...current,
                              titulo: event.target.value,
                            }
                          : current,
                      )
                    }
                    className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                    Descricao
                  </label>
                  <textarea
                    value={taskDraft.desc}
                    onChange={(event) =>
                      setTaskDraft((current) =>
                        current
                          ? {
                              ...current,
                              desc: event.target.value,
                            }
                          : current,
                      )
                    }
                    rows={3}
                    className="w-full resize-none rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Categoria
                    </label>
                    <CategorySelect
                      categories={categories}
                      value={taskDraft.categoriaId}
                      onChange={(value) =>
                        setTaskDraft((current) =>
                          current
                            ? {
                                ...current,
                                categoriaId: value,
                              }
                            : current,
                        )
                      }
                      placeholder="Escolha uma categoria"
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Tipo
                    </label>
                    <select
                      value={taskDraft.tipoItem}
                      onChange={(event) =>
                        setTaskDraft((current) =>
                          current
                            ? {
                                ...current,
                                tipoItem: event.target.value as TipoItem,
                              }
                            : current,
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value={TipoItemValues.TAREFA}>Tarefa</option>
                      <option value={TipoItemValues.LEMBRETE}>Lembrete</option>
                      <option value={TipoItemValues.EVENTO}>Evento</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Status
                    </label>
                    <select
                      value={taskDraft.status}
                      onChange={(event) =>
                        setTaskDraft((current) =>
                          current
                            ? {
                                ...current,
                                status: event.target.value as TaskStatus,
                              }
                            : current,
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value={TaskStatus.EM_ANDAMENTO}>Em andamento</option>
                      <option value={TaskStatus.ATRASADO}>Atrasado</option>
                      <option value={TaskStatus.CONCLUIDO}>Concluido</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Prioridade
                    </label>
                    <select
                      value={taskDraft.prioridade}
                      onChange={(event) =>
                        setTaskDraft((current) =>
                          current
                            ? {
                                ...current,
                                prioridade: event.target.value as TaskPriority,
                              }
                            : current,
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value={TaskPriority.BAIXA}>Baixa</option>
                      <option value={TaskPriority.MEDIA}>Media</option>
                      <option value={TaskPriority.ALTA}>Alta</option>
                      <option value={TaskPriority.URGENTE}>Urgente</option>
                    </select>
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Matriz de Eisenhower
                    </label>
                    <select
                      value={taskDraft.matriz ?? "__NONE__"}
                      onChange={(event) =>
                        setTaskDraft((current) =>
                          current
                            ? {
                                ...current,
                                matriz:
                                  event.target.value === "__NONE__"
                                    ? null
                                    : (event.target.value as MatrizEisenhower),
                              }
                            : current,
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    >
                      {MATRIX_OPTIONS.map((option) => (
                        <option key={option.value ?? "__NONE__"} value={option.value ?? "__NONE__"}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1 md:col-span-2">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Periodo
                    </label>
                    <TaskDateRangePicker
                      startDate={taskDraft.dtIni || undefined}
                      endDate={taskDraft.dtFim || undefined}
                      onChange={({ startDate, endDate }) =>
                        setTaskDraft((current) =>
                          current
                            ? {
                                ...current,
                                dtIni: startDate ?? "",
                                dtFim: endDate ?? "",
                              }
                            : current,
                        )
                      }
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Recorrencia
                    </label>
                    <select
                      value={taskDraft.recorrenciaTipo}
                      onChange={(event) =>
                        setTaskDraft((current) =>
                          current
                            ? {
                                ...current,
                                recorrenciaTipo: event.target.value as RecorrenciaTipo,
                              }
                            : current,
                        )
                      }
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                    >
                      <option value={RecorrenciaTipoValues.NENHUMA}>Sem recorrencia</option>
                      <option value={RecorrenciaTipoValues.DIARIA}>Diaria</option>
                      <option value={RecorrenciaTipoValues.SEMANAL}>Semanal</option>
                      <option value={RecorrenciaTipoValues.MENSAL}>Mensal</option>
                    </select>
                  </div>

                  {taskDraft.recorrenciaTipo !== RecorrenciaTipoValues.NENHUMA && (
                    <>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                          Intervalo
                        </label>
                        <input
                          type="number"
                          min={1}
                          value={taskDraft.recorrenciaIntervalo}
                          onChange={(event) =>
                            setTaskDraft((current) =>
                              current
                                ? {
                                    ...current,
                                    recorrenciaIntervalo: Math.max(
                                      1,
                                      Number(event.target.value) || 1,
                                    ),
                                  }
                                : current,
                            )
                          }
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                          Proxima execucao
                        </label>
                        <input
                          type="datetime-local"
                          value={taskDraft.proximaExecucao}
                          onChange={(event) =>
                            setTaskDraft((current) =>
                              current
                                ? {
                                    ...current,
                                    proximaExecucao: event.target.value,
                                  }
                                : current,
                            )
                          }
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>

                      <div className="space-y-1 md:col-span-2">
                        <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                          Data limite da recorrencia
                        </label>
                        <input
                          type="date"
                          value={taskDraft.recorrenciaDataFim}
                          onChange={(event) =>
                            setTaskDraft((current) =>
                              current
                                ? {
                                    ...current,
                                    recorrenciaDataFim: event.target.value,
                                  }
                                : current,
                            )
                          }
                          className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                        />
                      </div>
                    </>
                  )}
                </div>

                <p className="text-xs font-medium text-blue-700 dark:text-sky-200">
                  {buildRecurrenceLabel(
                    taskDraft.recorrenciaTipo,
                    taskDraft.recorrenciaIntervalo,
                    taskDraft.recorrenciaDataFim || null,
                  )}
                </p>
              </div>
            )}

            {/* Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Category */}
              {category && (
                <div className="rounded-xl bg-gray-50 p-4 dark:bg-slate-800">
                  <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
                    <Tag className="w-4 h-4" />
                    <span className="font-semibold">Categoria</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: category.cor + "20" }}
                    >
                      <CategoryIcon
                        iconName={category.icon}
                        className="w-5 h-5"
                        style={{ color: category.cor }}
                      />
                    </div>
                    <div>
                      <p className="font-semibold" style={{ color: category.cor }}>
                        {category.nome}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Priority */}
              <div className="rounded-xl bg-gray-50 p-4 dark:bg-slate-800">
                <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
                  <PriorityIcon className="w-4 h-4" />
                  <span className="font-semibold">Prioridade</span>
                </div>
                <div
                  className={`flex items-center gap-2 rounded-lg px-3 py-2 ${priorityConfig.chipClass}`}
                >
                  <PriorityIcon className={`w-5 h-5 ${priorityConfig.iconClass}`} />
                  <span className={`font-semibold ${priorityConfig.textClass}`}>
                    {priorityConfig.label}
                  </span>
                </div>
              </div>

              <div className="rounded-xl bg-gray-50 p-4 dark:bg-slate-800">
                <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
                  <ItemTypeIcon className="w-4 h-4" />
                  <span className="font-semibold">Tipo</span>
                </div>

                <span
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ${itemType.className}`}
                >
                  <ItemTypeIcon className="h-4 w-4" />
                  {itemType.label}
                </span>
              </div>

              {/* Date Range */}
              {hasDateRange && (
                <div className="rounded-xl bg-gray-50 p-4 md:col-span-2 dark:bg-slate-800">
                  <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
                    <CalendarIcon className="w-4 h-4" />
                    <span className="font-semibold">Periodo da Tarefa</span>
                  </div>
                  {isSameRangeDay ? (
                    <p className="text-lg font-medium text-gray-900 dark:text-slate-100">
                      {formatDate(startDate)}
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                          Inicio
                        </p>
                        <p className="font-medium text-gray-900 dark:text-slate-100">
                          {formatDate(startDate)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                          Fim
                        </p>
                        <p className="font-medium text-gray-900 dark:text-slate-100">
                          {formatDate(endDate)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-xl bg-gray-50 p-4 dark:bg-slate-800">
              <div className="mb-2 flex items-center gap-2 text-sm text-gray-500 dark:text-slate-400">
                <Repeat2 className="h-4 w-4" />
                <span className="font-semibold">Recorrencia</span>
              </div>

              <p className="text-sm font-medium text-gray-700 dark:text-slate-200">
                {buildRecurrenceLabel(
                  task.recorrenciaTipo,
                  task.recorrenciaIntervalo,
                  task.recorrenciaDataFim,
                )}
              </p>
            </div>

            <div className="rounded-xl bg-gray-50 p-4 dark:bg-slate-800">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 dark:text-slate-400">
                  <ListChecks className="h-4 w-4" />
                  Subtarefas ({subtasks.length})
                </h3>
              </div>

              <div className="space-y-2">
                {subtasks.length === 0 && (
                  <p className="rounded-lg border border-dashed border-gray-300 p-3 text-sm text-gray-500 dark:border-slate-600 dark:text-slate-400">
                    Nenhuma subtarefa criada ainda.
                  </p>
                )}

                {subtasks.map((subtask) => {
                  const isBusy = busySubtasks[subtask.id];

                  return (
                    <motion.div
                      key={subtask.id}
                      initial={{ opacity: 0.95, y: 2 }}
                      animate={
                        animatedSubtaskId === subtask.id
                          ? {
                              scale: [1, 1.02, 1],
                              borderColor: ["#10B981", "#34D399", "#475569"],
                            }
                          : { scale: 1, borderColor: "#475569" }
                      }
                      transition={{ duration: 0.4, ease: "easeOut" }}
                      className="flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 dark:border-slate-600 dark:bg-slate-900"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          void handleToggleSubtask(subtask.id);
                        }}
                        disabled={isBusy}
                        className="text-gray-400 transition-colors hover:text-emerald-500 disabled:opacity-50"
                        aria-label="Alternar status da subtarefa"
                      >
                        {subtask.completed ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-500" />
                        ) : (
                          <Circle className="h-5 w-5" />
                        )}
                      </button>

                      <span
                        className={`flex-1 text-sm ${
                          subtask.completed
                            ? "text-gray-400 line-through dark:text-slate-500"
                            : "text-gray-700 dark:text-slate-200"
                        }`}
                      >
                        {subtask.title}
                      </span>

                      <button
                        type="button"
                        onClick={() => {
                          void handleDeleteSubtask(subtask.id);
                        }}
                        disabled={isBusy}
                        className="rounded-md p-1 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 disabled:opacity-50 dark:hover:bg-red-900/30 dark:hover:text-red-300"
                        aria-label="Remover subtarefa"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </motion.div>
                  );
                })}
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={subtaskTitle}
                  onChange={(event) => setSubtaskTitle(event.target.value)}
                  placeholder="Nova subtarefa"
                  disabled={task.tipoItem === TipoItemValues.LEMBRETE}
                  className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    void handleCreateSubtask();
                  }}
                  disabled={
                    task.tipoItem === TipoItemValues.LEMBRETE ||
                    !subtaskTitle.trim() ||
                    creatingSubtask
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-sky-500 dark:hover:bg-sky-400"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar
                </button>
              </div>

              {task.tipoItem === TipoItemValues.LEMBRETE && (
                <p className="mt-2 text-xs text-amber-700 dark:text-amber-200">
                  Lembretes nao suportam subtarefas.
                </p>
              )}
            </div>

            <div className="rounded-xl bg-gray-50 p-4 dark:bg-slate-800">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold uppercase text-gray-500 dark:text-slate-400">
                  <Tag className="h-4 w-4" />
                  Tags
                </h3>
              </div>

              <div className="flex flex-wrap gap-2">
                {(task.tags ?? []).map((taskTag) => (
                  <span
                    key={taskTag.id}
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold"
                    style={{
                      borderColor: taskTag.cor ?? "#BFDBFE",
                      backgroundColor: `${taskTag.cor ?? "#3B82F6"}22`,
                      color: taskTag.cor ?? "#1D4ED8",
                    }}
                  >
                    #{taskTag.nome}
                    {onDetachTag && (
                      <button
                        type="button"
                        onClick={() => {
                          void handleDetachTag(taskTag.id);
                        }}
                        disabled={Boolean(busyTags[taskTag.id])}
                        className="rounded-full p-0.5 transition-colors hover:bg-white/70 disabled:opacity-50"
                        aria-label={`Remover tag ${taskTag.nome}`}
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </span>
                ))}

                {(task.tags ?? []).length === 0 && (
                  <p className="text-sm text-gray-500 dark:text-slate-400">
                    Nenhuma tag associada.
                  </p>
                )}
              </div>

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={tagName}
                  onChange={(event) => setTagName(event.target.value)}
                  placeholder="Nova tag"
                  className="flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm focus:border-blue-500 focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={() => {
                    void handleCreateTag();
                  }}
                  disabled={!tagName.trim() || creatingTag}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                >
                  <Plus className="h-4 w-4" />
                  Vincular
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
