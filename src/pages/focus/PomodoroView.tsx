import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { ListTodo, Timer } from "lucide-react";
import type { UsePomodoroResult } from "../../hooks/usePomodoro";
import { useTasks } from "../../hooks/useTasks";
import PomodoroTimer from "../../components/focus/pomodoro/PomodoroTimer";
import PomodoroTypeButtons from "../../components/focus/pomodoro/PomodoroTypeButtons";
import PomodoroHistory from "../../components/focus/pomodoro/PomodoroHistory";
import PomodoroStats from "../../components/focus/pomodoro/PomodoroStats";
import PageHeader from "../../components/focus/PageHeader";
import { IconSelect } from "../../components/ui";
import type { IconSelectOption } from "../../components/ui/IconSelect";
import { TaskStatus } from "../../types/focus.types";

interface PomodoroViewProps {
  pomodoro: UsePomodoroResult;
}

export default function PomodoroView({ pomodoro }: PomodoroViewProps) {
  const {
    timerState,
    totalDuration,
    error,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    switchType,
    currentSessionId,
    activeSessionTaskId,
  } = pomodoro;
  const { tasks } = useTasks({ detailed: false, size: 100 });

  const [selectedTaskId, setSelectedTaskId] = useState("");

  const availableTasks = useMemo(
    () => tasks.filter((task) => task.status !== TaskStatus.CONCLUIDO),
    [tasks],
  );

  useEffect(() => {
    if (currentSessionId && activeSessionTaskId && selectedTaskId !== activeSessionTaskId) {
      setSelectedTaskId(activeSessionTaskId);
    }
  }, [activeSessionTaskId, currentSessionId, selectedTaskId]);

  const effectiveSelectedTaskId = useMemo(() => {
    const preferredTaskId = currentSessionId
      ? activeSessionTaskId || selectedTaskId
      : selectedTaskId;

    if (preferredTaskId && availableTasks.some((task) => task.id === preferredTaskId)) {
      return preferredTaskId;
    }

    return availableTasks[0]?.id ?? "";
  }, [activeSessionTaskId, availableTasks, currentSessionId, selectedTaskId]);

  const selectedTask = useMemo(
    () => availableTasks.find((task) => task.id === effectiveSelectedTaskId),
    [availableTasks, effectiveSelectedTaskId],
  );

  const taskSelectOptions = useMemo<IconSelectOption[]>(
    () =>
      availableTasks.map((task) => ({
        value: task.id,
        label: task.titulo,
        description: task.categoriaNome || "Sem categoria",
        icon: ListTodo,
      })),
    [availableTasks],
  );

  return (
    <div className="flex h-full flex-col overflow-hidden bg-linear-to-br from-gray-50 to-blue-50 dark:from-slate-950 dark:to-slate-900">
      <PageHeader
        icon={Timer}
        iconBgGradient="from-red-500 to-orange-600"
        title="Pomodoro"
        subtitle={`${timerState.completedSessions} sessões concluídas hoje`}
      />

      <div className="flex flex-1 flex-col overflow-hidden lg:flex-row">
        {/* Main Timer Area */}
        <div className="flex flex-1 flex-col items-center justify-center p-4 sm:p-6 lg:p-8">
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-2xl"
          >
            {/* Type Selection */}
            <div className="flex justify-center mb-12">
              <PomodoroTypeButtons
                currentType={timerState.currentType}
                onTypeChange={switchType}
                disabled={timerState.isRunning && !timerState.isPaused}
              />
            </div>

            <div className="mb-8 rounded-2xl border border-gray-200 bg-white/80 p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900/80">
              <label className="mb-2 block text-sm font-semibold text-gray-700 dark:text-slate-200">
                Tarefa da sessao
              </label>

              {availableTasks.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-400">
                  Nenhuma tarefa ativa
                </div>
              ) : (
                <IconSelect
                  value={effectiveSelectedTaskId}
                  onChange={setSelectedTaskId}
                  options={taskSelectOptions}
                  placeholder="Selecione uma tarefa"
                  defaultTriggerIcon={ListTodo}
                />
              )}

              {selectedTask && (
                <p className="mt-2 text-xs text-gray-500 dark:text-slate-400">
                  Categoria: {selectedTask.categoriaNome || "Sem categoria"}
                </p>
              )}

              {currentSessionId && (
                <p className="mt-2 text-xs font-semibold text-emerald-600 dark:text-emerald-300">
                  Sessao ativa sincronizada automaticamente
                </p>
              )}
            </div>

            {/* Timer */}
            <PomodoroTimer
              timeLeft={timerState.timeLeft}
              totalDuration={totalDuration}
              isRunning={timerState.isRunning}
              isPaused={timerState.isPaused}
              currentType={timerState.currentType}
              onStart={() => {
                void startTimer(effectiveSelectedTaskId);
              }}
              onPause={pauseTimer}
              onResume={resumeTimer}
              onReset={resetTimer}
            />

            {error && (
              <p className="mt-4 text-center text-sm font-medium text-red-600 dark:text-red-300">
                {error}
              </p>
            )}

            {/* Sessions Counter */}
            <div className="text-center mt-8">
              <p className="text-sm text-gray-600 dark:text-slate-400">
                Sessões concluídas hoje:
                <span className="font-bold text-blue-600 ml-2">{timerState.completedSessions}</span>
              </p>
            </div>
          </motion.div>
        </div>

        {/* Right Sidebar - Stats & History */}
        <div className="w-full overflow-y-auto border-t border-gray-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900 sm:p-6 lg:w-96 lg:border-l lg:border-t-0">
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-6"
          >
            {/* Overview */}
            <div>
              <h2 className="mb-6 text-2xl font-bold text-gray-900 dark:text-slate-100">
                Visao geral
              </h2>
              <PomodoroStats />
            </div>

            {/* History */}
            <PomodoroHistory />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
