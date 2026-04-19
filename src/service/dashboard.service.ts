import { api } from './api';
import type {
  DashboardFiltroParams,
  DashboardGraficos,
  DashboardKpiIndicador,
  DashboardPontoGrafico,
  DashboardResumo,
  DashboardTendencia,
} from '../types/focus.types';
import { DashboardTendencia as DashboardTendenciaValues, PeriodoFiltro } from '../types/focus.types';

const ZERO_KPI: DashboardKpiIndicador = {
  valorAtual: 0,
  percentualDiferenca: 0,
  tendencia: DashboardTendenciaValues.IGUAL,
};

function normalizeTendencia(value: unknown): DashboardTendencia {
  if (value === DashboardTendenciaValues.ALTA) {
    return DashboardTendenciaValues.ALTA;
  }

  if (value === DashboardTendenciaValues.BAIXA) {
    return DashboardTendenciaValues.BAIXA;
  }

  return DashboardTendenciaValues.IGUAL;
}

function normalizeKpi(value: unknown): DashboardKpiIndicador {
  if (!value || typeof value !== 'object') {
    return { ...ZERO_KPI };
  }

  const payload = value as Partial<DashboardKpiIndicador>;

  return {
    valorAtual: Number(payload.valorAtual ?? 0),
    percentualDiferenca: Number(payload.percentualDiferenca ?? 0),
    tendencia: normalizeTendencia(payload.tendencia),
  };
}

function mapLegacyMetricToKpi(currentValue: unknown): DashboardKpiIndicador {
  return {
    valorAtual: Number(currentValue ?? 0),
    percentualDiferenca: 0,
    tendencia: DashboardTendenciaValues.IGUAL,
  };
}

function normalizeResumo(payload: unknown): DashboardResumo {
  const data = (payload ?? {}) as Partial<DashboardResumo>;

  return {
    tarefasHoje: data.tarefasHoje
      ? normalizeKpi(data.tarefasHoje)
      : mapLegacyMetricToKpi(data.paraHoje),
    tarefasAtrasadas: data.tarefasAtrasadas
      ? normalizeKpi(data.tarefasAtrasadas)
      : mapLegacyMetricToKpi(data.atrasadas),
    tarefasConcluidas: data.tarefasConcluidas
      ? normalizeKpi(data.tarefasConcluidas)
      : mapLegacyMetricToKpi(data.concluidas),
    tarefasTotais: data.tarefasTotais
      ? normalizeKpi(data.tarefasTotais)
      : mapLegacyMetricToKpi(data.total),
    tempoFocoHoje: data.tempoFocoHoje ? normalizeKpi(data.tempoFocoHoje) : { ...ZERO_KPI },
    tempoFocoSemana: data.tempoFocoSemana ? normalizeKpi(data.tempoFocoSemana) : { ...ZERO_KPI },
    tempoFocoMes: data.tempoFocoMes ? normalizeKpi(data.tempoFocoMes) : { ...ZERO_KPI },
    porCategoria: data.porCategoria,
    total: typeof data.total === 'number' ? data.total : undefined,
    atrasadas: typeof data.atrasadas === 'number' ? data.atrasadas : undefined,
    paraHoje: typeof data.paraHoje === 'number' ? data.paraHoje : undefined,
    concluidas: typeof data.concluidas === 'number' ? data.concluidas : undefined,
  };
}

function normalizeChartSeries(value: unknown): DashboardPontoGrafico[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item, index) => {
    const point = item as { label?: string; nome?: string; dia?: string; valor?: number; total?: number };

    return {
      label: point.label ?? point.nome ?? point.dia ?? `Item ${index + 1}`,
      valor: Number(point.valor ?? point.total ?? 0),
    };
  });
}

function normalizeGraficos(payload: unknown): DashboardGraficos {
  const data = (payload ?? {}) as Partial<DashboardGraficos> & {
    tarefasPorDia?: unknown;
    tarefasConcluidas?: unknown;
    tempoFoco?: unknown;
    produtividadeSemanal?: unknown;
  };

  return {
    tarefasPorDia: normalizeChartSeries(data.tarefasPorDia),
    tarefasConcluidas: normalizeChartSeries(data.tarefasConcluidas),
    tempoFoco: normalizeChartSeries(data.tempoFoco),
    produtividadeSemanal: normalizeChartSeries(data.produtividadeSemanal),
  };
}

function buildDashboardParams(params: DashboardFiltroParams): Record<string, string> {
  return {
    periodo: params.periodo,
    ...(params.dataInicio ? { dataInicio: params.dataInicio } : {}),
    ...(params.dataFim ? { dataFim: params.dataFim } : {}),
  };
}

async function getWithFallback<T>(
  endpoints: string[],
  params: Record<string, string>,
  normalizer: (payload: unknown) => T,
): Promise<T> {
  for (let index = 0; index < endpoints.length; index += 1) {
    const endpoint = endpoints[index];

    try {
      const response = await api.get(endpoint, { params });
      return normalizer(response.data);
    } catch (error) {
      const statusCode = (error as { response?: { status?: number } }).response?.status;
      const isLastAttempt = index === endpoints.length - 1;

      if (isLastAttempt || statusCode !== 404) {
        throw error;
      }
    }
  }

  return normalizer(undefined);
}

export const dashboardService = {
  async getResumo(params: DashboardFiltroParams = { periodo: PeriodoFiltro.HOJE }): Promise<DashboardResumo> {
    return getWithFallback(
      ['/dashboard/resumo', '/dash/resumo'],
      buildDashboardParams(params),
      normalizeResumo,
    );
  },

  async getGraficos(
    params: DashboardFiltroParams = { periodo: PeriodoFiltro.HOJE },
  ): Promise<DashboardGraficos> {
    return getWithFallback(
      ['/dashboard/graficos'],
      buildDashboardParams(params),
      normalizeGraficos,
    );
  },
};
