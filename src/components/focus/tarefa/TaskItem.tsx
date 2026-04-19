import { motion } from "framer-motion";
import {
  BellRing,
  CalendarClock,
  Check,
  Clock,
  ListChecks,
  Tag as TagIcon,
  Trash2,
} from "lucide-react";
import type { DragEvent, MouseEvent } from "react";
import type { Task } from "../../../types/focus.types";
import type { Category } from "../../../types/focus.types";
import { TaskPriority, TaskStatus } from "../../../types/focus.types";
import CategoryIcon from "../categoria/CategoryIcon";
import { parseApiDate, toStartOfDay } from "../../../utils/dateUtils";

const PRIORITY_COLORS = {
  [TaskPriority.BAIXA]: "#10B981",
  [TaskPriority.MEDIA]: "#F59E0B",
  [TaskPriority.ALTA]: "#F97316",
  [TaskPriority.URGENTE]: "#EF4444",
};

const ITEM_TYPE_META = {
  TAREFA: { label: "Tarefa", icon: ListChecks },
  LEMBRETE: { label: "Lembrete", icon: BellRing },
  EVENTO: { label: "Evento", icon: CalendarClock },
} as const;

interface TaskItemProps {
  task: Task;
  category?: Category;
  onToggleComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onClick?: () => void;
  isDraggable?: boolean;
  onDragStart?: (taskId: string) => void;
  onDragEnd?: () => void;
  isDragging?: boolean;
}

export default function TaskItem({
  task,
  category,
  onToggleComplete,
  onDelete,
  onClick,
  isDraggable = false,
  onDragStart,
  onDragEnd,
  isDragging = false,
}: TaskItemProps) {
  const formatDate = (date: string | undefined) => {
    if (!date) return null;
    const parsedDate = parseApiDate(date);
    const today = toStartOfDay(new Date());

    const taskDate = toStartOfDay(parsedDate);

    if (taskDate.getTime() === today.getTime()) {
      return "Hoje";
    }

    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    if (taskDate.getTime() === tomorrow.getTime()) {
      return "Amanhã";
    }

    return parsedDate.toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
  };

  const getDateLabel = () => {
    const startDate = task.dt_ini;
    const endDate = task.dt_fim ?? task.dt_ini;

    if (!startDate && !endDate) return null;

    const startLabel = formatDate(startDate ?? endDate);
    const endLabel = formatDate(endDate);

    if (!startLabel || !endLabel) return startLabel || endLabel;

    if (!startDate || startDate === endDate) {
      return endLabel;
    }

    return `${startLabel} - ${endLabel}`;
  };

  const isOverdue = () => {
    const comparisonDate = task.dt_fim ?? task.dt_ini;

    if (!comparisonDate || task.status === TaskStatus.CONCLUIDO) return false;

    const today = toStartOfDay(new Date());
    const dueDate = toStartOfDay(comparisonDate);
    return dueDate < today;
  };

  const priorityColor = task.prioridade
    ? PRIORITY_COLORS[task.prioridade]
    : PRIORITY_COLORS[TaskPriority.BAIXA];
  const taskDateLabel = getDateLabel();
  const subtasks = task.subtasks ?? [];
  const completedSubtasks = subtasks.filter((subtask) => subtask.completed).length;

  const progress = (() => {
    if (typeof task.progress === "number") {
      return Math.min(1, Math.max(0, task.progress));
    }

    if (subtasks.length > 0) {
      return completedSubtasks / subtasks.length;
    }

    return task.status === TaskStatus.CONCLUIDO ? 1 : 0;
  })();

  const progressPercent = Math.round(progress * 100);
  const shouldShowProgress = task.tipoItem !== "LEMBRETE" && subtasks.length > 0;
  const visibleTags = (task.tags ?? []).slice(0, 3);
  const itemType = ITEM_TYPE_META[task.tipoItem] ?? ITEM_TYPE_META.TAREFA;
  const ItemTypeIcon = itemType.icon;

  const handleDragStart = (event: DragEvent<HTMLDivElement>) => {
    if (!isDraggable) return;

    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData("text/task-id", task.id);
    event.dataTransfer.setData("text/plain", task.id);
    onDragStart?.(task.id);
  };

  const handleDragEnd = () => {
    if (!isDraggable) return;
    onDragEnd?.();
  };

  const handleToggleComplete = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onToggleComplete(task.id);
  };

  const handleDeleteTask = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    onDelete(task.id);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -10 }}
      whileTap={{ scale: 0.998 }}
      onClick={onClick}
      draggable={isDraggable}
      onDragStartCapture={handleDragStart}
      onDragEndCapture={handleDragEnd}
      aria-grabbed={isDraggable ? isDragging : undefined}
      layout
      className={`
        group relative overflow-hidden rounded-lg border border-gray-100 bg-white px-4 py-3 shadow-sm transition-all hover:border-gray-200 hover:shadow-md
        dark:border-slate-700 dark:bg-slate-900 dark:hover:border-slate-600
        ${task.status === TaskStatus.CONCLUIDO ? "opacity-60" : ""}
        ${onClick ? "cursor-pointer" : ""}
        ${isDraggable ? "cursor-grab active:cursor-grabbing" : ""}
        ${isDragging ? "opacity-50 scale-[0.99]" : ""}
      `}
    >
      {/* Priority Indicator - Meia lua no canto inferior direito */}
      <div
        className="absolute bottom-0 right-0 w-8 h-8 rounded-tl-full opacity-20"
        style={{ backgroundColor: priorityColor }}
      />
      <div className="flex items-start gap-3">
        {/* Checkbox */}
        <button
          onClick={handleToggleComplete}
          className={`
            mt-0.5 h-5 w-5 shrink-0 rounded-md border-2 flex items-center justify-center
            transition-all duration-200
            ${
              task.status === TaskStatus.CONCLUIDO
                ? "bg-blue-500 border-blue-500"
                : "border-gray-300 hover:border-blue-400 hover:bg-blue-50 dark:border-slate-600 dark:hover:border-sky-500 dark:hover:bg-sky-900/30"
            }
          `}
        >
          {task.status === TaskStatus.CONCLUIDO && (
            <Check className="h-3.5 w-3.5 stroke-3 text-white" />
          )}
        </button>

        {/* Task Content */}
        <div className="flex-1 min-w-0">
          <h3
            className={`
            text-[15px] font-medium text-gray-900 dark:text-slate-100
            ${task.status === TaskStatus.CONCLUIDO ? "line-through text-gray-400 dark:text-slate-500" : ""}
          `}
          >
            {task.titulo}
          </h3>

          <span className="mt-1 inline-flex items-center gap-1 rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-semibold text-gray-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <ItemTypeIcon className="h-3 w-3" />
            {itemType.label}
          </span>

          {task.desc && (
            <p className="mt-1 line-clamp-2 text-sm text-gray-500 dark:text-slate-400">
              {task.desc}
            </p>
          )}

          {visibleTags.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center text-xs text-gray-400 dark:text-slate-500">
                <TagIcon className="h-3 w-3" />
              </span>

              {visibleTags.map((tag) => (
                <span
                  key={tag.id}
                  className="rounded-full border px-2 py-0.5 text-[11px] font-medium"
                  style={{
                    borderColor: tag.cor ?? "#BFDBFE",
                    backgroundColor: `${tag.cor ?? "#3B82F6"}22`,
                    color: tag.cor ?? "#1D4ED8",
                  }}
                >
                  #{tag.nome}
                </span>
              ))}

              {(task.tags?.length ?? 0) > visibleTags.length && (
                <span className="text-[11px] text-gray-500 dark:text-slate-400">
                  +{(task.tags?.length ?? 0) - visibleTags.length}
                </span>
              )}
            </div>
          )}

          {/* Meta info */}
          <div className="flex items-center gap-3 mt-2">
            {taskDateLabel && (
              <div
                className={`
                flex items-center gap-1 text-xs
                ${isOverdue() ? "font-medium text-red-600 dark:text-red-400" : "text-gray-500 dark:text-slate-400"}
              `}
              >
                <Clock className="w-3.5 h-3.5" />
                <span>{taskDateLabel}</span>
              </div>
            )}

            {category && (
              <div
                className="flex items-center gap-1 px-2 py-0.5 rounded-md text-white text-xs font-medium"
                style={{ backgroundColor: category.cor }}
              >
                <CategoryIcon iconName={category.icon} className="w-3 h-3" size={12} />
                <span className="max-w-36 truncate">{category.nome}</span>
              </div>
            )}
          </div>

          {shouldShowProgress && (
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between text-[11px] text-gray-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1 font-medium">
                  <ListChecks className="h-3.5 w-3.5" />
                  {subtasks.length > 0
                    ? `${completedSubtasks}/${subtasks.length} subtarefas`
                    : "Progresso"}
                </span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-300">
                  {progressPercent}%
                </span>
              </div>

              <div className="h-1.5 overflow-hidden rounded-full bg-gray-200 dark:bg-slate-700">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${progressPercent}%` }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="h-full rounded-full bg-linear-to-r from-emerald-500 to-blue-500"
                />
              </div>
            </div>
          )}
        </div>

        {/* Delete Button */}
        <button
          onClick={handleDeleteTask}
          className="rounded-md p-1.5 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-red-50 hover:text-red-500 dark:text-slate-500 dark:hover:bg-red-900/30 dark:hover:text-red-300"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>
    </motion.div>
  );
}
