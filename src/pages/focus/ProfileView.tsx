import { motion } from "framer-motion";
import { Mail, CalendarClock, Award, TrendingUp, Target, User, AlertTriangle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useMemo, useState } from "react";
import PageHeader from "../../components/focus/PageHeader";
import { ErrorMessage, Skeleton } from "../../components/ui";
import { useAuth } from "../../auth";
import { useTasks } from "../../hooks/useTasks";
import { pomodoroService } from "../../service/pomodoro.service";
import { getApiErrorMessage } from "../../service/api";
import { TaskStatus, type PomodoroEstatisticas } from "../../types/focus.types";

function getInitials(fullName: string): string {
  const chunks = fullName.split(" ").filter(Boolean);
  if (chunks.length === 0) {
    return "U";
  }

  if (chunks.length === 1) {
    return chunks[0][0].toUpperCase();
  }

  return `${chunks[0][0]}${chunks[chunks.length - 1][0]}`.toUpperCase();
}

function clampPercentage(value: number): number {
  return Math.max(0, Math.min(100, value));
}

export default function ProfileView() {
  const navigate = useNavigate();
  const { user, logout, hasPermission, hasAnyRole } = useAuth();
  const {
    tasks,
    loading: tasksLoading,
    error: tasksError,
  } = useTasks({ detailed: false, size: 500 });
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [pomodoroStats, setPomodoroStats] = useState<PomodoroEstatisticas | null>(null);
  const [pomodoroLoading, setPomodoroLoading] = useState(true);
  const [pomodoroError, setPomodoroError] = useState<string | null>(null);

  const displayName = user?.nome ?? "Usuario";
  const displayEmail = user?.email ?? "email@nao-informado";
  const canDeleteAccount = hasPermission("account:delete");
  const canAccessAdminAuth = hasAnyRole(["ROLE_GLOBAL_ADMIN", "ROLE_ADMIN"]);
  const userRoleLabel = user?.roleNome ?? "Nao informado";
  const sessionStart = user?.iat ? new Date(user.iat * 1000) : null;

  useEffect(() => {
    async function loadPomodoroStats() {
      try {
        setPomodoroLoading(true);
        setPomodoroError(null);
        const stats = await pomodoroService.getStatistics();
        setPomodoroStats(stats);
      } catch (requestError) {
        setPomodoroError(
          getApiErrorMessage(requestError, "Nao foi possivel carregar estatisticas pomodoro."),
        );
      } finally {
        setPomodoroLoading(false);
      }
    }

    void loadPomodoroStats();
  }, []);

  const profileStats = useMemo(() => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((task) => task.status === TaskStatus.CONCLUIDO).length;
    const overdueTasks = tasks.filter((task) => task.status === TaskStatus.ATRASADO).length;

    const completionRate = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;

    const focusSessionsWeek = pomodoroStats?.sessoesConcluidasSemana ?? 0;
    const focusSessionsToday = pomodoroStats?.sessoesConcluidasHoje ?? 0;
    const focusMinutesWeek = pomodoroStats?.tempoFocoSemana ?? 0;
    const focusMinutesMonth = pomodoroStats?.tempoFocoMes ?? 0;
    const weeklyFocusVsMonthRate =
      focusMinutesMonth > 0 ? (focusMinutesWeek / focusMinutesMonth) * 100 : 0;

    return {
      totalTasks,
      completedTasks,
      overdueTasks,
      completionRate: clampPercentage(completionRate),
      focusSessionsWeek,
      focusSessionsToday,
      focusMinutesWeek,
      focusMinutesMonth,
      weeklyFocusVsMonthRate: clampPercentage(weeklyFocusVsMonthRate),
    };
  }, [pomodoroStats, tasks]);

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
      navigate("/login", { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  }

  return (
    <div className="flex h-full flex-col overflow-hidden bg-gray-50 dark:bg-slate-950">
      <PageHeader
        icon={User}
        iconBgGradient="from-blue-500 to-purple-600"
        title="Perfil"
        subtitle="Informacoes reais da sua conta e produtividade"
      />

      <div className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-4xl p-8">
          <div className="space-y-6">
            <ErrorMessage message={tasksError ?? pomodoroError} />

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="rounded-lg bg-white p-6 shadow-sm dark:bg-slate-900"
            >
              <div className="flex flex-col items-start gap-6 sm:flex-row">
                <div className="flex h-24 w-24 items-center justify-center rounded-full bg-linear-to-br from-blue-500 to-purple-600 text-3xl font-bold text-white">
                  {getInitials(displayName)}
                </div>

                <div className="flex-1">
                  <h2 className="mb-1 text-2xl font-bold text-gray-900 dark:text-slate-100">
                    {displayName}
                  </h2>
                  <div className="mb-4 flex flex-wrap items-center gap-4 text-sm text-gray-600 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Mail className="h-4 w-4" />
                      {displayEmail}
                    </span>
                    <span className="flex items-center gap-1">
                      <CalendarClock className="h-4 w-4" />
                      {sessionStart
                        ? `Sessao iniciada em ${sessionStart.toLocaleString("pt-BR")}`
                        : "Sessao sem data informada"}
                    </span>
                  </div>
                  <button
                    onClick={() => navigate("/alterar-senha")}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-white transition-colors hover:bg-blue-700 dark:bg-sky-500 dark:hover:bg-sky-400"
                  >
                    Alterar senha
                  </button>
                </div>
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="grid grid-cols-1 gap-4 md:grid-cols-3"
            >
              <div className="rounded-lg bg-white p-6 shadow-sm dark:bg-slate-900">
                <div className="mb-2 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-100">
                    <Target className="h-5 w-5 text-blue-600" />
                  </div>
                  <div>
                    {tasksLoading ? (
                      <Skeleton className="h-8 w-16" />
                    ) : (
                      <p className="text-2xl font-bold text-gray-900 dark:text-slate-100">
                        {profileStats.completedTasks}
                      </p>
                    )}
                    <p className="text-sm text-gray-600 dark:text-slate-400">Tarefas concluidas</p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-white p-6 shadow-sm dark:bg-slate-900">
                <div className="mb-2 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-purple-100">
                    <TrendingUp className="h-5 w-5 text-purple-600" />
                  </div>
                  <div>
                    {pomodoroLoading ? (
                      <Skeleton className="h-8 w-16" />
                    ) : (
                      <p className="text-2xl font-bold text-gray-900 dark:text-slate-100">
                        {profileStats.focusSessionsWeek}
                      </p>
                    )}
                    <p className="text-sm text-gray-600 dark:text-slate-400">Pomodoros na semana</p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-white p-6 shadow-sm dark:bg-slate-900">
                <div className="mb-2 flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-100">
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                  </div>
                  <div>
                    {tasksLoading ? (
                      <Skeleton className="h-8 w-16" />
                    ) : (
                      <p className="text-2xl font-bold text-gray-900 dark:text-slate-100">
                        {profileStats.overdueTasks}
                      </p>
                    )}
                    <p className="text-sm text-gray-600 dark:text-slate-400">Tarefas atrasadas</p>
                  </div>
                </div>
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="rounded-lg bg-white p-6 shadow-sm dark:bg-slate-900"
            >
              <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-slate-100">
                Produtividade real
              </h2>

              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700 dark:text-slate-200">
                      Conclusao de tarefas
                    </span>
                    <span className="text-sm text-gray-600 dark:text-slate-400">
                      {profileStats.completedTasks}/{profileStats.totalTasks || 0}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-slate-700">
                    <div
                      className="h-2 rounded-full bg-blue-600"
                      style={{ width: `${profileStats.completionRate}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700 dark:text-slate-200">
                      Pomodoros hoje
                    </span>
                    <span className="text-sm text-gray-600 dark:text-slate-400">
                      {profileStats.focusSessionsToday}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-slate-700">
                    <div
                      className="h-2 rounded-full bg-purple-600"
                      style={{
                        width: `${clampPercentage(profileStats.focusSessionsToday * 12.5)}%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-sm font-medium text-gray-700 dark:text-slate-200">
                      Foco semanal / mensal
                    </span>
                    <span className="text-sm text-gray-600 dark:text-slate-400">
                      {profileStats.focusMinutesWeek} min / {profileStats.focusMinutesMonth} min
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-gray-200 dark:bg-slate-700">
                    <div
                      className="h-2 rounded-full bg-green-600"
                      style={{ width: `${profileStats.weeklyFocusVsMonthRate}%` }}
                    />
                  </div>
                </div>
              </div>
            </motion.section>

            <motion.section
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="rounded-lg bg-white p-6 shadow-sm dark:bg-slate-900"
            >
              <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-slate-100">
                Informacoes da conta
              </h2>

              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-gray-100 py-3 dark:border-slate-700">
                  <span className="text-gray-600 dark:text-slate-400">Nome completo</span>
                  <span className="font-medium text-gray-900 dark:text-slate-100">
                    {displayName}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-gray-100 py-3 dark:border-slate-700">
                  <span className="text-gray-600 dark:text-slate-400">E-mail</span>
                  <span className="font-medium text-gray-900 dark:text-slate-100">
                    {displayEmail}
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-gray-100 py-3 dark:border-slate-700">
                  <span className="text-gray-600 dark:text-slate-400">Perfil de acesso</span>
                  <span className="rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-700 dark:bg-sky-900/40 dark:text-sky-200">
                    {userRoleLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between py-3">
                  <span className="text-gray-600 dark:text-slate-400">Sessao expira em</span>
                  <span className="font-medium text-gray-900 dark:text-slate-100">
                    {user?.exp
                      ? new Date(user.exp * 1000).toLocaleString("pt-BR")
                      : "Nao informado"}
                  </span>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap gap-3 border-t border-gray-200 pt-6 dark:border-slate-700">
                {canAccessAdminAuth && (
                  <button
                    onClick={() => navigate("/admin/auth")}
                    className="rounded-lg bg-indigo-600 px-4 py-2 text-white transition-colors hover:bg-indigo-700 dark:bg-indigo-500 dark:hover:bg-indigo-400"
                  >
                    Admin Auth
                  </button>
                )}
                {canDeleteAccount && (
                  <button className="rounded-lg px-4 py-2 text-red-600 transition-colors hover:bg-red-50 dark:text-red-300 dark:hover:bg-red-900/25">
                    Excluir conta
                  </button>
                )}
                <button
                  onClick={() => void handleLogout()}
                  disabled={isLoggingOut}
                  className="rounded-lg px-4 py-2 text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60 dark:text-red-300 dark:hover:bg-red-900/25"
                >
                  {isLoggingOut ? "Saindo..." : "Sair"}
                </button>
              </div>
            </motion.section>

            <div className="flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-slate-400">
              <Award className="h-3.5 w-3.5" />
              Dados atualizados com base em tarefas e pomodoro reais.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
