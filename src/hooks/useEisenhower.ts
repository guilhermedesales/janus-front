import { useCallback, useMemo } from 'react';
import type { EisenhowerMapping, CreateEisenhowerMappingDTO, Task } from '../types/focus.types';
import { MatrizEisenhower } from '../types/focus.types';
import { useTasks } from './useTasks';

export function useEisenhower() {
  const {
    tasks,
    loading,
    error,
    toggleTaskCompletion: toggleTask,
    deleteTask: removeTask,
    updateTaskMatrix,
    refetch,
  } = useTasks({ detailed: false, size: 200 });

  const mappings = useMemo<EisenhowerMapping[]>(() => {
    return tasks
      .filter((task) => Boolean(task.matriz))
      .map((task) => ({
        id: task.id,
        taskId: task.id,
        quadrant: task.matriz ?? MatrizEisenhower.NAO_IMPORTANTE_E_NAO_URGENTE,
        createdAt: task.dt_ini ? new Date(task.dt_ini) : new Date(),
      }));
  }, [tasks]);

  // Get tasks for a specific quadrant
  const getTasksByQuadrant = useCallback((quadrant: MatrizEisenhower): Task[] => {
    return tasks.filter((task) => task.matriz === quadrant);
  }, [tasks]);

  // Add task to matrix
  const addTaskToMatrix = useCallback(async (data: CreateEisenhowerMappingDTO) => {
    const updatedTask = await updateTaskMatrix(data.taskId, data.quadrant);

    if (!updatedTask) {
      throw new Error('Failed to add task to matrix');
    }

    return {
      id: updatedTask.id,
      taskId: updatedTask.id,
      quadrant: data.quadrant,
      createdAt: updatedTask.dt_ini ? new Date(updatedTask.dt_ini) : new Date(),
    };
  }, [updateTaskMatrix]);

  // Move task to different quadrant
  const moveTaskToQuadrant = useCallback(async (mappingId: string, quadrant: MatrizEisenhower) => {
    const updatedTask = await updateTaskMatrix(mappingId, quadrant);

    if (!updatedTask) {
      throw new Error('Failed to move task');
    }

    return {
      id: updatedTask.id,
      taskId: updatedTask.id,
      quadrant,
      createdAt: updatedTask.dt_ini ? new Date(updatedTask.dt_ini) : new Date(),
    };
  }, [updateTaskMatrix]);

  // Remove task from matrix
  const removeTaskFromMatrix = useCallback(async (mappingId: string) => {
    await updateTaskMatrix(mappingId, MatrizEisenhower.NAO_IMPORTANTE_E_NAO_URGENTE);
  }, [updateTaskMatrix]);

  // Toggle task completion (delegates to task service)
  const toggleCompletion = useCallback(async (taskId: string) => {
    await toggleTask(taskId);
  }, [toggleTask]);

  // Delete task (also removes from matrix)
  const deleteTask = useCallback(async (taskId: string) => {
    await removeTask(taskId);
  }, [removeTask]);

  // Get mapping for a task
  const getMappingForTask = useCallback((taskId: string): EisenhowerMapping | undefined => {
    return mappings.find((mapping) => mapping.taskId === taskId);
  }, [mappings]);

  return {
    mappings,
    tasks,
    loading,
    error,
    getTasksByQuadrant,
    addTaskToMatrix,
    moveTaskToQuadrant,
    removeTaskFromMatrix,
    toggleCompletion,
    deleteTask,
    getMappingForTask,
    reload: refetch,
  };
}
