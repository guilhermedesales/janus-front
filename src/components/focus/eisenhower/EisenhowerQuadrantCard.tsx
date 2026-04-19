import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { Task, Category } from "../../../types/focus.types";
import { MatrizEisenhower, TaskStatus } from "../../../types/focus.types";
import TaskItem from "../tarefa/TaskItem";
import TaskSelector from "../tarefa/TaskSelector";

interface EisenhowerQuadrantCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  quadrant: MatrizEisenhower;
  tasks: Task[];
  allTasks: Task[];
  categories: Category[];
  bgColor: string;
  borderColor: string;
  iconColor: string;
  tasksInMatrix?: string[]; // IDs of all tasks already in the matrix
  onAddTask: (taskId: string, quadrant: MatrizEisenhower) => Promise<void>;
  onDropTask: (taskId: string, quadrant: MatrizEisenhower) => Promise<void>;
  onToggleComplete: (taskId: string) => void;
  onDeleteTask: (taskId: string) => void;
  onTaskDragStart?: (taskId: string) => void;
  onTaskDragEnd?: () => void;
  draggedTaskId?: string | null;
}

export default function EisenhowerQuadrantCard({
  title,
  description,
  icon: Icon,
  quadrant,
  tasks,
  allTasks,
  categories,
  bgColor,
  borderColor,
  iconColor,
  tasksInMatrix = [],
  onAddTask,
  onDropTask,
  onToggleComplete,
  onDeleteTask,
  onTaskDragStart,
  onTaskDragEnd,
  draggedTaskId = null,
}: EisenhowerQuadrantCardProps) {
  const [showSelector, setShowSelector] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const dragEnterCounter = useRef(0);

  const incompleteTasks = tasks.filter((task) => task.status !== TaskStatus.CONCLUIDO);
  const completedTasks = tasks.filter((task) => task.status === TaskStatus.CONCLUIDO);

  const getCategoryById = (id: string) => {
    return categories.find((cat) => cat.id === id);
  };

  const handleAddTask = async (taskId: string) => {
    await onAddTask(taskId, quadrant);
  };

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragEnterCounter.current += 1;
    setIsDragOver(true);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
  };

  const handleDragLeave = () => {
    dragEnterCounter.current -= 1;
    if (dragEnterCounter.current <= 0) {
      dragEnterCounter.current = 0;
      setIsDragOver(false);
    }
  };

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    dragEnterCounter.current = 0;
    setIsDragOver(false);

    const taskId =
      event.dataTransfer.getData("text/task-id") || event.dataTransfer.getData("text/plain");
    if (!taskId) return;

    await onDropTask(taskId, quadrant);
  };

  return (
    <>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={(event) => {
          void handleDrop(event);
        }}
        className={`${bgColor} rounded-xl p-5 shadow-sm border-2 ${borderColor} flex flex-col h-100 transition-all duration-200 dark:bg-slate-900/70 dark:border-slate-700 ${isDragOver ? "ring-2 ring-blue-300 shadow-lg scale-[1.01]" : ""}`}
      >
        {/* Header */}
        <div className="flex items-start gap-3 mb-4 flex-shrink-0">
          <div
            className={`w-10 h-10 ${iconColor} rounded-lg flex items-center justify-center shrink-0 bg-white/70 dark:bg-slate-800`}
          >
            <Icon className={`w-5 h-5 ${iconColor}`} />
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="mb-0.5 font-bold text-gray-900 dark:text-slate-100">{title}</h3>
            <p className="text-xs text-gray-600 dark:text-slate-400">{description}</p>
          </div>
          <div className="shrink-0 rounded-full bg-white px-2 py-1 dark:bg-slate-800">
            <span className="text-xs font-semibold text-gray-700 dark:text-slate-200">
              {incompleteTasks.length}
            </span>
          </div>
        </div>

        {/* Tasks List - with scroll */}
        <div className="flex-1 overflow-y-auto space-y-2 mb-3 min-h-0 scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
          <AnimatePresence mode="popLayout">
            {incompleteTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                category={getCategoryById(task.categoriaId)}
                onToggleComplete={onToggleComplete}
                onDelete={onDeleteTask}
                isDraggable
                onDragStart={onTaskDragStart}
                onDragEnd={onTaskDragEnd}
                isDragging={draggedTaskId === task.id}
              />
            ))}
          </AnimatePresence>

          {/* Completed Tasks */}
          {completedTasks.length > 0 && (
            <div className="mt-3 border-t border-gray-200 pt-2 dark:border-slate-700">
              <p className="mb-2 text-xs font-medium text-gray-500 dark:text-slate-400">
                Completed ({completedTasks.length})
              </p>
              <AnimatePresence mode="popLayout">
                {completedTasks.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    category={getCategoryById(task.categoriaId)}
                    onToggleComplete={onToggleComplete}
                    onDelete={onDeleteTask}
                    isDraggable
                    onDragStart={onTaskDragStart}
                    onDragEnd={onTaskDragEnd}
                    isDragging={draggedTaskId === task.id}
                  />
                ))}
              </AnimatePresence>
            </div>
          )}

          {/* Empty State */}
          {tasks.length === 0 && (
            <div className="py-8 text-center text-sm text-gray-400 dark:text-slate-500">
              No tasks here yet
            </div>
          )}

          {isDragOver && (
            <div className="rounded-lg border-2 border-dashed border-blue-300 bg-blue-50 py-3 text-center text-xs font-medium text-blue-700 dark:border-sky-500/70 dark:bg-sky-900/30 dark:text-sky-200">
              Solte a tarefa aqui para mover
            </div>
          )}
        </div>

        {/* Add Task Button */}
        <button
          onClick={() => setShowSelector(true)}
          className="flex w-full flex-shrink-0 items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white p-3 text-gray-700 transition-colors hover:border-gray-300 hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-slate-500 dark:hover:bg-slate-700"
        >
          <Plus className="w-4 h-4" />
          <span className="text-sm font-medium">Adicionar Tarefa</span>
        </button>
      </motion.div>

      {/* Task Selector Modal */}
      {showSelector && (
        <TaskSelector
          tasks={allTasks}
          categories={categories}
          onSelectTask={handleAddTask}
          onClose={() => setShowSelector(false)}
          excludeTaskIds={tasksInMatrix}
        />
      )}
    </>
  );
}
