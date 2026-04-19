import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle, Target, Clock, Trash2, Grid2x2 } from "lucide-react";
import { MatrizEisenhower } from "../../types/focus.types";
import { useEisenhower } from "../../hooks/useEisenhower";
import { useCategories } from "../../hooks/useCategories";
import EisenhowerQuadrantCard from "../../components/focus/eisenhower/EisenhowerQuadrantCard";
import PageHeader from "../../components/focus/PageHeader";

export default function EisenhowerView() {
  const {
    loading,
    error,
    tasks,
    mappings,
    getTasksByQuadrant,
    addTaskToMatrix,
    moveTaskToQuadrant,
    toggleCompletion,
    deleteTask,
    getMappingForTask,
  } = useEisenhower();
  const { categories } = useCategories();
  const [draggedTaskId, setDraggedTaskId] = useState<string | null>(null);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);

  useEffect(() => {
    if (!loading) {
      setHasLoadedOnce(true);
    }
  }, [loading]);

  // Get all task IDs that are already in the matrix (any quadrant)
  const tasksInMatrix = mappings.map((m) => m.taskId);

  if (loading && !hasLoadedOnce) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Carregando matriz...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center text-red-600">
          <AlertCircle className="w-12 h-12 mx-auto mb-2" />
          <p>{error}</p>
        </div>
      </div>
    );
  }

  const handleAddTaskToQuadrant = async (taskId: string, quadrant: MatrizEisenhower) => {
    try {
      await addTaskToMatrix({ taskId, quadrant });
    } catch (err) {
      console.error("Failed to add task to matrix:", err);
    }
  };

  const handleDropTaskToQuadrant = async (taskId: string, quadrant: MatrizEisenhower) => {
    try {
      const currentMapping = getMappingForTask(taskId);

      if (!currentMapping) {
        await addTaskToMatrix({ taskId, quadrant });
        return;
      }

      if (currentMapping.quadrant === quadrant) {
        return;
      }

      await moveTaskToQuadrant(currentMapping.id, quadrant);
    } catch (err) {
      console.error("Failed to move task between quadrants:", err);
    } finally {
      setDraggedTaskId(null);
    }
  };

  const quadrants = [
    {
      quadrant: MatrizEisenhower.IMPORTANTE_E_URGENTE,
      title: "Urgente & Importante",
      description: "Fazer Primeiro",
      icon: AlertCircle,
      bgColor: "bg-red-50",
      borderColor: "border-red-200",
      iconColor: "text-red-600",
    },
    {
      quadrant: MatrizEisenhower.IMPORTANTE_E_NAO_URGENTE,
      title: "Não Urgente & Importante",
      description: "Agendar",
      icon: Target,
      bgColor: "bg-amber-50",
      borderColor: "border-amber-200",
      iconColor: "text-amber-600",
    },
    {
      quadrant: MatrizEisenhower.NAO_IMPORTANTE_E_URGENTE,
      title: "Urgente & Não Importante",
      description: "Delegar",
      icon: Clock,
      bgColor: "bg-blue-50",
      borderColor: "border-blue-200",
      iconColor: "text-blue-600",
    },
    {
      quadrant: MatrizEisenhower.NAO_IMPORTANTE_E_NAO_URGENTE,
      title: "Não Urgente & Não Importante",
      description: "Eliminar",
      icon: Trash2,
      bgColor: "bg-gray-50",
      borderColor: "border-gray-200",
      iconColor: "text-gray-600",
    },
  ];

  return (
    <div className="flex h-full flex-col overflow-hidden bg-gradient-to-br from-gray-50 to-purple-50 dark:from-slate-950 dark:to-slate-900">
      <PageHeader
        icon={Grid2x2}
        iconBgGradient="from-purple-500 to-indigo-600"
        title="Matriz de Eisenhower"
        subtitle="Organize tarefas por urgência e importância"
      />

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-7xl mx-auto p-8">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="mb-2 text-3xl font-bold text-gray-900 dark:text-slate-100">
              Matriz de Eisenhower
            </h1>
            <p className="text-gray-600 dark:text-slate-400">
              Priorize suas tarefas com base em urgência e importância
            </p>
            {draggedTaskId && (
              <p className="mt-2 text-sm font-medium text-blue-600 dark:text-sky-300">
                Arraste e solte a tarefa no quadrante desejado
              </p>
            )}
          </motion.div>

          {/* Matrix Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {quadrants.map((config, index) => (
              <motion.div
                key={config.quadrant}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <EisenhowerQuadrantCard
                  {...config}
                  tasks={getTasksByQuadrant(config.quadrant)}
                  allTasks={tasks}
                  categories={categories}
                  tasksInMatrix={tasksInMatrix}
                  onAddTask={handleAddTaskToQuadrant}
                  onDropTask={handleDropTaskToQuadrant}
                  onToggleComplete={toggleCompletion}
                  onDeleteTask={deleteTask}
                  onTaskDragStart={setDraggedTaskId}
                  onTaskDragEnd={() => setDraggedTaskId(null)}
                  draggedTaskId={draggedTaskId}
                />
              </motion.div>
            ))}
          </div>

          {/* Legend */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="mt-8 rounded-lg bg-white p-6 shadow-sm dark:bg-slate-900"
          >
            <h3 className="mb-3 font-semibold text-gray-900 dark:text-slate-100">
              Como usar a Matriz de Eisenhower
            </h3>
            <div className="grid grid-cols-1 gap-4 text-sm text-gray-600 dark:text-slate-400 md:grid-cols-2">
              <div>
                <span className="font-medium text-red-600">Urgente & Importante:</span>
                <span className="ml-1">Tarefas críticas que precisam de atenção imediata</span>
              </div>
              <div>
                <span className="font-medium text-amber-600">Não Urgente & Importante:</span>
                <span className="ml-1">Metas de longo prazo e planejamento estratégico</span>
              </div>
              <div>
                <span className="font-medium text-blue-600">Urgente & Não Importante:</span>
                <span className="ml-1">Tarefas que podem ser delegadas a outros</span>
              </div>
              <div>
                <span className="font-medium text-gray-600">Não Urgente & Não Importante:</span>
                <span className="ml-1">Distrações que devem ser eliminadas</span>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
