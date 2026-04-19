import { api } from './api';
import type {
  PageableResponse,
  PomodoroEstatisticas,
  PomodoroHistoricoParams,
  PomodoroSession,
  PomodoroSettings,
  StartPomodoroSessionDTO,
  FinishPomodoroSessionDTO,
  PomodoroTotalTimeResponse,
  PomodoroSessionType,
} from '../types/focus.types';
import { PomodoroSessionType as PomodoroSessionTypeValues } from '../types/focus.types';

let settings: PomodoroSettings = {
  focusDuration: 25,
  shortBreakDuration: 5,
  longBreakDuration: 15,
  sessionsUntilLongBreak: 4,
};

function normalizePomodoroSession(session: Partial<PomodoroSession>): PomodoroSession {
  return {
    id: session.id ?? '',
    tarefaId: session.tarefaId ?? '',
    duracaoMinutos: Number(session.duracaoMinutos ?? 0),
    tipoSessao: session.tipoSessao ?? PomodoroSessionTypeValues.FOCO,
    iniciadoEm: session.iniciadoEm ?? new Date().toISOString(),
    finalizadoEm: session.finalizadoEm ?? null,
    status: session.status,
    segundosRestantes:
      typeof session.segundosRestantes === 'number' ? session.segundosRestantes : null,
  };
}

function sortSessionsByStartDesc(sessions: PomodoroSession[]): PomodoroSession[] {
  return [...sessions].sort(
    (left, right) =>
      new Date(right.iniciadoEm).getTime() - new Date(left.iniciadoEm).getTime(),
  );
}

function normalizePomodoroHistory(payload: unknown): PomodoroSession[] {
  if (Array.isArray(payload)) {
    return sortSessionsByStartDesc(
      payload.map((item) => normalizePomodoroSession(item as Partial<PomodoroSession>)),
    );
  }

  const data = (payload ?? {}) as Partial<PageableResponse<unknown>>;
  const sessions = Array.isArray(data.content)
    ? data.content.map((item) => normalizePomodoroSession(item as Partial<PomodoroSession>))
    : [];

  return sortSessionsByStartDesc(sessions);
}

function normalizePomodoroStats(payload: unknown): PomodoroEstatisticas {
  const data = (payload ?? {}) as Partial<PomodoroEstatisticas> & {
    focoHoje?: number;
    focoSemana?: number;
    focoMes?: number;
  };

  return {
    sessoesConcluidasHoje: Number(data.sessoesConcluidasHoje ?? 0),
    sessoesConcluidasSemana: Number(data.sessoesConcluidasSemana ?? 0),
    sessoesConcluidasMes: Number(data.sessoesConcluidasMes ?? 0),
    tempoFocoHoje: Number(data.tempoFocoHoje ?? data.focoHoje ?? 0),
    tempoFocoSemana: Number(data.tempoFocoSemana ?? data.focoSemana ?? 0),
    tempoFocoMes: Number(data.tempoFocoMes ?? data.focoMes ?? 0),
    tempoPausaHoje: Number(data.tempoPausaHoje ?? 0),
  };
}

function normalizeSessionType(
  type: 'focus' | 'short-break' | 'long-break',
): PomodoroSessionType {
  if (type === 'short-break') {
    return PomodoroSessionTypeValues.PAUSA_CURTA;
  }

  if (type === 'long-break') {
    return PomodoroSessionTypeValues.PAUSA_LONGA;
  }

  return PomodoroSessionTypeValues.FOCO;
}

export const pomodoroService = {
  async startSession(data: StartPomodoroSessionDTO): Promise<PomodoroSession> {
    const response = await api.post('/pomodoro/iniciar', data);
    return normalizePomodoroSession(response.data as Partial<PomodoroSession>);
  },

  async finishSession(sessaoId: string): Promise<PomodoroSession> {
    const payload: FinishPomodoroSessionDTO = { sessaoId };
    const response = await api.post('/pomodoro/finalizar', payload);
    return normalizePomodoroSession(response.data as Partial<PomodoroSession>);
  },

  async cancelSession(sessaoId?: string): Promise<PomodoroSession | null> {
    const payload = sessaoId ? { sessaoId } : undefined;
    const response = await api.post('/pomodoro/cancelar', payload);

    if (!response.data) {
      return null;
    }

    return normalizePomodoroSession(response.data as Partial<PomodoroSession>);
  },

  async getActiveSession(): Promise<PomodoroSession | null> {
    try {
      const response = await api.get('/pomodoro/sessao-ativa');

      if (!response.data) {
        return null;
      }

      return normalizePomodoroSession(response.data as Partial<PomodoroSession>);
    } catch (error) {
      const statusCode = (error as { response?: { status?: number } }).response?.status;
      if (statusCode === 404) {
        return null;
      }

      throw error;
    }
  },

  async getHistory(params: PomodoroHistoricoParams = {}): Promise<PomodoroSession[]> {
    const response = await api.get('/pomodoro/historico', { params });
    return normalizePomodoroHistory(response.data);
  },

  async getStatistics(params: { dtIniDe?: string; dtIniAte?: string } = {}): Promise<PomodoroEstatisticas> {
    const response = await api.get('/pomodoro/estatisticas', { params });
    return normalizePomodoroStats(response.data);
  },

  // Compatibilidade para chamadas legadas.
  async getSessionsByUser(): Promise<PomodoroSession[]> {
    return this.getHistory();
  },

  async getTotalMinutes(params: { inicio?: string; fim?: string } = {}): Promise<PomodoroTotalTimeResponse> {
    const stats = await this.getStatistics({
      dtIniDe: params.inicio,
      dtIniAte: params.fim,
    });

    return {
      totalMinutos: stats.tempoFocoHoje,
    };
  },

  // Compatibilidade para chamadas antigas.
  async getSessions(): Promise<PomodoroSession[]> {
    return this.getHistory();
  },

  async getSessionsByDate(date: Date): Promise<PomodoroSession[]> {
    const sessions = await this.getSessions();

    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    return sessions.filter((session) => {
      const startedAt = new Date(session.iniciadoEm);
      startedAt.setHours(0, 0, 0, 0);
      return startedAt.getTime() === targetDate.getTime();
    });
  },

  async createSession(
    taskId: string,
    type: 'focus' | 'short-break' | 'long-break',
    durationInSeconds: number,
  ): Promise<PomodoroSession> {
    return this.startSession({
      tarefaId: taskId,
      duracaoMinutos: Math.max(1, Math.ceil(durationInSeconds / 60)),
      tipoSessao: normalizeSessionType(type),
    });
  },

  async completeSession(id: string): Promise<PomodoroSession> {
    return this.finishSession(id);
  },

  async interruptSession(id: string): Promise<PomodoroSession> {
    const cancelledSession = await this.cancelSession(id);
    if (!cancelledSession) {
      throw new Error('Sessao pomodoro nao encontrada para cancelamento.');
    }

    return cancelledSession;
  },

  async getSettings(): Promise<PomodoroSettings> {
    return { ...settings };
  },

  async updateSettings(newSettings: Partial<PomodoroSettings>): Promise<PomodoroSettings> {
    settings = {
      ...settings,
      ...newSettings,
    };

    return { ...settings };
  },
};
