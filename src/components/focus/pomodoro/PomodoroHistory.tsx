import { useCallback, useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Clock, CheckCircle } from "lucide-react";
import { pomodoroService } from "../../../service/pomodoro.service";
import type { PomodoroSession } from "../../../types/focus.types";
import { PomodoroSessionType } from "../../../types/focus.types";
import { useTasks } from "../../../hooks/useTasks";
import { getApiErrorMessage } from "../../../service/api";

const UTC_PLUS_THREE_OFFSET_MS = 3 * 60 * 60 * 1000;

function toUtcPlusThreeDate(value: string): Date {
  return new Date(new Date(value).getTime() + UTC_PLUS_THREE_OFFSET_MS);
}

export default function PomodoroHistory() {
  const { tasks } = useTasks({ detailed: false, size: 200 });

  const [sessions, setSessions] = useState<PomodoroSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const taskTitleById = useMemo(() => {
    return new Map(tasks.map((task) => [task.id, task.titulo]));
  }, [tasks]);

  const loadSessions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await pomodoroService.getHistory({ size: 50 });
      // Show only the 10 most recent sessions
      setSessions(data.slice(0, 10));
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, "Nao foi possivel carregar o historico pomodoro."));
      console.error("Failed to load sessions:", requestError);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const formatTime = (dateValue: string): string => {
    const d = toUtcPlusThreeDate(dateValue);
    return d.toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatDuration = (minutes: number): string => {
    return `${Math.max(0, Math.round(minutes))}m`;
  };

  const formatDate = (dateValue: string): string => {
    const d = toUtcPlusThreeDate(dateValue);
    const today = new Date(Date.now() + UTC_PLUS_THREE_OFFSET_MS);
    today.setHours(0, 0, 0, 0);

    const sessionDate = new Date(d);
    sessionDate.setHours(0, 0, 0, 0);

    if (sessionDate.getTime() === today.getTime()) {
      return "Hoje";
    }

    return d.toLocaleDateString("pt-BR", { month: "short", day: "numeric" });
  };

  if (loading) {
    return (
      <div className="rounded-lg bg-white p-6 shadow-sm dark:bg-slate-900">
        <h3 className="mb-4 font-semibold text-gray-900 dark:text-slate-100">Historico de foco</h3>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="animate-pulse">
              <div className="h-16 rounded-lg bg-gray-100 dark:bg-slate-800"></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const groupedSessions: Record<string, PomodoroSession[]> = {};
  sessions.forEach((session) => {
    const date = formatDate(session.iniciadoEm);
    if (!groupedSessions[date]) {
      groupedSessions[date] = [];
    }
    groupedSessions[date].push(session);
  });

  return (
    <div className="rounded-lg bg-white p-6 shadow-sm dark:bg-slate-900">
      <h3 className="mb-4 font-semibold text-gray-900 dark:text-slate-100">Historico de foco</h3>

      {error && (
        <p className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-700/50 dark:bg-red-900/30 dark:text-red-200">
          {error}
        </p>
      )}

      {sessions.length === 0 ? (
        <div className="py-8 text-center text-gray-500 dark:text-slate-400">
          <Clock className="w-12 h-12 mx-auto mb-2 opacity-50" />
          <p className="text-sm">Nenhuma sessao registrada ainda</p>
        </div>
      ) : (
        <div className="space-y-4">
          {Object.entries(groupedSessions).map(([date, dateSessions]) => (
            <div key={date}>
              <p className="mb-2 text-xs font-medium text-gray-500 dark:text-slate-400">{date}</p>
              <div className="space-y-2">
                {dateSessions.map((session) => (
                  <motion.div
                    key={session.id}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="flex items-center gap-3 rounded-lg bg-gray-50 p-3 transition-colors hover:bg-gray-100 dark:bg-slate-800 dark:hover:bg-slate-700"
                  >
                    <div
                      className={`
                      w-10 h-10 rounded-lg flex items-center justify-center shrink-0
                      ${session.tipoSessao === PomodoroSessionType.FOCO ? "bg-blue-100" : "bg-green-100"}
                    `}
                    >
                      <CheckCircle
                        className={`w-5 h-5 ${
                          session.tipoSessao === PomodoroSessionType.FOCO
                            ? "text-blue-600"
                            : "text-green-600"
                        }`}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <p className="truncate text-sm font-medium text-gray-900 dark:text-slate-100">
                        {taskTitleById.get(session.tarefaId) ||
                          `Tarefa ${session.tarefaId.slice(0, 8)}`}
                      </p>
                      <div className="flex items-center gap-2 text-xs text-gray-500 dark:text-slate-400">
                        <span>{formatTime(session.iniciadoEm)}</span>
                        {session.finalizadoEm && (
                          <>
                            <span>-</span>
                            <span>{formatTime(session.finalizadoEm)}</span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`
                        text-sm font-semibold
                        ${
                          session.tipoSessao === PomodoroSessionType.FOCO
                            ? "text-blue-600 dark:text-blue-300"
                            : "text-green-600 dark:text-emerald-300"
                        }
                      `}
                      >
                        {formatDuration(session.duracaoMinutos)}
                      </p>
                      <p className="text-xs capitalize text-gray-500 dark:text-slate-400">
                        {session.tipoSessao.toLowerCase().replace("_", " ")}
                      </p>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {sessions.length > 0 && (
        <button
          onClick={loadSessions}
          className="mt-4 w-full text-sm font-medium text-blue-600 hover:text-blue-700 dark:text-sky-300 dark:hover:text-sky-200"
        >
          Atualizar historico
        </button>
      )}
    </div>
  );
}
