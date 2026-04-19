import { useState, useMemo } from "react";
import {
  BellRing,
  Calendar as CalendarIcon,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ListChecks,
  Plus,
  Clock,
  Tag,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { useTasks } from "../../hooks/useTasks";
import { useCategories } from "../../hooks/useCategories";
import CategoryIcon from "../../components/focus/categoria/CategoryIcon";
import AddTaskForm from "../../components/focus/tarefa/AddTaskForm";
import PageHeader from "../../components/focus/PageHeader";
import { isDateOnlyString, isSameDay, parseApiDate, toStartOfDay } from "../../utils/dateUtils";
import { TipoItem } from "../../types/focus.types";

type ViewMode = "day" | "week" | "month";

const CalendarView = () => {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<ViewMode>("month");
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showAddTask, setShowAddTask] = useState(false);

  const { tasks, createTask, createSubtask } = useTasks();
  const { categories } = useCategories();

  const getCategoryById = (id: string) => {
    return categories.find((cat) => cat.id === id);
  };

  const getTaskDateRange = (start?: string, end?: string) => {
    if (!start && !end) return null;

    const rangeStart = toStartOfDay(start ?? end!);
    const rangeEnd = toStartOfDay(end ?? start!);

    if (rangeStart.getTime() <= rangeEnd.getTime()) {
      return { rangeStart, rangeEnd };
    }

    return { rangeStart: rangeEnd, rangeEnd: rangeStart };
  };

  const startOfWeek = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    return new Date(d.setDate(diff));
  };

  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startDay = firstDay.getDay();

    const days: (Date | null)[] = [];

    // Add empty cells for days before month starts
    for (let i = 0; i < startDay; i++) {
      days.push(null);
    }

    // Add all days in month
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }

    return days;
  };

  const getTasksForDate = (date: Date) => {
    const selectedDate = toStartOfDay(date);

    return tasks.filter((task) => {
      const range = getTaskDateRange(task.dt_ini, task.dt_fim);
      if (!range) return false;

      return selectedDate >= range.rangeStart && selectedDate <= range.rangeEnd;
    });
  };

  const navigateMonth = (direction: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  const navigateWeek = (direction: number) => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + direction * 7);
    setCurrentDate(newDate);
  };

  const navigateDay = (direction: number) => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + direction);
    setCurrentDate(newDate);
  };

  const handleNavigate = (direction: number) => {
    if (viewMode === "month") navigateMonth(direction);
    else if (viewMode === "week") navigateWeek(direction);
    else navigateDay(direction);
  };

  const formatMonthYear = (date: Date) => {
    return date.toLocaleDateString("pt-BR", { month: "long", year: "numeric" });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("pt-BR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  };

  const isToday = (date: Date) => {
    return isSameDay(date, new Date());
  };

  const isSelected = (date: Date) => {
    if (!selectedDate) return false;
    return isSameDay(date, selectedDate);
  };

  const formatTaskSchedule = (dateValue: string) => {
    const parsedDate = parseApiDate(dateValue);

    if (isDateOnlyString(dateValue)) {
      return parsedDate.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "2-digit",
      });
    }

    return parsedDate.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getItemTypeMeta = (type: string) => {
    if (type === TipoItem.LEMBRETE) {
      return {
        label: "Lembrete",
        icon: BellRing,
      };
    }

    if (type === TipoItem.EVENTO) {
      return {
        label: "Evento",
        icon: CalendarClock,
      };
    }

    return {
      label: "Tarefa",
      icon: ListChecks,
    };
  };

  const monthDays = useMemo(() => getDaysInMonth(currentDate), [currentDate]);
  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate);
    const days: Date[] = [];

    for (let i = 0; i < 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      days.push(day);
    }

    return days;
  }, [currentDate]);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-linear-to-br from-gray-50 to-green-50 dark:from-slate-950 dark:to-slate-900">
      {/* Header */}
      <PageHeader
        icon={CalendarIcon}
        iconBgGradient="from-green-400 to-green-600"
        title="Calendário"
        subtitle={formatMonthYear(currentDate)}
      >
        <div className="flex items-center gap-3">
          {/* View Mode Selector */}
          <div className="flex rounded-lg bg-gray-100 p-1 dark:bg-slate-800">
            {(["day", "week", "month"] as ViewMode[]).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  viewMode === mode
                    ? "bg-white text-green-600 shadow-sm dark:bg-slate-700 dark:text-emerald-300"
                    : "text-gray-600 hover:text-gray-900 dark:text-slate-300 dark:hover:text-slate-100"
                }`}
              >
                {mode === "day" && "Dia"}
                {mode === "week" && "Semana"}
                {mode === "month" && "Mês"}
              </button>
            ))}
          </div>

          {/* Navigation */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => handleNavigate(-1)}
              className="rounded-lg p-2 transition-colors hover:bg-gray-100 dark:hover:bg-slate-800"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600 dark:text-slate-300" />
            </button>
            <button
              onClick={() => setCurrentDate(new Date())}
              className="rounded-lg bg-green-500 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-green-600 dark:bg-emerald-500 dark:hover:bg-emerald-400"
            >
              Hoje
            </button>
            <button
              onClick={() => handleNavigate(1)}
              className="rounded-lg p-2 transition-colors hover:bg-gray-100 dark:hover:bg-slate-800"
            >
              <ChevronRight className="w-5 h-5 text-gray-600 dark:text-slate-300" />
            </button>
          </div>
        </div>
      </PageHeader>

      {/* Calendar Content */}
      <div className="flex-1 overflow-auto p-6">
        <AnimatePresence mode="wait">
          {viewMode === "month" && (
            <motion.div
              key="month"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="rounded-xl bg-white p-6 shadow-md dark:bg-slate-900"
            >
              {/* Week day headers */}
              <div className="grid grid-cols-7 gap-2 mb-4">
                {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-sm font-semibold text-gray-600 dark:text-slate-400"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Calendar grid */}
              <div className="grid grid-cols-7 gap-2">
                {monthDays.map((date, index) => {
                  if (!date) {
                    return <div key={`empty-${index}`} className="aspect-square" />;
                  }

                  const dayTasks = getTasksForDate(date);
                  const hasEvents = dayTasks.length > 0;

                  return (
                    <motion.button
                      key={date.toISOString()}
                      onClick={() => setSelectedDate(date)}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      className={`
                        aspect-square p-2 rounded-lg border-2 transition-all
                        ${isToday(date) ? "border-green-500 bg-green-50 dark:border-emerald-400 dark:bg-emerald-900/20" : "border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-800"}
                        ${isSelected(date) ? "ring-2 ring-green-400" : ""}
                        hover:border-green-300 hover:shadow-md dark:hover:border-emerald-500
                      `}
                    >
                      <div className="flex flex-col h-full">
                        <span
                          className={`text-sm font-semibold mb-1 ${
                            isToday(date)
                              ? "text-green-600 dark:text-emerald-300"
                              : "text-gray-700 dark:text-slate-200"
                          }`}
                        >
                          {date.getDate()}
                        </span>
                        <div className="flex-1 flex flex-col gap-1 overflow-hidden">
                          {dayTasks.slice(0, 2).map((task) => {
                            const category = getCategoryById(task.categoriaId);
                            const typeMeta = getItemTypeMeta(task.tipoItem);
                            const TypeIcon = typeMeta.icon;
                            return (
                              <div
                                key={task.id}
                                className="truncate rounded px-1.5 py-0.5 text-xs text-gray-700 dark:text-slate-100"
                                style={{ backgroundColor: category?.cor + "20" || "#E5E7EB" }}
                              >
                                <TypeIcon className="mr-1 inline h-3 w-3" />
                                {task.titulo}
                              </div>
                            );
                          })}
                          {hasEvents && dayTasks.length > 2 && (
                            <div className="text-xs font-medium text-gray-500 dark:text-slate-400">
                              +{dayTasks.length - 2} mais
                            </div>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </motion.div>
          )}

          {viewMode === "week" && (
            <motion.div
              key="week"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="rounded-xl bg-white p-6 shadow-md dark:bg-slate-900"
            >
              <div className="grid grid-cols-7 gap-4">
                {weekDays.map((date) => {
                  const dayTasks = getTasksForDate(date);

                  return (
                    <div
                      key={date.toISOString()}
                      className={`
                        rounded-lg border-2 p-4
                        ${isToday(date) ? "border-green-500 bg-green-50 dark:border-emerald-400 dark:bg-emerald-900/20" : "border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-800"}
                      `}
                    >
                      <div className="text-center mb-4">
                        <div className="mb-1 text-xs font-medium uppercase text-gray-500 dark:text-slate-400">
                          {date.toLocaleDateString("pt-BR", { weekday: "short" })}
                        </div>
                        <div
                          className={`text-2xl font-bold ${
                            isToday(date)
                              ? "text-green-600 dark:text-emerald-300"
                              : "text-gray-700 dark:text-slate-200"
                          }`}
                        >
                          {date.getDate()}
                        </div>
                      </div>

                      <div className="space-y-2">
                        {dayTasks.map((task) => {
                          const category = getCategoryById(task.categoriaId);
                          const typeMeta = getItemTypeMeta(task.tipoItem);
                          const TypeIcon = typeMeta.icon;
                          return (
                            <motion.div
                              key={task.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              className="p-2 rounded-lg border"
                              style={{
                                backgroundColor: category?.cor + "10" || "#F3F4F6",
                                borderColor: category?.cor + "40" || "#E5E7EB",
                              }}
                            >
                              <div className="flex items-start gap-2">
                                {category && (
                                  <CategoryIcon
                                    iconName={category.icon}
                                    className="w-4 h-4 shrink-0 mt-0.5"
                                    style={{ color: category.cor }}
                                  />
                                )}
                                <div className="flex-1 min-w-0">
                                  <p className="truncate text-sm font-medium text-gray-900 dark:text-slate-100">
                                    {task.titulo}
                                  </p>
                                  <p className="mt-0.5 inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600 dark:bg-slate-700 dark:text-slate-200">
                                    <TypeIcon className="h-3 w-3" />
                                    {typeMeta.label}
                                  </p>
                                  {task.dt_fim && (
                                    <p className="mt-1 flex items-center gap-1 text-xs text-gray-500 dark:text-slate-400">
                                      <Clock className="w-3 h-3" />
                                      {formatTaskSchedule(task.dt_fim)}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </motion.div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}

          {viewMode === "day" && (
            <motion.div
              key="day"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="rounded-xl bg-white p-6 shadow-md dark:bg-slate-900"
            >
              <h2 className="mb-6 text-xl font-bold text-gray-900 dark:text-slate-100">
                {formatDate(currentDate)}
              </h2>

              <div className="space-y-4">
                <div>
                  <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold uppercase text-gray-600 dark:text-slate-400">
                    <Tag className="w-4 h-4" />
                    Tarefas ({getTasksForDate(currentDate).length})
                  </h3>
                  <div className="space-y-2">
                    {getTasksForDate(currentDate).map((task) => {
                      const category = getCategoryById(task.categoriaId);
                      const typeMeta = getItemTypeMeta(task.tipoItem);
                      const TypeIcon = typeMeta.icon;
                      return (
                        <motion.div
                          key={task.id}
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="p-4 rounded-lg border-2"
                          style={{
                            backgroundColor: category?.cor + "10" || "#F9FAFB",
                            borderColor: category?.cor || "#E5E7EB",
                          }}
                        >
                          <div className="flex items-start gap-3">
                            {category && (
                              <div
                                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                                style={{ backgroundColor: category.cor + "20" }}
                              >
                                <CategoryIcon
                                  iconName={category.icon}
                                  className="w-5 h-5"
                                  style={{ color: category.cor }}
                                />
                              </div>
                            )}
                            <div className="flex-1">
                              <h4 className="mb-1 font-semibold text-gray-900 dark:text-slate-100">
                                {task.titulo}
                              </h4>
                              <p className="mb-2 inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-600 dark:bg-slate-700 dark:text-slate-200">
                                <TypeIcon className="h-3 w-3" />
                                {typeMeta.label}
                              </p>
                              {task.desc && (
                                <p className="mb-2 text-sm text-gray-600 dark:text-slate-400">
                                  {task.desc}
                                </p>
                              )}
                              <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-slate-400">
                                {task.dt_fim && (
                                  <span className="flex items-center gap-1">
                                    <Clock className="w-3 h-3" />
                                    {formatTaskSchedule(task.dt_fim)}
                                  </span>
                                )}
                                {category && (
                                  <span
                                    className="px-2 py-1 rounded-full"
                                    style={{ backgroundColor: category.cor + "20" }}
                                  >
                                    {category.nome}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      );
                    })}
                    {getTasksForDate(currentDate).length === 0 && (
                      <div className="py-8 text-center text-gray-500 dark:text-slate-400">
                        Nenhuma tarefa para este dia
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Quick Add Button */}
      <motion.button
        onClick={() => setShowAddTask(true)}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        className="fixed bottom-8 right-8 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-lg transition-colors hover:bg-green-600 dark:bg-emerald-500 dark:hover:bg-emerald-400"
      >
        <Plus className="w-6 h-6" />
      </motion.button>

      {/* Add Task Modal */}
      {showAddTask && (
        <AddTaskForm
          categories={categories}
          defaultOpen
          hideLauncher
          onClose={() => setShowAddTask(false)}
          onAdd={async (task) => {
            await createTask(task);
          }}
          onAddSubtaskToTask={createSubtask}
        />
      )}
    </div>
  );
};

export default CalendarView;
