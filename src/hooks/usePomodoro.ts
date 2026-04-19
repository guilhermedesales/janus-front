import { useState, useEffect, useRef, useCallback } from 'react';
import type { PomodoroTimerState, PomodoroSettings } from '../types/focus.types';
import { PomodoroSessionType } from '../types/focus.types';
import { pomodoroService } from '../service/pomodoro.service';
import { getApiErrorMessage } from '../service/api';

function getDurationByMode(
  mode: PomodoroTimerState['currentType'],
  settings: PomodoroSettings,
): number {
  if (mode === 'short-break') {
    return settings.shortBreakDuration * 60;
  }

  if (mode === 'long-break') {
    return settings.longBreakDuration * 60;
  }

  return settings.focusDuration * 60;
}

function toApiSessionType(mode: PomodoroTimerState['currentType']): string {
  if (mode === 'short-break') {
    return PomodoroSessionType.PAUSA_CURTA;
  }

  if (mode === 'long-break') {
    return PomodoroSessionType.PAUSA_LONGA;
  }

  return PomodoroSessionType.FOCO;
}

function toTimerModeFromSessionType(type: string): PomodoroTimerState['currentType'] {
  if (type === PomodoroSessionType.PAUSA_CURTA) {
    return 'short-break';
  }

  if (type === PomodoroSessionType.PAUSA_LONGA) {
    return 'long-break';
  }

  return 'focus';
}

function getNextModeAfterCompletion(
  currentMode: PomodoroTimerState['currentType'],
  completedFocusSessions: number,
  settings: PomodoroSettings,
): PomodoroTimerState['currentType'] {
  if (currentMode === 'focus') {
    const cycleLength = Math.max(1, settings.sessionsUntilLongBreak);
    return completedFocusSessions % cycleLength === 0 ? 'long-break' : 'short-break';
  }

  return 'focus';
}

function toIsoDateOnly(value: Date): string {
  return value.toISOString().split('T')[0];
}

function parseSessionDateTime(value: string): Date {
  const hasTimezoneInfo = /(?:[zZ]|[+-]\d{2}:\d{2})$/.test(value);
  if (hasTimezoneInfo) {
    return new Date(value);
  }

  const sanitized = value.replace(/(\.\d{3})\d+/, '$1');
  return new Date(`${sanitized}Z`);
}

export interface UsePomodoroResult {
  timerState: PomodoroTimerState;
  totalDuration: number;
  settings: PomodoroSettings;
  error: string | null;
  startTimer: (taskId?: string) => Promise<boolean>;
  pauseTimer: () => void;
  resumeTimer: () => void;
  resetTimer: () => Promise<void>;
  switchType: (type: 'focus' | 'short-break' | 'long-break') => void;
  updateSettings: (newSettings: Partial<PomodoroSettings>) => Promise<void>;
  currentSessionId: string | null;
  activeSessionTaskId: string | null;
}

export function usePomodoro(): UsePomodoroResult {
  const [settings, setSettings] = useState<PomodoroSettings>({
    focusDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    sessionsUntilLongBreak: 4,
  });

  const [timerState, setTimerState] = useState<PomodoroTimerState>({
    timeLeft: 25 * 60, // 25 minutes in seconds
    isRunning: false,
    isPaused: false,
    currentType: 'focus',
    completedSessions: 0,
  });

  const [totalDuration, setTotalDuration] = useState(25 * 60);
  const [error, setError] = useState<string | null>(null);

  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [activeSessionTaskId, setActiveSessionTaskId] = useState<string | null>(null);
  const intervalRef = useRef<number | null>(null);
  const lastSessionTaskIdRef = useRef<string | null>(null);

  const syncCompletedSessions = useCallback(async () => {
    try {
      const now = new Date();
      const todayOnly = toIsoDateOnly(now);

      const sessions = await pomodoroService.getHistory({
        dtIniDe: todayOnly,
        dtIniAte: todayOnly,
        size: 500,
      });

      const today = new Date(now);
      today.setHours(0, 0, 0, 0);

      const completedToday = sessions.filter((session) => {
        if (!session.finalizadoEm) {
          return false;
        }

        if (session.tipoSessao !== PomodoroSessionType.FOCO) {
          return false;
        }

        const startedAt = new Date(session.iniciadoEm);
        startedAt.setHours(0, 0, 0, 0);

        return startedAt.getTime() === today.getTime();
      }).length;

      setTimerState((prev) => ({
        ...prev,
        completedSessions: completedToday,
      }));
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Nao foi possivel sincronizar as sessoes pomodoro.'));
      console.error('Failed to sync pomodoro sessions:', requestError);
    }
  }, []);

  const restoreActiveSession = useCallback(async () => {
    try {
      const activeSession = await pomodoroService.getActiveSession();
      if (!activeSession || activeSession.finalizadoEm) {
        return;
      }

      const currentMode = toTimerModeFromSessionType(activeSession.tipoSessao);
      const sessionDurationInSeconds = Math.max(1, activeSession.duracaoMinutos) * 60;
      const startedAt = parseSessionDateTime(activeSession.iniciadoEm);
      const elapsedSeconds = Math.max(
        0,
        Math.floor((Date.now() - startedAt.getTime()) / 1000),
      );
      const remainingSeconds =
        typeof activeSession.segundosRestantes === 'number'
          ? Math.max(0, activeSession.segundosRestantes)
          : Math.max(0, sessionDurationInSeconds - elapsedSeconds);

      if (remainingSeconds === 0) {
        await pomodoroService.finishSession(activeSession.id);
        await syncCompletedSessions();
        return;
      }

      setCurrentSessionId(activeSession.id);
      setActiveSessionTaskId(activeSession.tarefaId || null);
      lastSessionTaskIdRef.current = activeSession.tarefaId || null;
      setTotalDuration(sessionDurationInSeconds);
      setTimerState((prev) => ({
        ...prev,
        currentType: currentMode,
        timeLeft: remainingSeconds,
        isRunning: true,
        isPaused: false,
      }));
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Nao foi possivel restaurar a sessao pomodoro ativa.'));
      console.error('Failed to restore active pomodoro session:', requestError);
    }
  }, [syncCompletedSessions]);

  const handleTimerComplete = useCallback(async () => {
    const finishedMode = timerState.currentType;
    const finishedSessionId = currentSessionId;
    const cycleTaskId = activeSessionTaskId || lastSessionTaskIdRef.current;
    const completedFocusSessions =
      finishedMode === 'focus' ? timerState.completedSessions + 1 : timerState.completedSessions;

    if (finishedMode === 'focus') {
      setTimerState((prev) => ({
        ...prev,
        completedSessions: prev.completedSessions + 1,
      }));
    }

    if (finishedSessionId) {
      try {
        await pomodoroService.finishSession(finishedSessionId);
      } catch (requestError) {
        setError(getApiErrorMessage(requestError, 'Nao foi possivel finalizar a sessao pomodoro.'));
        console.error('Failed to finish session:', requestError);
      }
    }

    const nextMode = getNextModeAfterCompletion(finishedMode, completedFocusSessions, settings);
    const nextDuration = getDurationByMode(nextMode, settings);

    setTotalDuration(nextDuration);
    setTimerState((prev) => ({
      ...prev,
      currentType: nextMode,
      timeLeft: nextDuration,
      isRunning: false,
      isPaused: false,
      completedSessions: completedFocusSessions,
    }));
    setCurrentSessionId(null);
    setActiveSessionTaskId(cycleTaskId || null);

    if (!cycleTaskId) {
      await syncCompletedSessions();
      return;
    }

    try {
      const nextSession = await pomodoroService.startSession({
        tarefaId: cycleTaskId,
        duracaoMinutos: Math.max(1, Math.ceil(nextDuration / 60)),
        tipoSessao: toApiSessionType(nextMode),
      });

      setCurrentSessionId(nextSession.id);
      setActiveSessionTaskId(cycleTaskId);
      lastSessionTaskIdRef.current = cycleTaskId;

      setTimerState((prev) => ({
        ...prev,
        currentType: nextMode,
        timeLeft: nextDuration,
        isRunning: true,
        isPaused: false,
        completedSessions: completedFocusSessions,
      }));
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Nao foi possivel iniciar o proximo ciclo pomodoro.'));
      console.error('Failed to start next pomodoro cycle:', requestError);
    }

    await syncCompletedSessions();
  }, [
    activeSessionTaskId,
    currentSessionId,
    settings,
    syncCompletedSessions,
    timerState.completedSessions,
    timerState.currentType,
  ]);

  // Load settings on mount
  useEffect(() => {
    const loadSettings = async () => {
      const loadedSettings = await pomodoroService.getSettings();
      setSettings(loadedSettings);
      const duration = getDurationByMode('focus', loadedSettings);
      setTotalDuration(duration);
      setTimerState(prev => ({
        ...prev,
        timeLeft: duration,
      }));

      await restoreActiveSession();
      await syncCompletedSessions();
    };
    void loadSettings();
  }, [restoreActiveSession, syncCompletedSessions]);

  // Timer logic
  useEffect(() => {
    if (timerState.isRunning && !timerState.isPaused) {
      intervalRef.current = window.setInterval(() => {
        setTimerState(prev => {
          if (prev.timeLeft <= 1) {
            // Timer completed
            void handleTimerComplete();
            return {
              ...prev,
              timeLeft: 0,
              isRunning: false,
              isPaused: false,
            };
          }
          return {
            ...prev,
            timeLeft: prev.timeLeft - 1,
          };
        });
      }, 1000);
    } else {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    }

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [handleTimerComplete, timerState.isPaused, timerState.isRunning]);

  const startTimer = useCallback(async (taskId?: string): Promise<boolean> => {
    setError(null);

    if (!taskId) {
      setError('Selecione uma tarefa para iniciar o pomodoro.');
      return false;
    }

    const duration = getDurationByMode(timerState.currentType, settings);

    try {
      const session = await pomodoroService.startSession({
        tarefaId: taskId,
        duracaoMinutos: Math.max(1, Math.ceil(duration / 60)),
        tipoSessao: toApiSessionType(timerState.currentType),
      });

      setCurrentSessionId(session.id);
      setActiveSessionTaskId(taskId);
      lastSessionTaskIdRef.current = taskId;
      setTotalDuration(duration);

      setTimerState((prev) => ({
        ...prev,
        isRunning: true,
        isPaused: false,
        timeLeft: duration,
      }));

      return true;
    } catch (requestError) {
      setError(getApiErrorMessage(requestError, 'Nao foi possivel iniciar a sessao pomodoro.'));
      console.error(requestError);
      return false;
    }
  }, [timerState.currentType, settings]);

  const pauseTimer = useCallback(() => {
    setTimerState(prev => ({
      ...prev,
      isPaused: true,
    }));
  }, []);

  const resumeTimer = useCallback(() => {
    setTimerState(prev => ({
      ...prev,
      isPaused: false,
    }));
  }, []);

  const resetTimer = useCallback(async () => {
    if (currentSessionId) {
      try {
        await pomodoroService.cancelSession(currentSessionId);
      } catch (requestError) {
        setError(getApiErrorMessage(requestError, 'Nao foi possivel cancelar a sessao ativa.'));
        console.error('Failed to cancel active session on reset:', requestError);
      }

      setCurrentSessionId(null);
      setActiveSessionTaskId(null);
      await syncCompletedSessions();
    }

    const duration = getDurationByMode(timerState.currentType, settings);
    setTotalDuration(duration);

    setTimerState(prev => ({
      ...prev,
      timeLeft: duration,
      isRunning: false,
      isPaused: false,
    }));
  }, [currentSessionId, settings, syncCompletedSessions, timerState.currentType]);

  const switchType = useCallback((type: 'focus' | 'short-break' | 'long-break') => {
    if (currentSessionId) {
      void pomodoroService.cancelSession(currentSessionId).catch((requestError) => {
        console.error('Nao foi possivel cancelar a sessao ativa ao trocar o tipo.', requestError);
      });
    }

    const duration = getDurationByMode(type, settings);
    setTotalDuration(duration);

    setTimerState(prev => ({
      ...prev,
      currentType: type,
      timeLeft: duration,
      isRunning: false,
      isPaused: false,
    }));
    setCurrentSessionId(null);
    setActiveSessionTaskId(null);
    setError(null);
  }, [currentSessionId, settings]);

  const updateSettings = async (newSettings: Partial<PomodoroSettings>) => {
    const updated = await pomodoroService.updateSettings(newSettings);
    setSettings(updated);
    
    // Update timer if not running
    if (!timerState.isRunning) {
      const duration = getDurationByMode(timerState.currentType, updated);
      setTotalDuration(duration);
      
      setTimerState(prev => ({
        ...prev,
        timeLeft: duration,
      }));
    }
  };

  return {
    timerState,
    totalDuration,
    settings,
    error,
    startTimer,
    pauseTimer,
    resumeTimer,
    resetTimer,
    switchType,
    updateSettings,
    currentSessionId,
    activeSessionTaskId,
  };
}
