import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, TrendingUp } from "lucide-react";
import { pomodoroService } from "../../../service/pomodoro.service";
import { getApiErrorMessage } from "../../../service/api";

export default function PomodoroStats() {
  const [stats, setStats] = useState({
    completedSessions: 0,
    totalFocusTime: 0,
    totalBreakTime: 0,
    focusWeekTime: 0,
  });
  const [error, setError] = useState<string | null>(null);

  const loadStats = useCallback(async () => {
    try {
      setError(null);

      const pomodoroStats = await pomodoroService.getStatistics();

      setStats({
        completedSessions: pomodoroStats.sessoesConcluidasHoje,
        totalFocusTime: pomodoroStats.tempoFocoHoje,
        totalBreakTime: pomodoroStats.tempoPausaHoje,
        focusWeekTime: pomodoroStats.tempoFocoSemana,
      });
    } catch (requestError) {
      setError(
        getApiErrorMessage(requestError, "Nao foi possivel carregar os indicadores pomodoro."),
      );
      console.error("Failed to load stats:", requestError);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadStats();
  }, [loadStats]);

  return (
    <>
      <div className="mb-6 grid grid-cols-2 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded-lg border border-blue-200 bg-linear-to-br from-blue-50 to-blue-100 p-4 dark:border-blue-700/40 dark:from-blue-900/20 dark:to-blue-950/30"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-blue-500 rounded-lg flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-3xl font-bold text-blue-900 dark:text-blue-200">
                {stats.completedSessions}
              </p>
              <p className="text-sm text-blue-700 dark:text-blue-300">Sessoes de hoje</p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="rounded-lg border border-purple-200 bg-linear-to-br from-purple-50 to-purple-100 p-4 dark:border-purple-700/40 dark:from-purple-900/20 dark:to-purple-950/30"
        >
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-purple-500 rounded-lg flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-white" />
            </div>
            <div>
              <p className="text-3xl font-bold text-purple-900 dark:text-purple-200">
                {Math.round(stats.totalFocusTime)}
                <span className="text-lg">m</span>
              </p>
              <p className="text-sm text-purple-700 dark:text-purple-300">Foco hoje</p>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="mb-6 rounded-lg border border-emerald-200 bg-linear-to-br from-emerald-50 to-emerald-100 p-4 dark:border-emerald-700/40 dark:from-emerald-900/20 dark:to-emerald-950/30">
        <p className="text-sm text-emerald-700 dark:text-emerald-300">Foco acumulado na semana</p>
        <p className="mt-1 text-2xl font-bold text-emerald-900 dark:text-emerald-100">
          {Math.round(stats.focusWeekTime)}m
        </p>
      </div>

      {error && (
        <p className="mb-6 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700 dark:border-red-700/50 dark:bg-red-900/30 dark:text-red-200">
          {error}
        </p>
      )}
    </>
  );
}
