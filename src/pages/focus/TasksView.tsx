import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  BellRing,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleDashed,
  FilterX,
  FolderPlus,
  Grid2x2,
  ListTodo,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Tag as TagIcon,
  Timer,
  X,
} from "lucide-react";
import PageHeader from "../../components/focus/PageHeader";
import CategoryFilter from "../../components/focus/categoria/CategoryFilter";
import AddCategoryModal from "../../components/focus/categoria/AddCategoryModal";
import AddTaskForm from "../../components/focus/tarefa/AddTaskForm";
import TaskItem from "../../components/focus/tarefa/TaskItem";
import TaskDetailModal from "../../components/focus/tarefa/TaskDetailModal";
import TaskSortBuilder from "../../components/focus/tarefa/TaskSortBuilder";
import TaskDateRangePicker from "../../components/focus/tarefa/TaskDateRangePicker";
import TagSelectorInput from "../../components/focus/tarefa/TagSelectorInput";
import TagManagerPanel from "../../components/focus/tarefa/TagManagerPanel";
import CategorySelect from "../../components/focus/categoria/CategorySelect";
import Skeleton from "../../components/ui/Skeleton";
import ErrorMessage from "../../components/ui/ErrorMessage";
import { IconSelect, Input } from "../../components/ui";
import type { IconSelectOption } from "../../components/ui/IconSelect";
import { useTasks } from "../../hooks/useTasks";
import { useTags } from "../../hooks/useTags";
import { useCategories } from "../../hooks/useCategories";
import type {
  Category,
  CreateCategoryDTO,
  MatrizEisenhower,
  Task,
  TaskPriority as TaskPriorityType,
  TaskSortRule,
  TaskStatus,
  TipoItem,
} from "../../types/focus.types";
import {
  MatrizEisenhower as MatrizEisenhowerValues,
  TaskPriority,
  TaskSortField,
  TaskStatus as TaskStatusValues,
  TipoItem as TipoItemValues,
} from "../../types/focus.types";
import { buildTaskSortParam } from "../../components/focus/tarefa/taskSortUtils";
import CategoryIcon from "../../components/focus/categoria/CategoryIcon";
import { parseApiDate, toStartOfDay } from "../../utils/dateUtils";

type TaskLayoutMode = "padrao" | "simplificado" | "compacto" | "horizontal";

const DEFAULT_SORT_RULES: TaskSortRule[] = [
  {
    field: TaskSortField.TITULO,
    direction: "asc",
  },
];

const TASKS_VIEW_STORAGE_KEY = "janus:tasks-view-state:v2";
const ADD_TASK_DEFAULT_STORAGE_KEY = "janus:add-task-form-draft:default:v1";
const ADD_TASK_QUICK_STORAGE_KEY = "janus:add-task-form-draft:quick:v1";

interface TasksViewStorageDraft {
  layoutMode: TaskLayoutMode;
  selectedCategoryId: string | null;
  searchValue: string;
  statusFilter: TaskStatus | "ALL";
  priorityFilter: TaskPriorityType | "ALL";
  itemTypeFilter: TipoItem | "ALL";
  tagFilters: string[];
  matrixFilter: MatrizEisenhower | "ALL";
  dateStart: string;
  dateEnd: string;
  sortRules: TaskSortRule[];
  isStandardFiltersCollapsed: boolean;
}

interface TaskColumn {
  category: Category;
  tasks: Task[];
}

const METRIC_CARD_CLASSES = {
  azul: "border-blue-100 bg-blue-50 text-blue-900 dark:border-sky-800/60 dark:bg-sky-950/30 dark:text-sky-100",
  violeta:
    "border-violet-100 bg-violet-50 text-violet-900 dark:border-violet-800/60 dark:bg-violet-950/30 dark:text-violet-100",
  rose: "border-rose-100 bg-rose-50 text-rose-900 dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-100",
  amber:
    "border-amber-100 bg-amber-50 text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-100",
} as const;

type MetricTone = keyof typeof METRIC_CARD_CLASSES;

interface MetricCard {
  id: string;
  label: string;
  value: number;
  tone: MetricTone;
}

export default function TasksView() {
  const [layoutMode, setLayoutMode] = useState<TaskLayoutMode>("padrao");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [showQuickTaskModal, setShowQuickTaskModal] = useState(false);
  const [showFiltersModal, setShowFiltersModal] = useState(false);
  const [showTagManagerModal, setShowTagManagerModal] = useState(false);

  const [searchValue, setSearchValue] = useState("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "ALL">("ALL");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriorityType | "ALL">("ALL");
  const [itemTypeFilter, setItemTypeFilter] = useState<TipoItem | "ALL">("ALL");
  const [tagFilters, setTagFilters] = useState<string[]>([]);
  const [matrixFilter, setMatrixFilter] = useState<MatrizEisenhower | "ALL">("ALL");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [sortRules, setSortRules] = useState<TaskSortRule[]>(DEFAULT_SORT_RULES);
  const [isStandardFiltersCollapsed, setIsStandardFiltersCollapsed] = useState(false);
  const [tasksPage, setTasksPage] = useState(0);
  const [isHorizontalDragging, setIsHorizontalDragging] = useState(false);

  const horizontalScrollRef = useRef<HTMLDivElement | null>(null);
  const horizontalDragRef = useRef({
    active: false,
    moved: false,
    startX: 0,
    startScrollLeft: 0,
  });
  const suppressHorizontalClickRef = useRef(false);

  const statusParam = statusFilter === "ALL" ? undefined : statusFilter;
  const priorityParam = priorityFilter === "ALL" ? undefined : priorityFilter;
  const itemTypeParam = itemTypeFilter === "ALL" ? undefined : itemTypeFilter;
  const matrixParam = matrixFilter === "ALL" ? undefined : matrixFilter;
  const sortParam = buildTaskSortParam(sortRules);

  const {
    tasks,
    pagination,
    loading: tasksLoading,
    error: tasksError,
    createTask,
    updateTask,
    toggleTaskCompletion,
    deleteTask,
    createSubtask,
    toggleSubtask,
    deleteSubtask,
    createAndAttachTag,
    detachTagFromTask,
    loadTaskTags,
  } = useTasks({
    status: statusParam,
    prioridade: priorityParam,
    categoriaId: selectedCategoryId ?? undefined,
    tipoItem: itemTypeParam,
    tags: tagFilters,
    matriz: matrixParam,
    search: searchValue,
    dtIniDe: dateStart || undefined,
    dtIniAte: dateEnd || undefined,
    sort: sortParam || undefined,
    page: tasksPage,
    size: layoutMode === "simplificado" ? 16 : 20,
  });

  const {
    tags: globalTags,
    loading: tagsLoading,
    error: tagsError,
    createTag: createGlobalTag,
    updateTag: updateGlobalTag,
    deleteTag: deleteGlobalTag,
  } = useTags({ initialSize: 500 });

  const {
    categories,
    loading: categoriesLoading,
    error: categoriesError,
    createCategory,
    updateCategory,
  } = useCategories({
    initialSize: 100,
    initialSort: "nome",
  });

  useEffect(() => {
    const rawState = localStorage.getItem(TASKS_VIEW_STORAGE_KEY);
    if (!rawState) {
      return;
    }

    try {
      const parsedState = JSON.parse(rawState) as Partial<TasksViewStorageDraft>;

      if (
        parsedState.layoutMode === "padrao" ||
        parsedState.layoutMode === "simplificado" ||
        parsedState.layoutMode === "compacto" ||
        parsedState.layoutMode === "horizontal"
      ) {
        setLayoutMode(parsedState.layoutMode);
      }

      if (
        typeof parsedState.selectedCategoryId === "string" ||
        parsedState.selectedCategoryId === null
      ) {
        setSelectedCategoryId(parsedState.selectedCategoryId);
      }

      if (typeof parsedState.searchValue === "string") {
        setSearchValue(parsedState.searchValue);
      }

      if (typeof parsedState.statusFilter === "string") {
        setStatusFilter(parsedState.statusFilter as TaskStatus | "ALL");
      }

      if (typeof parsedState.priorityFilter === "string") {
        setPriorityFilter(parsedState.priorityFilter as TaskPriorityType | "ALL");
      }

      if (typeof parsedState.itemTypeFilter === "string") {
        setItemTypeFilter(parsedState.itemTypeFilter as TipoItem | "ALL");
      }

      if (Array.isArray(parsedState.tagFilters)) {
        setTagFilters(
          parsedState.tagFilters.filter((tag): tag is string => typeof tag === "string"),
        );
      }

      if (typeof parsedState.matrixFilter === "string") {
        setMatrixFilter(parsedState.matrixFilter as MatrizEisenhower | "ALL");
      }

      if (typeof parsedState.dateStart === "string") {
        setDateStart(parsedState.dateStart);
      }

      if (typeof parsedState.dateEnd === "string") {
        setDateEnd(parsedState.dateEnd);
      }

      if (Array.isArray(parsedState.sortRules)) {
        const safeSortRules = parsedState.sortRules.filter(
          (rule): rule is TaskSortRule =>
            Boolean(rule) &&
            typeof rule === "object" &&
            Object.values(TaskSortField).includes((rule as TaskSortRule).field) &&
            ((rule as TaskSortRule).direction === "asc" ||
              (rule as TaskSortRule).direction === "desc"),
        );

        setSortRules(safeSortRules.length > 0 ? safeSortRules : DEFAULT_SORT_RULES);
      }

      if (typeof parsedState.isStandardFiltersCollapsed === "boolean") {
        setIsStandardFiltersCollapsed(parsedState.isStandardFiltersCollapsed);
      }
    } catch {
      localStorage.removeItem(TASKS_VIEW_STORAGE_KEY);
    }
  }, []);

  useEffect(() => {
    const draft: TasksViewStorageDraft = {
      layoutMode,
      selectedCategoryId,
      searchValue,
      statusFilter,
      priorityFilter,
      itemTypeFilter,
      tagFilters,
      matrixFilter,
      dateStart,
      dateEnd,
      sortRules,
      isStandardFiltersCollapsed,
    };

    localStorage.setItem(TASKS_VIEW_STORAGE_KEY, JSON.stringify(draft));
  }, [
    dateEnd,
    dateStart,
    isStandardFiltersCollapsed,
    itemTypeFilter,
    layoutMode,
    matrixFilter,
    priorityFilter,
    searchValue,
    selectedCategoryId,
    sortRules,
    statusFilter,
    tagFilters,
  ]);

  const setCategorySelection = (categoryId: string | null) => {
    setSelectedCategoryId(categoryId);
    setTasksPage(0);
  };

  const filteredByCategoryTasks = useMemo(() => {
    if (!selectedCategoryId) {
      return tasks;
    }

    return tasks.filter((task) => task.categoriaId === selectedCategoryId);
  }, [selectedCategoryId, tasks]);

  const activeTasks = useMemo(
    () => filteredByCategoryTasks.filter((task) => task.status !== TaskStatusValues.CONCLUIDO),
    [filteredByCategoryTasks],
  );

  const completedTasks = useMemo(
    () => filteredByCategoryTasks.filter((task) => task.status === TaskStatusValues.CONCLUIDO),
    [filteredByCategoryTasks],
  );

  const taskCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    tasks.forEach((task) => {
      counts[task.categoriaId] = (counts[task.categoriaId] ?? 0) + 1;
    });

    return counts;
  }, [tasks]);

  const selectedCategory = useMemo(
    () => categories.find((category) => category.id === selectedCategoryId) ?? null,
    [categories, selectedCategoryId],
  );

  const selectedTask = useMemo(
    () => tasks.find((task) => task.id === selectedTaskId) ?? null,
    [selectedTaskId, tasks],
  );

  const availableTagOptions = useMemo(() => {
    const tags = new Set<string>();

    globalTags.forEach((tag) => {
      const normalizedTag = tag.nome.trim();
      if (normalizedTag) {
        tags.add(normalizedTag);
      }
    });

    tasks.forEach((task) => {
      (task.tags ?? []).forEach((tag) => {
        const normalizedTag = tag.nome.trim();
        if (normalizedTag) {
          tags.add(normalizedTag);
        }
      });
    });

    return Array.from(tags).sort((first, second) => first.localeCompare(second, "pt-BR"));
  }, [globalTags, tasks]);

  const boardColumns = useMemo<TaskColumn[]>(() => {
    const categoryIndex = new Map<string, TaskColumn>();

    const sourceCategories =
      selectedCategoryId === null
        ? categories
        : categories.filter((category) => category.id === selectedCategoryId);

    sourceCategories.forEach((category) => {
      categoryIndex.set(category.id, {
        category,
        tasks: [],
      });
    });

    filteredByCategoryTasks.forEach((task) => {
      const knownColumn = categoryIndex.get(task.categoriaId);
      if (knownColumn) {
        knownColumn.tasks.push(task);
        return;
      }

      categoryIndex.set(task.categoriaId, {
        category: {
          id: task.categoriaId,
          nome: task.categoriaNome ?? "Categoria",
          cor: "#475569",
          icon: "ListTodo",
        },
        tasks: [task],
      });
    });

    const columns = Array.from(categoryIndex.values());

    if (selectedCategoryId) {
      return columns;
    }

    return columns.filter((column) => column.tasks.length > 0);
  }, [categories, filteredByCategoryTasks, selectedCategoryId]);

  const metrics = useMemo(() => {
    const today = toStartOfDay(new Date());

    const todayTasks = filteredByCategoryTasks.filter((task) => {
      if (task.status === TaskStatusValues.CONCLUIDO) {
        return false;
      }

      const dateReference = task.dt_fim ?? task.dt_ini;
      if (!dateReference) {
        return false;
      }

      return toStartOfDay(parseApiDate(dateReference)).getTime() === today.getTime();
    }).length;

    const urgentTasks = filteredByCategoryTasks.filter(
      (task) => task.prioridade === TaskPriority.URGENTE,
    ).length;

    const overdueTasks = filteredByCategoryTasks.filter(
      (task) => task.status === TaskStatusValues.ATRASADO,
    ).length;

    return {
      total: filteredByCategoryTasks.length,
      today: todayTasks,
      urgent: urgentTasks,
      overdue: overdueTasks,
    };
  }, [filteredByCategoryTasks]);

  const statusSelectOptions = useMemo<IconSelectOption[]>(
    () => [
      { value: "ALL", label: "Todos", icon: ListTodo },
      {
        value: TaskStatusValues.EM_ANDAMENTO,
        label: "Em andamento",
        icon: CircleDashed,
      },
      { value: TaskStatusValues.ATRASADO, label: "Atrasadas", icon: AlertCircle },
      { value: TaskStatusValues.CONCLUIDO, label: "Concluidas", icon: CheckCircle2 },
    ],
    [],
  );

  const prioritySelectOptions = useMemo<IconSelectOption[]>(
    () => [
      { value: "ALL", label: "Todas as prioridades", icon: SlidersHorizontal },
      { value: TaskPriority.BAIXA, label: "Baixa", icon: CircleDashed },
      { value: TaskPriority.MEDIA, label: "Media", icon: Circle },
      { value: TaskPriority.ALTA, label: "Alta", icon: AlertCircle },
      { value: TaskPriority.URGENTE, label: "Urgente", icon: Sparkles },
    ],
    [],
  );

  const itemTypeSelectOptions = useMemo<IconSelectOption[]>(
    () => [
      { value: "ALL", label: "Todos os tipos", icon: ListTodo },
      { value: TipoItemValues.TAREFA, label: "Tarefa", icon: ListTodo },
      { value: TipoItemValues.LEMBRETE, label: "Lembrete", icon: BellRing },
      { value: TipoItemValues.EVENTO, label: "Evento", icon: CalendarClock },
    ],
    [],
  );

  const matrixSelectOptions = useMemo<IconSelectOption[]>(
    () => [
      { value: "ALL", label: "Todas as matrizes", icon: Grid2x2 },
      {
        value: MatrizEisenhowerValues.IMPORTANTE_E_URGENTE,
        label: "Importante e urgente",
        icon: AlertCircle,
      },
      {
        value: MatrizEisenhowerValues.IMPORTANTE_E_NAO_URGENTE,
        label: "Importante e nao urgente",
        icon: Sparkles,
      },
      {
        value: MatrizEisenhowerValues.NAO_IMPORTANTE_E_URGENTE,
        label: "Nao importante e urgente",
        icon: Timer,
      },
      {
        value: MatrizEisenhowerValues.NAO_IMPORTANTE_E_NAO_URGENTE,
        label: "Nao importante e nao urgente",
        icon: Circle,
      },
    ],
    [],
  );

  const layoutSelectOptions = useMemo<IconSelectOption[]>(
    () => [
      {
        value: "padrao",
        label: "Padrao",
        description: "Painel completo com formulario visivel",
        icon: ListTodo,
      },
      {
        value: "simplificado",
        label: "Simplificado",
        description: "Busca no topo + filtros em modal",
        icon: Sparkles,
      },
      {
        value: "compacto",
        label: "Compacto",
        description: "Foco total na lista",
        icon: Grid2x2,
      },
      {
        value: "horizontal",
        label: "Horizontal",
        description: "Trilhas por categoria",
        icon: SlidersHorizontal,
      },
    ],
    [],
  );

  const filterCategoryOptions = useMemo<Category[]>(
    () => [
      {
        id: "__ALL__",
        nome: "Todas as categorias",
        cor: "#64748B",
        icon: "ListTodo",
      },
      ...categories,
    ],
    [categories],
  );

  const standardMetrics = useMemo<MetricCard[]>(() => {
    const cards: MetricCard[] = [
      { id: "today", label: "Pra hoje", value: metrics.today, tone: "azul" },
    ];

    if (metrics.overdue > 0) {
      cards.push({ id: "overdue", label: "Atrasadas", value: metrics.overdue, tone: "violeta" });
    }

    if (metrics.urgent > 0) {
      cards.push({ id: "urgent", label: "Urgentes", value: metrics.urgent, tone: "rose" });
    }

    cards.push({ id: "total", label: "Total", value: metrics.total, tone: "amber" });
    return cards;
  }, [metrics.overdue, metrics.today, metrics.total, metrics.urgent]);

  const simplifiedMetrics = useMemo<MetricCard[]>(
    () => [
      { id: "today", label: "Pra hoje", value: metrics.today, tone: "azul" },
      { id: "overdue", label: "Atrasadas", value: metrics.overdue, tone: "violeta" },
    ],
    [metrics.overdue, metrics.today],
  );

  const compactMetrics = useMemo<MetricCard[]>(
    () => [
      { id: "today", label: "Pra hoje", value: metrics.today, tone: "azul" },
      { id: "overdue", label: "Atrasadas", value: metrics.overdue, tone: "violeta" },
      { id: "urgent", label: "Urgentes", value: metrics.urgent, tone: "rose" },
      { id: "total", label: "Total", value: metrics.total, tone: "amber" },
    ],
    [metrics.overdue, metrics.today, metrics.total, metrics.urgent],
  );

  const isLoading = tasksLoading || categoriesLoading;
  const hasPagination = Boolean(pagination && pagination.totalPages > 1);
  const hasFiltersApplied =
    searchValue.trim().length > 0 ||
    statusFilter !== "ALL" ||
    priorityFilter !== "ALL" ||
    itemTypeFilter !== "ALL" ||
    tagFilters.length > 0 ||
    matrixFilter !== "ALL" ||
    Boolean(dateStart) ||
    Boolean(dateEnd) ||
    selectedCategoryId !== null ||
    buildTaskSortParam(sortRules) !== buildTaskSortParam(DEFAULT_SORT_RULES);

  const openCreateCategory = () => {
    setEditingCategory(null);
    setShowCategoryModal(true);
  };

  const openEditCategory = (category: Category) => {
    setEditingCategory(category);
    setShowCategoryModal(true);
  };

  const closeCategoryModal = () => {
    setShowCategoryModal(false);
    setEditingCategory(null);
  };

  const handleCreateCategory = async (payload: CreateCategoryDTO) => {
    await createCategory(payload);
  };

  const handleUpdateCategory = async (categoryId: string, payload: CreateCategoryDTO) => {
    await updateCategory(categoryId, payload);
  };

  const handleToggleComplete = async (taskId: string) => {
    await toggleTaskCompletion(taskId);
  };

  const handleDeleteTask = async (taskId: string) => {
    const shouldDelete = window.confirm("Deseja remover esta tarefa?");
    if (!shouldDelete) {
      return;
    }

    await deleteTask(taskId);

    if (selectedTaskId === taskId) {
      setSelectedTaskId(null);
    }
  };

  const handleResetFilters = () => {
    setSearchValue("");
    setStatusFilter("ALL");
    setPriorityFilter("ALL");
    setItemTypeFilter("ALL");
    setTagFilters([]);
    setMatrixFilter("ALL");
    setDateStart("");
    setDateEnd("");
    setSelectedCategoryId(null);
    setSortRules(DEFAULT_SORT_RULES);
    setTasksPage(0);
  };

  const handleSearchChange = (value: string) => {
    setSearchValue(value);
    setTasksPage(0);
  };

  const handleStatusChange = (value: string) => {
    setStatusFilter(value as TaskStatus | "ALL");
    setTasksPage(0);
  };

  const handlePriorityChange = (value: string) => {
    setPriorityFilter(value as TaskPriorityType | "ALL");
    setTasksPage(0);
  };

  const handleItemTypeChange = (value: string) => {
    setItemTypeFilter(value as TipoItem | "ALL");
    setTasksPage(0);
  };

  const handleMatrixChange = (value: string) => {
    setMatrixFilter(value as MatrizEisenhower | "ALL");
    setTasksPage(0);
  };

  const handleTagFilterChange = (values: string[]) => {
    setTagFilters(values);
    setTasksPage(0);
  };

  const handleToggleTagFilter = (tagName: string) => {
    const normalizedTagName = tagName.trim().toLowerCase();

    setTagFilters((current) => {
      const alreadySelected = current.some((tag) => tag.trim().toLowerCase() === normalizedTagName);

      if (alreadySelected) {
        return current.filter((tag) => tag.trim().toLowerCase() !== normalizedTagName);
      }

      return [...current, tagName];
    });

    setTasksPage(0);
  };

  const handleDateRangeChange = (value: { startDate?: string; endDate?: string }) => {
    setDateStart(value.startDate ?? "");
    setDateEnd(value.endDate ?? "");
    setTasksPage(0);
  };

  const stopHorizontalDrag = () => {
    const dragState = horizontalDragRef.current;
    if (!dragState.active) {
      return;
    }

    if (dragState.moved) {
      suppressHorizontalClickRef.current = true;
      window.setTimeout(() => {
        suppressHorizontalClickRef.current = false;
      }, 90);
    }

    horizontalDragRef.current = {
      active: false,
      moved: false,
      startX: 0,
      startScrollLeft: 0,
    };

    setIsHorizontalDragging(false);
    document.body.style.userSelect = "";
  };

  const handleHorizontalMouseDown = (event: React.MouseEvent<HTMLDivElement>) => {
    if (event.button !== 0) {
      return;
    }

    const target = event.target as HTMLElement;
    if (target.closest("button, input, textarea, select, a")) {
      return;
    }

    const container = horizontalScrollRef.current;
    if (!container) {
      return;
    }

    horizontalDragRef.current = {
      active: true,
      moved: false,
      startX: event.clientX,
      startScrollLeft: container.scrollLeft,
    };

    setIsHorizontalDragging(true);
    document.body.style.userSelect = "none";
  };

  const handleHorizontalMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const dragState = horizontalDragRef.current;
    if (!dragState.active) {
      return;
    }

    const container = horizontalScrollRef.current;
    if (!container) {
      return;
    }

    event.preventDefault();

    const deltaX = event.clientX - dragState.startX;
    if (Math.abs(deltaX) > 4) {
      horizontalDragRef.current.moved = true;
    }

    container.scrollLeft = dragState.startScrollLeft - deltaX;
  };

  useEffect(() => {
    return () => {
      document.body.style.userSelect = "";
    };
  }, []);

  const renderMetricCards = (cards: MetricCard[], className: string) => (
    <div className={className}>
      {cards.map((card) => (
        <div key={card.id} className={`rounded-xl border p-3 ${METRIC_CARD_CLASSES[card.tone]}`}>
          <p className="text-xs font-semibold uppercase tracking-wide">{card.label}</p>
          <p className="mt-1 text-2xl font-bold">{card.value}</p>
        </div>
      ))}
    </div>
  );

  const renderSearchInput = (placeholder = "Buscar por titulo ou descricao") => (
    <Input
      type="text"
      value={searchValue}
      onChange={(event) => handleSearchChange(event.target.value)}
      placeholder={placeholder}
      className="rounded-xl border-gray-200 px-3 py-2.5 text-sm text-gray-800 focus:border-gray-300 focus:ring-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-slate-500"
    />
  );

  const renderFiltersPanel = (
    options: { includeCategorySelect: boolean; includeSearch: boolean },
    panelClassName = "",
  ) => (
    <div
      className={`rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900 ${panelClassName}`}
    >
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {options.includeSearch && (
          <div className="space-y-1 md:col-span-2 xl:col-span-4">
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
              Busca
            </label>
            {renderSearchInput()}
          </div>
        )}

        <div className="space-y-1">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Status
          </label>
          <IconSelect
            value={statusFilter}
            onChange={handleStatusChange}
            options={statusSelectOptions}
            placeholder="Filtrar por status"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Prioridade
          </label>
          <IconSelect
            value={priorityFilter}
            onChange={handlePriorityChange}
            options={prioritySelectOptions}
            placeholder="Filtrar por prioridade"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Tipo de item
          </label>
          <IconSelect
            value={itemTypeFilter}
            onChange={handleItemTypeChange}
            options={itemTypeSelectOptions}
            placeholder="Filtrar por tipo"
          />
        </div>

        <div className="space-y-1">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Matriz
          </label>
          <IconSelect
            value={matrixFilter}
            onChange={handleMatrixChange}
            options={matrixSelectOptions}
            placeholder="Filtrar por matriz"
          />
        </div>

        {options.includeCategorySelect && (
          <div className="space-y-1">
            <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
              Categoria
            </label>
            <CategorySelect
              categories={filterCategoryOptions}
              value={selectedCategoryId ?? "__ALL__"}
              onChange={(value) => setCategorySelection(value === "__ALL__" ? null : value)}
              placeholder="Todas as categorias"
            />
          </div>
        )}

        <div
          className={`space-y-1 ${
            options.includeCategorySelect
              ? "md:col-span-2 xl:col-span-2"
              : "md:col-span-2 xl:col-span-2"
          }`}
        >
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Intervalo
          </label>
          <TaskDateRangePicker
            startDate={dateStart || undefined}
            endDate={dateEnd || undefined}
            onChange={handleDateRangeChange}
          />
        </div>

        <div className="space-y-1 md:col-span-2 xl:col-span-2">
          <label className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Tags
          </label>
          <TagSelectorInput
            value={tagFilters}
            onChange={handleTagFilterChange}
            availableTags={availableTagOptions}
            placeholder="Filtrar por tags"
          />
        </div>

        <div className="flex flex-wrap items-end gap-2 md:col-span-2 xl:col-span-4">
          <TaskSortBuilder
            value={sortRules}
            onApply={(rules) => {
              setSortRules(rules);
              setTasksPage(0);
            }}
          />

          {hasFiltersApplied && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <FilterX className="h-4 w-4" />
              Limpar
            </button>
          )}
        </div>
      </div>
    </div>
  );

  const renderCompactMetrics = () => (
    <div className="rounded-xl border border-gray-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
      <div className="grid gap-2 text-sm text-gray-700 dark:text-slate-300">
        {compactMetrics.map((metric) => (
          <div key={metric.id} className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2">
              {metric.id === "today" && (
                <Timer className="h-4 w-4 text-blue-600 dark:text-sky-300" />
              )}
              {metric.id === "overdue" && (
                <AlertCircle className="h-4 w-4 text-violet-600 dark:text-violet-300" />
              )}
              {metric.id === "urgent" && (
                <Sparkles className="h-4 w-4 text-rose-600 dark:text-rose-300" />
              )}
              {metric.id === "total" && <ListTodo className="h-4 w-4" />}
              {metric.label}
            </span>
            <span className="font-semibold">{metric.value}</span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderTaskSkeletons = (grid: boolean) => {
    const amount = grid ? 8 : 5;

    return (
      <div
        className={grid ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" : "space-y-3"}
      >
        {Array.from({ length: amount }).map((_, index) => (
          <div
            key={`task-skeleton-${index}`}
            className="rounded-xl border border-gray-200 bg-white p-3 shadow-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <Skeleton className="mb-2 h-4 w-2/3" />
            <Skeleton className="mb-2 h-3 w-full" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        ))}
      </div>
    );
  };

  const renderTaskGroup = (
    title: string,
    items: Task[],
    options: { grid: boolean; emptyText: string },
  ) => {
    if (isLoading) {
      return (
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-gray-800 dark:text-slate-100">{title}</h3>
          {renderTaskSkeletons(options.grid)}
        </section>
      );
    }

    if (items.length === 0) {
      return (
        <section className="space-y-3">
          <h3 className="text-base font-semibold text-gray-800 dark:text-slate-100">{title}</h3>
          <div className="rounded-xl border border-dashed border-gray-300 bg-white/70 px-4 py-8 text-center text-sm text-gray-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
            {options.emptyText}
          </div>
        </section>
      );
    }

    return (
      <section className="space-y-3">
        <h3 className="text-base font-semibold text-gray-800 dark:text-slate-100">{title}</h3>
        <div
          className={
            options.grid ? "grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4" : "space-y-3"
          }
        >
          {items.map((task) => {
            const category = categories.find((item) => item.id === task.categoriaId);

            return (
              <TaskItem
                key={task.id}
                task={task}
                category={category}
                onToggleComplete={() => void handleToggleComplete(task.id)}
                onDelete={() => void handleDeleteTask(task.id)}
                onClick={() => setSelectedTaskId(task.id)}
              />
            );
          })}
        </div>
      </section>
    );
  };

  const renderPagination = () => {
    if (!hasPagination || !pagination) {
      return null;
    }

    return (
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2 text-sm">
        <button
          type="button"
          onClick={() => setTasksPage((current) => Math.max(current - 1, 0))}
          disabled={pagination.first}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          <ChevronLeft className="h-4 w-4" />
          Anterior
        </button>

        <span className="font-medium text-gray-600 dark:text-slate-300">
          Pagina {pagination.number + 1} de {Math.max(pagination.totalPages, 1)}
        </span>

        <button
          type="button"
          onClick={() => setTasksPage((current) => current + 1)}
          disabled={pagination.last}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Proxima
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    );
  };

  const renderTaskSections = (grid: boolean) => (
    <div className="space-y-5">
      {renderTaskGroup("Pendentes", activeTasks, {
        grid,
        emptyText: "Nenhuma tarefa pendente com os filtros atuais.",
      })}
      {renderTaskGroup("Concluidas", completedTasks, {
        grid,
        emptyText: "Nenhuma tarefa concluida neste recorte.",
      })}
      {renderPagination()}
    </div>
  );

  return (
    <div className="flex h-full flex-col bg-gray-50 dark:bg-slate-950">
      <PageHeader
        icon={ListTodo}
        iconBgGradient="from-blue-500 to-indigo-600"
        title="Tarefas"
        subtitle="Organize execucao, prioridades e entregas"
      >
        <div className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-900">
          <Sparkles className="h-4 w-4 text-amber-500" />
          <span className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Layout
          </span>
          <IconSelect
            value={layoutMode}
            onChange={(value) => {
              setLayoutMode(value as TaskLayoutMode);
              setShowFiltersModal(false);
            }}
            options={layoutSelectOptions}
            placeholder="Escolha o layout"
            defaultTriggerIcon={Sparkles}
            className="w-60"
            menuClassName="w-68"
          />
        </div>
      </PageHeader>

      <div
        className={`flex-1 p-4 md:p-5 ${
          layoutMode === "padrao" || layoutMode === "compacto" ? "overflow-hidden" : "overflow-auto"
        }`}
      >
        <div className="mx-auto flex h-full w-full max-w-370 flex-col gap-4">
          <ErrorMessage message={tasksError ?? categoriesError ?? tagsError} />

          {layoutMode === "simplificado" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
                    Visao simplificada
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-slate-400">
                    Controle rapido com filtros no topo e grade de tarefas.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openCreateCategory}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <FolderPlus className="h-4 w-4" />
                    Categoria
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTagManagerModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <TagIcon className="h-4 w-4" />
                    Tags
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQuickTaskModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4" />
                    Nova tarefa
                  </button>
                </div>
              </div>

              {renderMetricCards(simplifiedMetrics, "grid gap-3 sm:grid-cols-2")}

              <div className="flex flex-col gap-2 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">{renderSearchInput()}</div>
                <button
                  type="button"
                  onClick={() => setShowFiltersModal(true)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filtros
                </button>
                {hasFiltersApplied && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <FilterX className="h-4 w-4" />
                    Limpar
                  </button>
                )}
              </div>

              {renderTaskSections(true)}
            </div>
          )}

          {layoutMode === "horizontal" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
                    Fluxo horizontal
                  </h2>
                  <p className="text-sm text-gray-600 dark:text-slate-400">
                    Estilo tipo TickTick para navegar categorias como trilhas.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={openCreateCategory}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <FolderPlus className="h-4 w-4" />
                    Categoria
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTagManagerModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <TagIcon className="h-4 w-4" />
                    Tags
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowQuickTaskModal(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4" />
                    Nova tarefa
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 md:flex-row md:items-center">
                <div className="min-w-0 flex-1">
                  {renderSearchInput("Buscar tarefas no fluxo horizontal")}
                </div>
                <button
                  type="button"
                  onClick={() => setShowFiltersModal(true)}
                  className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                  Filtros
                </button>
                {hasFiltersApplied && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                  >
                    <FilterX className="h-4 w-4" />
                    Limpar
                  </button>
                )}
              </div>

              {isLoading ? (
                <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                  {renderTaskSkeletons(true)}
                </div>
              ) : boardColumns.length === 0 ? (
                <div className="rounded-xl border border-dashed border-gray-300 bg-white/70 px-4 py-8 text-center text-sm text-gray-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
                  Nao ha colunas para exibir com os filtros atuais.
                </div>
              ) : (
                <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                  <div className="mb-3 flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-slate-200">
                      <Grid2x2 className="h-4 w-4" />
                      Colunas de tarefas
                    </span>
                    <span className="text-xs text-gray-500 dark:text-slate-400">
                      Arraste com o mouse para navegar pelas categorias
                    </span>
                  </div>

                  <div
                    ref={horizontalScrollRef}
                    onMouseDown={handleHorizontalMouseDown}
                    onMouseMove={handleHorizontalMouseMove}
                    onMouseUp={stopHorizontalDrag}
                    onMouseLeave={stopHorizontalDrag}
                    className={`overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                      isHorizontalDragging ? "cursor-grabbing" : "cursor-grab"
                    }`}
                  >
                    <div className="flex min-w-max gap-4">
                      {boardColumns.map((column) => (
                        <section
                          key={column.category.id}
                          className="w-[320px] rounded-xl border border-gray-200 bg-gray-50 p-3 dark:border-slate-700 dark:bg-slate-950"
                        >
                          <header className="flex items-center justify-between gap-2 border-b border-gray-200 pb-3 dark:border-slate-700">
                            <div className="flex min-w-0 items-center gap-2">
                              <span
                                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-white"
                                style={{ backgroundColor: column.category.cor }}
                              >
                                <CategoryIcon iconName={column.category.icon} className="h-4 w-4" />
                              </span>
                              <h3 className="truncate text-sm font-semibold text-gray-900 dark:text-slate-100">
                                {column.category.nome}
                              </h3>
                            </div>
                            <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-semibold text-gray-700 dark:bg-slate-700 dark:text-slate-200">
                              {column.tasks.length}
                            </span>
                          </header>

                          <div className="mt-3 space-y-2">
                            {column.tasks.length === 0 ? (
                              <div className="rounded-lg border border-dashed border-gray-300 px-3 py-4 text-center text-xs text-gray-500 dark:border-slate-700 dark:text-slate-400">
                                Sem tarefas
                              </div>
                            ) : (
                              column.tasks.map((task) => (
                                <button
                                  key={task.id}
                                  type="button"
                                  onClick={() => {
                                    if (suppressHorizontalClickRef.current) {
                                      return;
                                    }

                                    setSelectedTaskId(task.id);
                                  }}
                                  className="w-full rounded-lg border border-gray-200 bg-white p-3 text-left transition-colors hover:border-blue-300 hover:bg-blue-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-sky-600 dark:hover:bg-sky-900/20"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <p className="line-clamp-2 text-sm font-semibold text-gray-900 dark:text-slate-100">
                                      {task.titulo}
                                    </p>
                                    {task.status === TaskStatusValues.CONCLUIDO ? (
                                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                                    ) : (
                                      <CircleDashed className="h-4 w-4 shrink-0 text-slate-400" />
                                    )}
                                  </div>

                                  {task.desc && (
                                    <p className="mt-1 line-clamp-2 text-xs text-gray-600 dark:text-slate-400">
                                      {task.desc}
                                    </p>
                                  )}

                                  {(task.subtasks ?? []).length > 0 && (
                                    <div className="mt-2 space-y-1 rounded-md border border-gray-200 bg-gray-50 p-2 dark:border-slate-700 dark:bg-slate-950">
                                      {(task.subtasks ?? []).slice(0, 4).map((subtask) => (
                                        <div
                                          key={subtask.id}
                                          className="flex items-center gap-1.5 text-[11px] text-gray-600 dark:text-slate-300"
                                        >
                                          {subtask.completed ? (
                                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                                          ) : (
                                            <Circle className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                          )}
                                          <span
                                            className={`truncate ${
                                              subtask.completed
                                                ? "text-gray-400 line-through dark:text-slate-500"
                                                : ""
                                            }`}
                                          >
                                            {subtask.title}
                                          </span>
                                        </div>
                                      ))}

                                      {(task.subtasks?.length ?? 0) > 4 && (
                                        <p className="text-[11px] font-medium text-gray-500 dark:text-slate-400">
                                          +{(task.subtasks?.length ?? 0) - 4} subtarefas
                                        </p>
                                      )}
                                    </div>
                                  )}

                                  <div className="mt-2 flex items-center justify-between text-[11px] font-medium text-gray-500 dark:text-slate-400">
                                    <span>{task.subtasks?.length ?? 0} subtarefas</span>
                                    <span>
                                      {task.status === TaskStatusValues.CONCLUIDO
                                        ? "Concluida"
                                        : "Pendente"}
                                    </span>
                                  </div>
                                </button>
                              ))
                            )}
                          </div>
                        </section>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {renderPagination()}
            </div>
          )}

          {(layoutMode === "padrao" || layoutMode === "compacto") && (
            <div className="grid min-h-0 flex-1 gap-4 lg:grid-cols-[minmax(250px,300px)_minmax(0,1fr)]">
              <aside className="min-h-0 min-w-0 space-y-3 lg:sticky lg:top-0 lg:max-h-full lg:self-start lg:overflow-y-auto lg:border-r lg:border-gray-200 lg:pr-4 janus-scrollbar dark:lg:border-slate-700">
                {layoutMode === "padrao"
                  ? renderMetricCards(standardMetrics, "grid gap-3")
                  : renderCompactMetrics()}

                {layoutMode === "padrao" && (
                  <div className="grid gap-2">
                    <button
                      type="button"
                      onClick={openCreateCategory}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-violet-700"
                    >
                      <FolderPlus className="h-4 w-4" />
                      Nova categoria
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowTagManagerModal(true)}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      <TagIcon className="h-4 w-4" />
                      Gerenciar tags
                    </button>
                  </div>
                )}

                <CategoryFilter
                  categories={categories}
                  selectedCategoryId={selectedCategoryId}
                  onSelectCategory={setCategorySelection}
                  taskCounts={taskCounts}
                  onEditCategory={openEditCategory}
                />
              </aside>

              <section className="min-h-0 min-w-0 flex-1 space-y-4 overflow-y-auto pb-6 lg:pl-2 lg:pr-1 janus-scrollbar">
                <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-slate-900">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="truncate text-lg font-semibold text-gray-900 dark:text-slate-100">
                        {selectedCategory ? selectedCategory.nome : "Todas as tarefas"}
                      </h2>
                      <p className="text-sm text-gray-600 dark:text-slate-400">
                        {layoutMode === "compacto"
                          ? "Visao compacta com filtros em modal para foco total."
                          : "Visao completa com categorias, filtros e fluxo de execucao."}
                      </p>
                    </div>

                    {layoutMode === "compacto" && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={openCreateCategory}
                          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                          <FolderPlus className="h-4 w-4" />
                          Categoria
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowTagManagerModal(true)}
                          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                        >
                          <TagIcon className="h-4 w-4" />
                          Tags
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowQuickTaskModal(true)}
                          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-700"
                        >
                          <Plus className="h-4 w-4" />
                          Tarefa
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {layoutMode === "compacto" && (
                  <div className="flex flex-col gap-2 md:flex-row md:items-center">
                    <div className="min-w-0 flex-1">
                      {renderSearchInput("Buscar tarefas no modo compacto")}
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowFiltersModal(true)}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                    >
                      <SlidersHorizontal className="h-4 w-4" />
                      Filtros
                    </button>
                    {hasFiltersApplied && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        <FilterX className="h-4 w-4" />
                        Limpar
                      </button>
                    )}
                  </div>
                )}

                {layoutMode === "padrao" && (
                  <>
                    <div className="space-y-2">
                      <button
                        type="button"
                        onClick={() =>
                          setIsStandardFiltersCollapsed((currentCollapsed) => !currentCollapsed)
                        }
                        className="inline-flex w-full items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        <span className="inline-flex items-center gap-2">
                          <SlidersHorizontal className="h-4 w-4" />
                          Filtros
                        </span>
                        <ChevronDown
                          className={`h-4 w-4 transition-transform ${
                            isStandardFiltersCollapsed ? "-rotate-90" : "rotate-0"
                          }`}
                        />
                      </button>

                      <AnimatePresence initial={false}>
                        {!isStandardFiltersCollapsed && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            {renderFiltersPanel({
                              includeCategorySelect: false,
                              includeSearch: true,
                            })}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <AddTaskForm
                      categories={categories}
                      onAdd={createTask}
                      onAddTagToTask={createAndAttachTag}
                      onAddSubtaskToTask={createSubtask}
                      availableTagOptions={availableTagOptions}
                      storageKey={ADD_TASK_DEFAULT_STORAGE_KEY}
                    />
                  </>
                )}

                {renderTaskSections(false)}
              </section>
            </div>
          )}
        </div>
      </div>

      <AddCategoryModal
        isOpen={showCategoryModal}
        onClose={closeCategoryModal}
        onCreate={handleCreateCategory}
        onUpdate={handleUpdateCategory}
        categoryToEdit={editingCategory}
      />

      {showQuickTaskModal && (
        <AddTaskForm
          categories={categories}
          onAdd={createTask}
          onAddTagToTask={createAndAttachTag}
          onAddSubtaskToTask={createSubtask}
          availableTagOptions={availableTagOptions}
          defaultOpen
          hideLauncher
          onClose={() => setShowQuickTaskModal(false)}
          storageKey={ADD_TASK_QUICK_STORAGE_KEY}
        />
      )}

      <TaskDetailModal
        task={selectedTask}
        categories={categories}
        category={categories.find((category) => category.id === selectedTask?.categoriaId)}
        onClose={() => setSelectedTaskId(null)}
        onUpdateTask={updateTask}
        onCreateSubtask={createSubtask}
        onToggleSubtask={toggleSubtask}
        onDeleteSubtask={deleteSubtask}
        onCreateTag={createAndAttachTag}
        onDetachTag={detachTagFromTask}
        onLoadTags={loadTaskTags}
      />

      <AnimatePresence>
        {showTagManagerModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
            onClick={() => setShowTagManagerModal(false)}
          >
            <motion.div
              initial={{ y: 16, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 16, opacity: 0, scale: 0.98 }}
              className="w-full max-w-2xl rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-slate-300">
                  Gestao global de tags
                </h3>
                <button
                  type="button"
                  onClick={() => setShowTagManagerModal(false)}
                  className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <TagManagerPanel
                tags={globalTags}
                loading={tagsLoading}
                selectedTags={tagFilters}
                onToggleFilterTag={handleToggleTagFilter}
                onCreateTag={createGlobalTag}
                onUpdateTag={updateGlobalTag}
                onDeleteTag={deleteGlobalTag}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {layoutMode !== "padrao" && showFiltersModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-40 flex items-center justify-center bg-black/45 p-4 backdrop-blur-sm"
            onClick={() => setShowFiltersModal(false)}
          >
            <motion.div
              initial={{ y: 16, opacity: 0, scale: 0.98 }}
              animate={{ y: 0, opacity: 1, scale: 1 }}
              exit={{ y: 16, opacity: 0, scale: 0.98 }}
              className="w-full max-w-4xl rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl dark:border-slate-700 dark:bg-slate-900"
              onClick={(event) => event.stopPropagation()}
            >
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-slate-300">
                  Filtros de tarefas
                </h3>
                <button
                  type="button"
                  onClick={() => setShowFiltersModal(false)}
                  className="rounded-lg p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {renderFiltersPanel(
                { includeCategorySelect: true, includeSearch: false },
                "shadow-none",
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
