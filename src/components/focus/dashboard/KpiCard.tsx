import { TrendingDown, TrendingUp, Minus } from "lucide-react";
import type { DashboardKpiIndicador, DashboardTendencia } from "../../../types/focus.types";

interface KpiCardProps {
  titulo: string;
  indicador: DashboardKpiIndicador;
  sufixo?: string;
}

function trendStyles(tendencia: DashboardTendencia) {
  if (tendencia === "ALTA") {
    return {
      label: "Alta",
      icon: TrendingUp,
      className:
        "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-700/60 dark:bg-emerald-900/30 dark:text-emerald-200",
    };
  }

  if (tendencia === "BAIXA") {
    return {
      label: "Baixa",
      icon: TrendingDown,
      className:
        "border-red-200 bg-red-50 text-red-700 dark:border-red-700/60 dark:bg-red-900/30 dark:text-red-200",
    };
  }

  return {
    label: "Igual",
    icon: Minus,
    className:
      "border-gray-200 bg-gray-50 text-gray-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
  };
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat("pt-BR").format(value);
}

export default function KpiCard({ titulo, indicador, sufixo = "" }: KpiCardProps) {
  const trend = trendStyles(indicador.tendencia);
  const TrendIcon = trend.icon;
  const percentual = `${indicador.percentualDiferenca > 0 ? "+" : ""}${indicador.percentualDiferenca.toFixed(1)}%`;

  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <p className="text-sm font-semibold text-gray-500 dark:text-slate-400">{titulo}</p>

      <div className="mt-2 flex items-end justify-between gap-3">
        <p className="text-3xl font-bold text-gray-900 dark:text-slate-100">
          {formatNumber(indicador.valorAtual)}
          {sufixo && <span className="ml-1 text-lg font-semibold">{sufixo}</span>}
        </p>

        <span
          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${trend.className}`}
        >
          <TrendIcon className="h-3.5 w-3.5" />
          {trend.label}
        </span>
      </div>

      <p className="mt-2 text-xs font-medium text-gray-500 dark:text-slate-400">
        Variacao:{" "}
        <span className="font-semibold text-gray-700 dark:text-slate-200">{percentual}</span>
      </p>
    </article>
  );
}
