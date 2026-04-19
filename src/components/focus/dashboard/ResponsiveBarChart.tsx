import type { DashboardPontoGrafico } from "../../../types/focus.types";

interface ResponsiveBarChartProps {
  titulo: string;
  dados: DashboardPontoGrafico[];
  cor: string;
}

export default function ResponsiveBarChart({ titulo, dados, cor }: ResponsiveBarChartProps) {
  const maxValue = Math.max(...dados.map((item) => item.valor), 1);

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
        {titulo}
      </h3>

      {dados.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-gray-300 px-4 py-8 text-center text-sm text-gray-500 dark:border-slate-700 dark:text-slate-400">
          Sem dados para o periodo selecionado.
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <div className="flex min-w-130 items-end gap-3 pb-2">
            {dados.map((item) => {
              const percent = Math.max(4, Math.round((item.valor / maxValue) * 100));

              return (
                <div
                  key={`${titulo}-${item.label}`}
                  className="flex flex-1 min-w-17.5 flex-col items-center gap-2"
                >
                  <span className="text-xs font-semibold text-gray-600 dark:text-slate-300">
                    {new Intl.NumberFormat("pt-BR").format(item.valor)}
                  </span>

                  <div className="relative h-36 w-full rounded-lg bg-gray-100 dark:bg-slate-800">
                    <div
                      className="absolute bottom-0 left-0 right-0 rounded-lg transition-all duration-300"
                      style={{
                        height: `${percent}%`,
                        backgroundColor: cor,
                      }}
                    />
                  </div>

                  <span className="truncate text-xs text-gray-500 dark:text-slate-400">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
