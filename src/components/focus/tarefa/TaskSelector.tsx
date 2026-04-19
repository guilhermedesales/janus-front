import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Search, X, Plus } from "lucide-react";
import type { Task, Category } from "../../../types/focus.types";
import { TaskStatus } from "../../../types/focus.types";
import CategoryIcon from "../categoria/CategoryIcon";
import { parseApiDate } from "../../../utils/dateUtils";

interface TaskSelectorProps {
  tasks: Task[];
  categories: Category[];
  onSelectTask: (taskId: string) => void;
  onClose: () => void;
  excludeTaskIds?: string[];
}

export default function TaskSelector({
  tasks,
  categories,
  onSelectTask,
  onClose,
  excludeTaskIds = [],
}: TaskSelectorProps) {
  const [search, setSearch] = useState("");

  const getCategoryById = (id: string) => {
    return categories.find((cat) => cat.id === id);
  };

  // Filter tasks: incomplete, not excluded, and match search
  const availableTasks = tasks.filter((task) => {
    if (task.status === TaskStatus.CONCLUIDO) return false;
    if (excludeTaskIds.includes(task.id)) return false;
    if (search.trim()) {
      const searchLower = search.toLowerCase();
      return (
        task.titulo.toLowerCase().includes(searchLower) ||
        task.desc?.toLowerCase().includes(searchLower)
      );
    }
    return true;
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="flex max-h-[600px] w-full max-w-2xl flex-col rounded-xl bg-white shadow-2xl dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="border-b border-gray-200 p-6 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900 dark:text-slate-100">Select a Task</h2>
            <button
              onClick={onClose}
              className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 focus:border-transparent focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400"
              autoFocus
            />
          </div>
        </div>

        {/* Task List */}
        <div className="flex-1 overflow-y-auto p-4">
          {availableTasks.length === 0 ? (
            <div className="py-12 text-center text-gray-500 dark:text-slate-400">
              <p className="text-lg mb-1">No tasks available</p>
              <p className="text-sm">
                {search ? "Try a different search term" : "Create tasks first to add them here"}
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <AnimatePresence>
                {availableTasks.map((task) => {
                  const category = getCategoryById(task.categoriaId);

                  return (
                    <motion.button
                      key={task.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      onClick={() => {
                        onSelectTask(task.id);
                        onClose();
                      }}
                      className="group w-full rounded-lg border border-gray-200 p-4 text-left transition-all hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:hover:border-sky-500 dark:hover:bg-sky-900/25"
                    >
                      <div className="flex items-start gap-3">
                        <div className="flex-shrink-0 mt-1">
                          <Plus className="w-5 h-5 text-gray-400 group-hover:text-blue-500 dark:text-slate-500 dark:group-hover:text-sky-300" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="mb-1 font-medium text-gray-900 dark:text-slate-100">
                            {task.titulo}
                          </h3>
                          {task.desc && (
                            <p className="mb-2 line-clamp-1 text-sm text-gray-500 dark:text-slate-400">
                              {task.desc}
                            </p>
                          )}
                          <div className="flex items-center gap-2">
                            {category && (
                              <div
                                className="flex items-center gap-1 px-2 py-0.5 rounded-md text-white text-xs font-medium"
                                style={{ backgroundColor: category.cor }}
                              >
                                <CategoryIcon
                                  iconName={category.icon}
                                  className="w-3 h-3"
                                  size={12}
                                />
                                <span>{category.nome}</span>
                              </div>
                            )}
                            {task.dt_fim && (
                              <span className="text-xs text-gray-500 dark:text-slate-400">
                                {parseApiDate(task.dt_fim).toLocaleDateString("en-US", {
                                  month: "short",
                                  day: "numeric",
                                })}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
