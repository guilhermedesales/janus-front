import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Pause, Play, Timer, X } from "lucide-react";
import type { FocusView } from "../../types/focus.types";
import FocusSidebar from "../../components/focus/FocusSidebar";
import { usePomodoro } from "../../hooks/usePomodoro";
import {
  DashboardView,
  TasksView,
  PomodoroView,
  EisenhowerView,
  CalendarView,
  SettingsView,
  ProfileView,
} from "./index";

const VALID_VIEWS: FocusView[] = [
  "tasks",
  "dashboard",
  "pomodoro",
  "eisenhower",
  "calendar",
  "settings",
  "profile",
];

function isFocusView(value: string): value is FocusView {
  return VALID_VIEWS.includes(value as FocusView);
}

function formatMiniTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

function getModeLabel(mode: "focus" | "short-break" | "long-break"): string {
  if (mode === "short-break") {
    return "Pausa curta";
  }

  if (mode === "long-break") {
    return "Pausa longa";
  }

  return "Foco";
}

export default function FocusPage() {
  const navigate = useNavigate();
  const { view } = useParams<{ view?: string }>();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [showLeavePomodoroPrompt, setShowLeavePomodoroPrompt] = useState(false);
  const [pendingView, setPendingView] = useState<FocusView | null>(null);
  const pomodoro = usePomodoro();

  const currentView = useMemo<FocusView>(() => {
    if (view && isFocusView(view)) {
      return view;
    }

    return "tasks";
  }, [view]);

  const shouldShowMiniPomodoro =
    currentView !== "pomodoro" && pomodoro.timerState.isRunning && pomodoro.currentSessionId;

  useEffect(() => {
    if (!view || !isFocusView(view)) {
      navigate("/focus/tasks", { replace: true });
    }
  }, [navigate, view]);

  const handleViewChange = (nextView: FocusView) => {
    if (nextView === currentView) {
      return;
    }

    const isLeavingPomodoroWithActiveTimer =
      currentView === "pomodoro" &&
      nextView !== "pomodoro" &&
      pomodoro.timerState.isRunning &&
      !pomodoro.timerState.isPaused;

    if (isLeavingPomodoroWithActiveTimer) {
      setPendingView(nextView);
      setShowLeavePomodoroPrompt(true);
      return;
    }

    navigate(`/focus/${nextView}`);
  };

  const handleContinueWithMiniPomodoro = () => {
    if (pendingView) {
      navigate(`/focus/${pendingView}`);
    }

    setPendingView(null);
    setShowLeavePomodoroPrompt(false);
  };

  const handlePauseAndLeavePomodoro = () => {
    pomodoro.pauseTimer();

    if (pendingView) {
      navigate(`/focus/${pendingView}`);
    }

    setPendingView(null);
    setShowLeavePomodoroPrompt(false);
  };

  const handleCancelLeavePomodoro = () => {
    setPendingView(null);
    setShowLeavePomodoroPrompt(false);
  };

  const renderView = () => {
    switch (currentView) {
      case "dashboard":
        return <DashboardView />;
      case "tasks":
        return <TasksView />;
      case "pomodoro":
        return <PomodoroView pomodoro={pomodoro} />;
      case "eisenhower":
        return <EisenhowerView />;
      case "calendar":
        return <CalendarView />;
      case "settings":
        return <SettingsView />;
      case "profile":
        return <ProfileView />;
      default:
        return <TasksView />;
    }
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-gray-50 dark:bg-slate-950">
      <FocusSidebar
        currentView={currentView}
        onViewChange={handleViewChange}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
      />

      <main className="relative flex-1 overflow-hidden">{renderView()}</main>

      <AnimatePresence>
        {shouldShowMiniPomodoro && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 16, scale: 0.96 }}
            className="fixed bottom-4 right-4 z-30 w-[min(92vw,340px)] rounded-2xl border border-gray-200 bg-white/95 p-3 shadow-xl backdrop-blur dark:border-slate-700 dark:bg-slate-900/95"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                  Pomodoro ativo
                </p>
                <p className="truncate text-sm font-semibold text-gray-800 dark:text-slate-100">
                  {getModeLabel(pomodoro.timerState.currentType)}
                </p>
              </div>

              <div className="font-mono text-2xl font-bold text-gray-900 dark:text-slate-100">
                {formatMiniTime(pomodoro.timerState.timeLeft)}
              </div>
            </div>

            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate("/focus/pomodoro")}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
              >
                <Timer className="h-4 w-4" />
                Abrir
              </button>

              {pomodoro.timerState.isPaused ? (
                <button
                  type="button"
                  onClick={pomodoro.resumeTimer}
                  className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Play className="h-4 w-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pomodoro.pauseTimer}
                  className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Pause className="h-4 w-4" />
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showLeavePomodoroPrompt && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
            onClick={handleCancelLeavePomodoro}
          >
            <motion.div
              initial={{ y: 16, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 16, opacity: 0, scale: 0.98 }}
              className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-gray-900 dark:text-slate-100">
                  Pomodoro em andamento
                </h3>
                <button
                  type="button"
                  onClick={handleCancelLeavePomodoro}
                  className="rounded-lg p-1 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="text-sm text-gray-600 dark:text-slate-300">
                Deseja continuar com mini pomodoro ativo ao sair da tela ou pausar agora?
              </p>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={handleContinueWithMiniPomodoro}
                  className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                >
                  Continuar mini pomodoro
                </button>
                <button
                  type="button"
                  onClick={handlePauseAndLeavePomodoro}
                  className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Pausar e sair
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
