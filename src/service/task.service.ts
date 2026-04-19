import { api } from './api';
import type { 
  Task, 
  CreateTaskDTO, 
  UpdateTaskDTO,
  TaskListParams,
  PageableResponse,
  Subtask,
  CreateSubtaskDTO,
  CreateTagDTO,
  UpdateTaskMatrizDTO,
  MatrizEisenhower,
  Tag,
} from '../types/focus.types';
import { RecorrenciaTipo, TaskPriority, TaskStatus, TipoItem } from '../types/focus.types';
import { tagService } from './tag.service';

const LEGACY_MATRIX_IMPORTANTE_NAO_URGENTE = 'IMPORTANTE_E_NAO_UREGENTE';

function normalizeMatrixFromApi(value: unknown): MatrizEisenhower | null {
  if (value === null || value === undefined || value === '') {
    return null;
  }

  if (value === LEGACY_MATRIX_IMPORTANTE_NAO_URGENTE) {
    return 'IMPORTANTE_E_NAO_URGENTE';
  }

  return value as MatrizEisenhower;
}

function normalizeMatrixForRequest(value: MatrizEisenhower | undefined): string | undefined {
  if (!value) {
    return undefined;
  }

  if (value === 'IMPORTANTE_E_NAO_URGENTE') {
    return LEGACY_MATRIX_IMPORTANTE_NAO_URGENTE;
  }

  return value;
}

function toMatrixIndex(matriz: MatrizEisenhower | null): number | null {
  if (matriz === null) {
    return null;
  }

  switch (matriz) {
    case 'IMPORTANTE_E_URGENTE':
      return 0;
    case 'IMPORTANTE_E_NAO_URGENTE':
    case 'IMPORTANTE_E_NAO_UREGENTE':
      return 1;
    case 'NAO_IMPORTANTE_E_URGENTE':
      return 2;
    case 'NAO_IMPORTANTE_E_NAO_URGENTE':
      return 3;
    default:
      return 0;
  }
}

function normalizeSubtask(subtask: Partial<Subtask>): Subtask {
  return {
    id: subtask.id ?? '',
    title: subtask.title ?? '',
    completed: Boolean(subtask.completed),
    createdAt: subtask.createdAt ?? new Date().toISOString(),
  };
}

function normalizeTag(tag: Partial<Tag> & { color?: string; name?: string }): Tag {
  return {
    id: tag.id ?? '',
    nome: tag.nome ?? tag.name ?? '',
    cor: tag.cor ?? tag.color,
  };
}

function normalizeTask(task: Partial<Task>): Task {
  const taskWithAliases = task as Partial<Task> & { tipo?: string; itemType?: string };
  const resolvedTipoItem =
    taskWithAliases.tipoItem ??
    taskWithAliases.tipo ??
    taskWithAliases.itemType ??
    TipoItem.TAREFA;

  return {
    id: task.id ?? '',
    titulo: task.titulo ?? '',
    desc: task.desc,
    categoriaId: task.categoriaId ?? '',
    categoriaNome: task.categoriaNome,
    tipoItem: resolvedTipoItem as TipoItem,
    status: task.status ?? TaskStatus.EM_ANDAMENTO,
    prioridade: task.prioridade ?? TaskPriority.MEDIA,
    matriz: normalizeMatrixFromApi(task.matriz),
    dt_ini: task.dt_ini,
    dt_fim: task.dt_fim,
    progress: typeof task.progress === 'number' ? task.progress : undefined,
    subtasks: Array.isArray(task.subtasks) ? task.subtasks.map(normalizeSubtask) : [],
    tags: Array.isArray(task.tags) ? task.tags.map(normalizeTag) : [],
    recorrenciaTipo: task.recorrenciaTipo ?? RecorrenciaTipo.NENHUMA,
    recorrenciaIntervalo: task.recorrenciaIntervalo ?? null,
    proximaExecucao: task.proximaExecucao ?? null,
    recorrenciaDataFim: task.recorrenciaDataFim ?? null,
  };
}

function normalizePageableResponse<T>(
  payload: unknown,
  mapItem: (item: unknown) => T,
): PageableResponse<T> {
  if (Array.isArray(payload)) {
    const content = payload.map(mapItem);

    return {
      content,
      last: true,
      totalElements: content.length,
      totalPages: 1,
      size: content.length,
      number: 0,
      numberOfElements: content.length,
      first: true,
      empty: content.length === 0,
    };
  }

  const data = (payload ?? {}) as Partial<PageableResponse<unknown>>;
  const content = Array.isArray(data.content) ? data.content.map(mapItem) : [];

  return {
    content,
    pageable: data.pageable,
    last: data.last ?? true,
    totalElements: data.totalElements ?? content.length,
    totalPages: data.totalPages ?? 1,
    size: data.size ?? content.length,
    number: data.number ?? 0,
    sort: data.sort,
    numberOfElements: data.numberOfElements ?? content.length,
    first: data.first ?? true,
    empty: data.empty ?? content.length === 0,
  };
}

export const taskService = {
  // Get tasks (paginated) with optional filters and sort.
  async getTasks(params: TaskListParams = {}, detailed = false): Promise<PageableResponse<Task>> {
    const endpointCandidates = detailed
      ? ['/tasks/listar-detalhado', '/tarefas/listar-detalhado']
      : ['/tasks/listar', '/tarefas/listar'];

    const requestParams: Record<string, unknown> = {
      ...params,
    };

    const normalizedMatrixParam = normalizeMatrixForRequest(params.matriz);
    if (normalizedMatrixParam) {
      requestParams.matriz = normalizedMatrixParam;
    } else {
      delete requestParams.matriz;
    }

    if (params.tags && params.tags.length > 0) {
      requestParams.tags = params.tags.join(',');
    }

    for (let index = 0; index < endpointCandidates.length; index += 1) {
      const endpoint = endpointCandidates[index];

      try {
        const response = await api.get(endpoint, { params: requestParams });
        return normalizePageableResponse<Task>(response.data, (item) =>
          normalizeTask(item as Partial<Task>),
        );
      } catch (error) {
        const statusCode = (error as { response?: { status?: number } }).response?.status;
        const isLastCandidate = index === endpointCandidates.length - 1;

        if (isLastCandidate || statusCode !== 404) {
          throw error;
        }
      }
    }

    return normalizePageableResponse<Task>([], (item) => normalizeTask(item as Partial<Task>));
  },

  // Legacy endpoint kept for compatibility.
  async getTasksByCategory(categoryId: string): Promise<Task[]> {
    const response = await api.get(`/tarefas/listarTarefaCategoria/${categoryId}`);
    return Array.isArray(response.data)
      ? response.data.map((task) => normalizeTask(task as Partial<Task>))
      : [];
  },

  // Get a single task by ID
  async getTaskById(id: string): Promise<Task | null> {
    try {
      const response = await api.get(`/tarefas/buscar/${id}`);
      return normalizeTask(response.data as Partial<Task>);
    } catch {
      return null;
    }
  },

  // Create a new task
  async createTask(data: CreateTaskDTO): Promise<Task> {
    const response = await api.post('/tarefas/salvar', data);
    return normalizeTask(response.data as Partial<Task>);
  },

  // Update an existing task
  async updateTask(id: string, data: UpdateTaskDTO): Promise<Task> {
    const response = await api.put(`/tarefas/atualizar/${id}`, data);
    return normalizeTask(response.data as Partial<Task>);
  },

  // Toggle task completion (mark as completed)
  async toggleTaskCompletion(id: string): Promise<Task> {
    const response = await api.patch(`/tarefas/concluir/${id}`);
    return normalizeTask(response.data as Partial<Task>);
  },

  async updateTaskMatrix(id: string, matriz: MatrizEisenhower): Promise<Task> {
    const payload: UpdateTaskMatrizDTO = { matriz: toMatrixIndex(matriz) };
    const response = await api.patch(`/tarefas/matriz/${id}`, payload);
    return normalizeTask(response.data as Partial<Task>);
  },

  // Delete a task
  async deleteTask(id: string): Promise<boolean> {
    try {
      await api.delete(`/tarefas/deletar/${id}`);
      return true;
    } catch {
      return false;
    }
  },

  async listSubtasks(
    taskId: string,
    params: { page?: number; size?: number } = {},
  ): Promise<PageableResponse<Subtask>> {
    const response = await api.get(`/tasks/${taskId}/subtasks`, { params });

    return normalizePageableResponse<Subtask>(response.data, (item) =>
      normalizeSubtask(item as Partial<Subtask>),
    );
  },

  async createSubtask(taskId: string, data: CreateSubtaskDTO): Promise<Subtask> {
    const response = await api.post(`/tasks/${taskId}/subtasks`, data);
    return normalizeSubtask(response.data as Partial<Subtask>);
  },

  async toggleSubtask(id: string): Promise<Subtask> {
    const response = await api.patch(`/subtasks/${id}/toggle`);
    return normalizeSubtask(response.data as Partial<Subtask>);
  },

  async deleteSubtask(id: string): Promise<boolean> {
    try {
      await api.delete(`/subtasks/${id}`);
      return true;
    } catch {
      return false;
    }
  },

  async createTag(data: CreateTagDTO): Promise<Tag> {
    return tagService.createTag(data);
  },

  async attachTagToTask(taskId: string, tagId: string): Promise<void> {
    await api.post(`/tasks/${taskId}/tags/${tagId}`);
  },

  async detachTagFromTask(taskId: string, tagId: string): Promise<void> {
    await api.delete(`/tasks/${taskId}/tags/${tagId}`);
  },

  async getTaskTags(taskId: string): Promise<Tag[]> {
    const response = await api.get(`/tasks/${taskId}/tags`);
    return Array.isArray(response.data)
      ? response.data.map((tag) => normalizeTag(tag as Partial<Tag>))
      : [];
  },

  async createAndAttachTag(taskId: string, nome: string): Promise<Tag> {
    const tag = await this.createTag({ nome });
    await this.attachTagToTask(taskId, tag.id);
    return tag;
  },

  // Get tasks due today
  async getTasksDueToday(): Promise<Task[]> {
    const tasksPage = await this.getTasks();
    const tasks = tasksPage.content;
    const today = new Date().toISOString().split('T')[0];
    
    return tasks.filter(task => task.dt_fim === today);
  },

  // Get overdue tasks
  async getOverdueTasks(): Promise<Task[]> {
    const tasksPage = await this.getTasks();
    const tasks = tasksPage.content;
    const today = new Date().toISOString().split('T')[0];
    
    return tasks.filter(task => 
      task.dt_fim && 
      task.dt_fim < today && 
      task.status !== 'CONCLUIDO'
    );
  },
};
