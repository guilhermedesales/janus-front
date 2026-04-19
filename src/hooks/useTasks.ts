import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  Task,
  CreateTaskDTO,
  UpdateTaskDTO,
  PageableResponse,
  TaskListParams,
  MatrizEisenhower,
  TaskPriority,
  Subtask,
  Tag,
  TipoItem,
} from '../types/focus.types';
import { TaskStatus } from '../types/focus.types';
import { taskService } from '../service/task.service';
import { useDebouncedValue } from './useDebouncedValue';
import { getApiErrorMessage } from '../service/api';

interface UseTasksOptions {
  status?: TaskListParams['status'];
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
  detailed?: boolean;
  debounceMs?: number;
  enabled?: boolean;
}

export function useTasks(options: UseTasksOptions = {}) {
  const {
    status,
    prioridade,
    matriz,
    categoriaId,
    tipoItem,
    tags,
    dtIniDe,
    dtIniAte,
    search,
    sort,
    page = 0,
    size = 20,
    detailed = true,
    debounceMs = 450,
    enabled = true,
  } = options;

  const [tasks, setTasks] = useState<Task[]>([]);
  const [tasksPage, setTasksPage] = useState<PageableResponse<Task> | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search?.trim() ?? '', debounceMs);
  const [committedDateRangeKey, setCommittedDateRangeKey] = useState('');
  const debouncedDateRangeKey = useDebouncedValue(committedDateRangeKey, debounceMs);
  const normalizedTags = useMemo(
    () => (Array.isArray(tags) ? tags.filter((tag) => tag.trim().length > 0) : []),
    [tags],
  );

  useEffect(() => {
    if (dtIniDe && dtIniAte) {
      setCommittedDateRangeKey(`${dtIniDe}|${dtIniAte}`);
      return;
    }

    if (!dtIniDe && !dtIniAte) {
      setCommittedDateRangeKey('');
    }
  }, [dtIniAte, dtIniDe]);
  const [debouncedDtIniDe, debouncedDtIniAte] = useMemo(() => {
    if (!debouncedDateRangeKey) {
      return [undefined, undefined] as const;
    }

    const [start, end] = debouncedDateRangeKey.split('|');
    return [start || undefined, end || undefined] as const;
  }, [debouncedDateRangeKey]);

  const fetchTasks = useCallback(async () => {
    if (!enabled) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const params: TaskListParams = {
        status,
        prioridade,
        matriz,
        categoriaId,
        tipoItem,
        sort,
        page,
        size,
      };

      if (normalizedTags.length > 0) {
        params.tags = normalizedTags;
      }

      if (debouncedDtIniDe && debouncedDtIniAte) {
        params.dtIniDe = debouncedDtIniDe;
        params.dtIniAte = debouncedDtIniAte;
      }

      if (debouncedSearch) {
        params.search = debouncedSearch;
      }

      const data = await taskService.getTasks(params, detailed);

      setTasks(data.content);
      setTasksPage(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel carregar as tarefas.'));
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [
    debouncedDtIniAte,
    debouncedDtIniDe,
    debouncedSearch,
    detailed,
    enabled,
    categoriaId,
    matriz,
    page,
    prioridade,
    size,
    sort,
    status,
    normalizedTags,
    tipoItem,
  ]);

  useEffect(() => {
    void fetchTasks();
  }, [fetchTasks]);

  const patchTaskInCollections = useCallback(
    (taskId: string, updater: (task: Task) => Task) => {
      setTasks((prev) =>
        prev.map((task) => {
          if (task.id !== taskId) {
            return task;
          }

          return updater(task);
        }),
      );

      setTasksPage((prev) => {
        if (!prev) {
          return prev;
        }

        return {
          ...prev,
          content: prev.content.map((task) => {
            if (task.id !== taskId) {
              return task;
            }

            return updater(task);
          }),
        };
      });
    },
    [setTasks, setTasksPage],
  );

  const refreshTaskById = useCallback(async (id: string): Promise<Task | null> => {
    try {
      const refreshedTask = await taskService.getTaskById(id);
      if (!refreshedTask) {
        return null;
      }

      setTasks((prev) => prev.map((task) => (task.id === id ? refreshedTask : task)));
      return refreshedTask;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel atualizar os dados da tarefa.'));
      return null;
    }
  }, []);

  const createTask = async (data: CreateTaskDTO): Promise<Task | null> => {
    try {
      const newTask = await taskService.createTask(data);

      await fetchTasks();
      return newTask;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel criar a tarefa.'));
      console.error(err);
      return null;
    }
  };

  const updateTask = async (id: string, data: UpdateTaskDTO): Promise<Task | null> => {
    try {
      const updatedTask = await taskService.updateTask(id, data);

      await fetchTasks();
      return updatedTask;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel editar a tarefa.'));
      console.error(err);
      return null;
    }
  };

  const toggleTaskCompletion = async (id: string): Promise<boolean> => {
    const currentTask = tasks.find((task) => task.id === id);
    if (!currentTask) {
      return false;
    }

    const previousStatus = currentTask.status;
    const optimisticStatus =
      previousStatus === TaskStatus.CONCLUIDO
        ? TaskStatus.EM_ANDAMENTO
        : TaskStatus.CONCLUIDO;

    patchTaskInCollections(id, (task) => ({
      ...task,
      status: optimisticStatus,
    }));

    try {
      const updatedTask = await taskService.toggleTaskCompletion(id);

      patchTaskInCollections(id, () => updatedTask);
      return true;
    } catch (err) {
      patchTaskInCollections(id, (task) => ({
        ...task,
        status: previousStatus,
      }));

      setError(getApiErrorMessage(err, 'Nao foi possivel atualizar o status da tarefa.'));
      console.error(err);
      return false;
    }
  };

  const deleteTask = async (id: string): Promise<boolean> => {
    try {
      const success = await taskService.deleteTask(id);
      if (success) {
        await fetchTasks();
      }
      return success;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel remover a tarefa.'));
      console.error(err);
      return false;
    }
  };

  const updateTaskMatrix = async (id: string, nextMatriz: MatrizEisenhower): Promise<Task | null> => {
    try {
      const updatedTask = await taskService.updateTaskMatrix(id, nextMatriz);
      await fetchTasks();
      return updatedTask;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel atualizar a matriz da tarefa.'));
      console.error(err);
      return null;
    }
  };

  const createSubtask = async (taskId: string, title: string): Promise<Subtask | null> => {
    try {
      const createdSubtask = await taskService.createSubtask(taskId, { title });
      await refreshTaskById(taskId);
      return createdSubtask;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel criar a subtarefa.'));
      console.error(err);
      return null;
    }
  };

  const toggleSubtask = async (taskId: string, subtaskId: string): Promise<boolean> => {
    try {
      await taskService.toggleSubtask(subtaskId);
      await refreshTaskById(taskId);
      return true;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel atualizar a subtarefa.'));
      console.error(err);
      return false;
    }
  };

  const deleteSubtask = async (taskId: string, subtaskId: string): Promise<boolean> => {
    try {
      const success = await taskService.deleteSubtask(subtaskId);
      if (success) {
        await refreshTaskById(taskId);
      }
      return success;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel remover a subtarefa.'));
      console.error(err);
      return false;
    }
  };

  const loadTaskTags = async (taskId: string): Promise<Tag[]> => {
    try {
      const tags = await taskService.getTaskTags(taskId);

      setTasks((prev) =>
        prev.map((task) =>
          task.id === taskId
            ? {
                ...task,
                tags,
              }
            : task,
        ),
      );

      return tags;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel carregar as tags da tarefa.'));
      console.error(err);
      return [];
    }
  };

  const createAndAttachTag = async (taskId: string, nome: string): Promise<Tag | null> => {
    try {
      const normalizedName = nome.trim();
      const knownTag = tasks
        .flatMap((task) => task.tags ?? [])
        .find((taskTag) => taskTag.nome.trim().toLowerCase() === normalizedName.toLowerCase());

      let tag: Tag;

      if (knownTag?.id) {
        await taskService.attachTagToTask(taskId, knownTag.id);
        tag = knownTag;
      } else {
        tag = await taskService.createAndAttachTag(taskId, normalizedName);
      }

      await loadTaskTags(taskId);
      return tag;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel criar ou vincular a tag.'));
      console.error(err);
      return null;
    }
  };

  const detachTagFromTask = async (taskId: string, tagId: string): Promise<boolean> => {
    try {
      await taskService.detachTagFromTask(taskId, tagId);
      await loadTaskTags(taskId);
      return true;
    } catch (err) {
      setError(getApiErrorMessage(err, 'Nao foi possivel remover a tag da tarefa.'));
      console.error(err);
      return false;
    }
  };

  return {
    tasks,
    pagination: tasksPage,
    loading,
    error,
    debouncedSearch,
    createTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
    updateTaskMatrix,
    createSubtask,
    toggleSubtask,
    deleteSubtask,
    loadTaskTags,
    createAndAttachTag,
    detachTagFromTask,
    refreshTaskById,
    refetch: fetchTasks,
  };
}
