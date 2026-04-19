import { useCallback, useEffect, useState } from 'react';
import { getApiErrorMessage } from '../service/api';
import { dashboardService } from '../service/dashboard.service';
import type {
  DashboardFiltroParams,
  DashboardGraficos,
  DashboardResumo,
  DashboardTendencia,
  PeriodoFiltro,
} from '../types/focus.types';
import { DashboardTendencia as DashboardTendenciaValues } from '../types/focus.types';

interface UseDashboardOptions {
  periodo?: PeriodoFiltro;
  dataInicio?: string;
  dataFim?: string;
  enabled?: boolean;
}

const DEFAULT_KPI = {
  valorAtual: 0,
  percentualDiferenca: 0,
  tendencia: DashboardTendenciaValues.IGUAL as DashboardTendencia,
};

const DEFAULT_RESUMO: DashboardResumo = {
  tarefasHoje: { ...DEFAULT_KPI },
  tarefasAtrasadas: { ...DEFAULT_KPI },
  tarefasConcluidas: { ...DEFAULT_KPI },
  tarefasTotais: { ...DEFAULT_KPI },
  tempoFocoHoje: { ...DEFAULT_KPI },
  tempoFocoSemana: { ...DEFAULT_KPI },
  tempoFocoMes: { ...DEFAULT_KPI },
};

const DEFAULT_GRAFICOS: DashboardGraficos = {
  tarefasPorDia: [],
  tarefasConcluidas: [],
  tempoFoco: [],
  produtividadeSemanal: [],
};

export function useDashboard(options: UseDashboardOptions) {
  const { periodo, dataInicio, dataFim, enabled = true } = options;

  const [resumo, setResumo] = useState<DashboardResumo>(DEFAULT_RESUMO);
  const [graficos, setGraficos] = useState<DashboardGraficos>(DEFAULT_GRAFICOS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    if (!enabled || !periodo) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const params: DashboardFiltroParams = {
        periodo,
        dataInicio,
        dataFim,
      };

      const [resumoData, graficosData] = await Promise.all([
        dashboardService.getResumo(params),
        dashboardService.getGraficos(params),
      ]);

      setResumo(resumoData);
      setGraficos(graficosData);
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Nao foi possivel carregar o dashboard.'));
      console.error('Erro ao carregar dashboard:', requestError);
    } finally {
      setLoading(false);
    }
  }, [dataFim, dataInicio, enabled, periodo]);

  useEffect(() => {
    void fetchDashboard();
  }, [fetchDashboard]);

  return {
    resumo,
    graficos,
    loading,
    error,
    refetch: fetchDashboard,
  };
}
