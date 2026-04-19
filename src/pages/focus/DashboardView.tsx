import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { BarChart3, CalendarRange, RefreshCcw } from "lucide-react";
import PageHeader from "../../components/focus/PageHeader";
import { ErrorMessage, Skeleton } from "../../components/ui";
import { KpiCard, ResponsiveBarChart } from "../../components/focus/dashboard";
import { useDashboard } from "../../hooks/useDashboard";
import { PeriodoFiltro } from "../../types/focus.types";

const PERIOD_OPTIONS: Array<{ value: PeriodoFiltro; label: string }> = [
  { value: PeriodoFiltro.HOJE, label: "Hoje" },
  { value: PeriodoFiltro.ONTEM, label: "Ontem" },
  { value: PeriodoFiltro.SEMANA, label: "Semana" },
  { value: PeriodoFiltro.SEMANA_PASSADA, label: "Semana passada" },
  { value: PeriodoFiltro.MES, label: "Mes" },
  { value: PeriodoFiltro.MES_PASSADO, label: "Mes passado" },
  { value: PeriodoFiltro.PERSONALIZADO, label: "Personalizado" },
];

function toDateInputValue(value: Date): string {
  return value.toISOString().split("T")[0];
}

export default function DashboardView() {
  const [periodo, setPeriodo] = useState<PeriodoFiltro>(PeriodoFiltro.SEMANA);
  const [dataInicio, setDataInicio] = useState(toDateInputValue(new Date()));
  const [dataFim, setDataFim] = useState(toDateInputValue(new Date()));

  const dashboardFilters = useMemo(() => {
    if (periodo === PeriodoFiltro.PERSONALIZADO) {
      return {
        periodo,
        dataInicio,
        dataFim,
      };
    }

    return {
      periodo,
      dataInicio: undefined,
      dataFim: undefined,
    };
  }, [dataFim, dataInicio, periodo]);

  const { resumo, graficos, loading, error, refetch } = useDashboard(dashboardFilters);

  const kpiCards = useMemo(
    () => [
      { id: "tarefas-hoje", titulo: "Tarefas hoje", indicador: resumo.tarefasHoje },
      { id: "tarefas-atrasadas", titulo: "Tarefas atrasadas", indicador: resumo.tarefasAtrasadas },
      {
        id: "tarefas-concluidas",
        titulo: "Tarefas concluidas",
        indicador: resumo.tarefasConcluidas,
      },
      { id: "tarefas-totais", titulo: "Tarefas totais", indicador: resumo.tarefasTotais },
      { id: "foco-hoje", titulo: "Foco hoje", indicador: resumo.tempoFocoHoje, sufixo: "min" },
      {
        id: "foco-semana",
        titulo: "Foco semana",
        indicador: resumo.tempoFocoSemana,
        sufixo: "min",
      },
      { id: "foco-mes", titulo: "Foco mes", indicador: resumo.tempoFocoMes, sufixo: "min" },
    ],
    [
      resumo.tarefasHoje,
      resumo.tarefasAtrasadas,
      resumo.tarefasConcluidas,
      resumo.tarefasTotais,
      resumo.tempoFocoHoje,
      resumo.tempoFocoSemana,
      resumo.tempoFocoMes,
    ],
  );

  const carouselCards = useMemo(() => [...kpiCards, ...kpiCards], [kpiCards]);

  return (
    <div className="flex h-full flex-col overflow-hidden bg-linear-to-br from-gray-50 to-cyan-50 dark:from-slate-950 dark:to-slate-900">
      <PageHeader
        icon={BarChart3}
        iconBgGradient="from-cyan-500 to-blue-600"
        title="Dashboard"
        subtitle="KPIs e tendencias de produtividade"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-medium text-gray-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200">
            <CalendarRange className="h-4 w-4" />
            <select
              value={periodo}
              onChange={(event) => setPeriodo(event.target.value as PeriodoFiltro)}
              className="border-none bg-transparent text-sm outline-none"
            >
              {PERIOD_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => {
              void refetch();
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCcw className="h-4 w-4" />
            Atualizar
          </button>
        </div>
      </PageHeader>

      <div className="flex-1 overflow-y-auto p-4 md:p-6 janus-scrollbar">
        <div className="mx-auto w-full max-w-7xl space-y-4">
          <ErrorMessage message={error} />

          {periodo === PeriodoFiltro.PERSONALIZADO && (
            <section className="grid gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm md:grid-cols-2 dark:border-slate-700 dark:bg-slate-900">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                  Data inicio
                </label>
                <input
                  type="date"
                  value={dataInicio}
                  onChange={(event) => setDataInicio(event.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                  Data fim
                </label>
                <input
                  type="date"
                  value={dataFim}
                  onChange={(event) => setDataFim(event.target.value)}
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </section>
          )}

          {loading ? (
            <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
              {Array.from({ length: 8 }).map((_, index) => (
                <div
                  key={`kpi-skeleton-${index}`}
                  className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-slate-700 dark:bg-slate-900"
                >
                  <Skeleton className="mb-3 h-3 w-24" />
                  <Skeleton className="h-8 w-20" />
                </div>
              ))}
            </section>
          ) : (
            <section className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white px-2 py-3 shadow-sm dark:border-slate-700 dark:bg-slate-900">
              <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-10 bg-linear-to-r from-white to-transparent dark:from-slate-900" />
              <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-10 bg-linear-to-l from-white to-transparent dark:from-slate-900" />

              <motion.div
                className="flex gap-3"
                animate={{ x: ["0%", "-50%"] }}
                transition={{ duration: 28, ease: "linear", repeat: Infinity }}
              >
                {carouselCards.map((card, index) => (
                  <div key={`${card.id}-${index}`} className="w-62.5 shrink-0">
                    <KpiCard titulo={card.titulo} indicador={card.indicador} sufixo={card.sufixo} />
                  </div>
                ))}
              </motion.div>
            </section>
          )}

          <section className="grid gap-4 xl:grid-cols-2">
            <ResponsiveBarChart
              titulo="Tarefas por dia"
              dados={graficos.tarefasPorDia}
              cor="#2563EB"
            />
            <ResponsiveBarChart
              titulo="Tarefas concluidas"
              dados={graficos.tarefasConcluidas}
              cor="#16A34A"
            />
            <ResponsiveBarChart titulo="Tempo de foco" dados={graficos.tempoFoco} cor="#D97706" />
            <ResponsiveBarChart
              titulo="Produtividade semanal"
              dados={graficos.produtividadeSemanal}
              cor="#7C3AED"
            />
          </section>
        </div>
      </div>
    </div>
  );
}
