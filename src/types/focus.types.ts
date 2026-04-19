export interface PageableSortMetadata {
  sorted: boolean;
  empty: boolean;
  unsorted: boolean;
}

export interface PageableMetadata {
  pageNumber: number;
  pageSize: number;
  sort: PageableSortMetadata;
  offset: number;
  paged: boolean;
  unpaged: boolean;
}

export interface PageableResponse<T> {
  content: T[];
  pageable?: PageableMetadata;
  last: boolean;
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  sort?: PageableSortMetadata;
  numberOfElements: number;
  first: boolean;
  empty: boolean;
}

export type SortDirection = "asc" | "desc";

export const TaskSortField = {
  TITULO: "titulo",
  PRIORIDADE: "prioridade",
  STATUS: "status",
  MATRIZ: "matriz",
} as const;

export type TaskSortField = typeof TaskSortField[keyof typeof TaskSortField];

export interface TaskSortRule {
  field: TaskSortField;
  direction: SortDirection;
}

export const TaskStatus = {
  ATRASADO: 'ATRASADO',
  EM_ANDAMENTO: 'EM_ANDAMENTO',
  CONCLUIDO: 'CONCLUIDO',
} as const;

export type TaskStatus = typeof TaskStatus[keyof typeof TaskStatus];

export const TaskPriority = {
  BAIXA: 'BAIXA',
  MEDIA: 'MEDIA',
  ALTA: 'ALTA',
  URGENTE: 'URGENTE',
} as const;

export type TaskPriority = typeof TaskPriority[keyof typeof TaskPriority];

export const TipoItem = {
  TAREFA: 'TAREFA',
  LEMBRETE: 'LEMBRETE',
  EVENTO: 'EVENTO',
} as const;

export type TipoItem = typeof TipoItem[keyof typeof TipoItem];

export const RecorrenciaTipo = {
  NENHUMA: 'NENHUMA',
  DIARIA: 'DIARIA',
  SEMANAL: 'SEMANAL',
  MENSAL: 'MENSAL',
} as const;

export type RecorrenciaTipo = typeof RecorrenciaTipo[keyof typeof RecorrenciaTipo];

// Eisenhower Matrix types
export const MatrizEisenhower = {
  IMPORTANTE_E_URGENTE: 'IMPORTANTE_E_URGENTE',
  IMPORTANTE_E_NAO_URGENTE: 'IMPORTANTE_E_NAO_URGENTE',
  // Alias mantido por compatibilidade com codigo legado.
  IMPORTANTE_E_NAO_UREGENTE: 'IMPORTANTE_E_NAO_UREGENTE',
  NAO_IMPORTANTE_E_URGENTE: 'NAO_IMPORTANTE_E_URGENTE',
  NAO_IMPORTANTE_E_NAO_URGENTE: 'NAO_IMPORTANTE_E_NAO_URGENTE',
} as const;

export type MatrizEisenhower = typeof MatrizEisenhower[keyof typeof MatrizEisenhower];

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: string;
}

export interface Tag {
  id: string;
  nome: string;
  cor?: string;
}

// Task types
export interface Task {
  id: string;
  titulo: string;
  desc?: string;
  categoriaId: string;
  categoriaNome?: string;
  tipoItem: TipoItem;
  status: TaskStatus;
  prioridade: TaskPriority;
  matriz?: MatrizEisenhower | null;
  dt_ini?: string;
  dt_fim?: string;
  progress?: number;
  subtasks?: Subtask[];
  tags?: Tag[];
  recorrenciaTipo?: RecorrenciaTipo;
  recorrenciaIntervalo?: number | null;
  proximaExecucao?: string | null;
  recorrenciaDataFim?: string | null;
}

export interface TaskListParams {
  status?: TaskStatus;
  prioridade?: TaskPriority;
  matriz?: MatrizEisenhower;
  categoriaId?: string;
  tipoItem?: TipoItem;
  tags?: string[];
  dtIniDe?: string;
  dtIniAte?: string;
  search?: string;
  sort?: string;
  page?: number;
  size?: number;
}

export interface CreateTaskDTO {
  titulo: string;
  desc?: string;
  categoriaId?: string;
  tipoItem: TipoItem;
  prioridade?: TaskPriority;
  matriz?: MatrizEisenhower | null;
  dt_ini?: string;
  dt_fim?: string;
  recorrenciaTipo?: RecorrenciaTipo;
  recorrenciaIntervalo?: number;
  proximaExecucao?: string;
  recorrenciaDataFim?: string;
}

export interface UpdateTaskDTO {
  titulo?: string;
  desc?: string;
  categoriaId?: string | null;
  tipoItem?: TipoItem;
  prioridade?: TaskPriority | null;
  status?: TaskStatus;
  matriz?: MatrizEisenhower | null;
  dt_ini?: string;
  dt_fim?: string;
  recorrenciaTipo?: RecorrenciaTipo;
  recorrenciaIntervalo?: number | null;
  proximaExecucao?: string | null;
  recorrenciaDataFim?: string | null;
}

export interface UpdateTaskMatrizDTO {
  matriz: number | null;
}

export interface CreateSubtaskDTO {
  title: string;
}

export interface CreateTagDTO {
  nome: string;
  cor?: string;
}

// Category types
export interface Category {
  id: string;
  nome: string;
  desc?: string;
  cor: string;
  icon: string;
  tarefas?: Task[];
}

export type CategoryIconName = 
  | 'Briefcase' | 'User' | 'Heart' | 'BookOpen' | 'ShoppingCart' 
  | 'Home' | 'Mail' | 'Phone' | 'Calendar' | 'Target'
  | 'Code' | 'Coffee' | 'Music' | 'Dumbbell' | 'Plane';

export interface CreateCategoryDTO {
  nome: string;
  desc?: string;
  icon: string;
  cor: string;
}

export interface CategoryListParams {
  page?: number;
  size?: number;
  sort?: string;
}

// Pomodoro types
export const PomodoroSessionType = {
  FOCO: "FOCO",
  PAUSA_CURTA: "PAUSA_CURTA",
  PAUSA_LONGA: "PAUSA_LONGA",
} as const;

export type PomodoroSessionType =
  | typeof PomodoroSessionType[keyof typeof PomodoroSessionType]
  | string;

export interface PomodoroSession {
  id: string;
  tarefaId: string;
  duracaoMinutos: number;
  tipoSessao: PomodoroSessionType;
  iniciadoEm: string;
  finalizadoEm?: string | null;
  status?: string;
  segundosRestantes?: number | null;
}

export interface StartPomodoroSessionDTO {
  tarefaId: string;
  duracaoMinutos: number;
  tipoSessao: PomodoroSessionType;
}

export interface FinishPomodoroSessionDTO {
  sessaoId: string;
}

export interface PomodoroTotalTimeResponse {
  totalMinutos: number;
}

export interface PomodoroHistoricoParams {
  page?: number;
  size?: number;
  dtIniDe?: string;
  dtIniAte?: string;
}

export interface PomodoroEstatisticas {
  sessoesConcluidasHoje: number;
  sessoesConcluidasSemana: number;
  sessoesConcluidasMes: number;
  tempoFocoHoje: number;
  tempoFocoSemana: number;
  tempoFocoMes: number;
  tempoPausaHoje: number;
}

export type PomodoroTimerMode = 'focus' | 'short-break' | 'long-break';

export interface PomodoroSettings {
  focusDuration: number; // in minutes
  shortBreakDuration: number; // in minutes
  longBreakDuration: number; // in minutes
  sessionsUntilLongBreak: number;
}

export interface PomodoroTimerState {
  timeLeft: number; // in seconds
  isRunning: boolean;
  isPaused: boolean;
  currentType: PomodoroTimerMode;
  completedSessions: number;
}

export interface EisenhowerMapping {
  id: string;
  taskId: string;
  quadrant: MatrizEisenhower;
  createdAt: Date;
}

export interface CreateEisenhowerMappingDTO {
  taskId: string;
  quadrant: MatrizEisenhower;
}

export interface EisenhowerTask {
  id: string;
  titulo: string;
  desc?: string;
  quadrant: MatrizEisenhower;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateEisenhowerTaskDTO {
  titulo: string;
  desc?: string;
  quadrant: MatrizEisenhower;
}

// Dashboard types
export const DashboardTendencia = {
  ALTA: 'ALTA',
  BAIXA: 'BAIXA',
  IGUAL: 'IGUAL',
} as const;

export type DashboardTendencia = typeof DashboardTendencia[keyof typeof DashboardTendencia];

export interface DashboardKpiIndicador {
  valorAtual: number;
  percentualDiferenca: number;
  tendencia: DashboardTendencia;
}

export interface DashboardResumo {
  tarefasHoje: DashboardKpiIndicador;
  tarefasAtrasadas: DashboardKpiIndicador;
  tarefasConcluidas: DashboardKpiIndicador;
  tarefasTotais: DashboardKpiIndicador;
  tempoFocoHoje: DashboardKpiIndicador;
  tempoFocoSemana: DashboardKpiIndicador;
  tempoFocoMes: DashboardKpiIndicador;
  porCategoria?: DashboardCategoriaResumo[];
  total?: number;
  atrasadas?: number;
  paraHoje?: number;
  concluidas?: number;
}

export interface DashboardCategoriaResumo {
  categoriaId: string;
  nome: string;
  total: number;
  atrasadas: number;
  hoje: number;
  concluidas: number;
}

export interface DashboardPontoGrafico {
  label: string;
  valor: number;
}

export interface DashboardGraficos {
  tarefasPorDia: DashboardPontoGrafico[];
  tarefasConcluidas: DashboardPontoGrafico[];
  tempoFoco: DashboardPontoGrafico[];
  produtividadeSemanal: DashboardPontoGrafico[];
}

export const PeriodoFiltro = {
  HOJE: 'HOJE',
  ONTEM: 'ONTEM',
  SEMANA: 'SEMANA',
  SEMANA_PASSADA: 'SEMANA_PASSADA',
  MES: 'MES',
  MES_PASSADO: 'MES_PASSADO',
  PERSONALIZADO: 'PERSONALIZADO',
} as const;

export type PeriodoFiltro = typeof PeriodoFiltro[keyof typeof PeriodoFiltro];

export interface DashboardFiltroParams {
  periodo: PeriodoFiltro;
  dataInicio?: string;
  dataFim?: string;
}

// Focus section navigation
export type FocusView =
  | 'dashboard'
  | 'tasks'
  | 'pomodoro'
  | 'eisenhower'
  | 'calendar'
  | 'settings'
  | 'profile';
