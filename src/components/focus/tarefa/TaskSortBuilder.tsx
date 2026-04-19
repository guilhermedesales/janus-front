import { useCallback, useMemo, useRef, useState, type RefObject } from "react";
import { Reorder, useDragControls } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  Plus,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import type { TaskSortField, TaskSortRule } from "../../../types/focus.types";
import { TaskSortField as TaskSortFieldValues } from "../../../types/focus.types";
import { buildTaskSortParam } from "./taskSortUtils";
import AnchoredPopover from "../../ui/AnchoredPopover";

const FIELD_LABELS: Record<TaskSortField, string> = {
  [TaskSortFieldValues.TITULO]: "Titulo",
  [TaskSortFieldValues.PRIORIDADE]: "Prioridade",
  [TaskSortFieldValues.STATUS]: "Status",
  [TaskSortFieldValues.MATRIZ]: "Matriz",
};

const ALL_FIELDS: TaskSortField[] = [
  TaskSortFieldValues.TITULO,
  TaskSortFieldValues.PRIORIDADE,
  TaskSortFieldValues.STATUS,
  TaskSortFieldValues.MATRIZ,
];

interface TaskSortBuilderProps {
  value: TaskSortRule[];
  onApply: (rules: TaskSortRule[]) => void;
}

interface SortableRuleItemProps {
  rule: TaskSortRule;
  index: number;
  activeListRef: RefObject<HTMLDivElement | null>;
  onToggleDirection: (field: TaskSortField) => void;
  onRemoveRule: (field: TaskSortField) => void;
}

function getDefaultRules(rules: TaskSortRule[]): TaskSortRule[] {
  if (rules.length > 0) {
    return [...rules];
  }

  return [{ field: TaskSortFieldValues.TITULO, direction: "asc" }];
}

function SortableRuleItem({
  rule,
  index,
  activeListRef,
  onToggleDirection,
  onRemoveRule,
}: SortableRuleItemProps) {
  const dragControls = useDragControls();

  return (
    <Reorder.Item
      value={rule}
      dragListener={false}
      dragControls={dragControls}
      dragConstraints={activeListRef}
      dragElastic={0}
      dragMomentum={false}
      whileDrag={{ scale: 1.01 }}
      className="group flex items-center gap-2 rounded-xl border border-indigo-200 bg-white px-3 py-2.5 dark:border-indigo-700/60 dark:bg-slate-900"
    >
      <button
        type="button"
        aria-label="Arrastar regra"
        onPointerDown={(event) => dragControls.start(event)}
        className="cursor-grab rounded-lg p-1 text-gray-400 transition-colors group-hover:bg-gray-100 group-hover:text-gray-600 active:cursor-grabbing dark:text-slate-500 dark:group-hover:bg-slate-800 dark:group-hover:text-slate-200"
      >
        <GripVertical className="h-4 w-4" />
      </button>

      <span className="rounded-md bg-indigo-100 px-2 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-900/45 dark:text-indigo-200">
        {index + 1}
      </span>

      <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray-800 dark:text-slate-100">
        {FIELD_LABELS[rule.field]}
      </span>

      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onToggleDirection(rule.field)}
        className="rounded-lg border border-gray-200 bg-white p-1.5 text-gray-600 transition-colors hover:bg-gray-100 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        title={rule.direction === "asc" ? "Crescente" : "Decrescente"}
      >
        {rule.direction === "asc" ? (
          <ArrowUp className="h-4 w-4 text-emerald-500" />
        ) : (
          <ArrowDown className="h-4 w-4 text-red-500" />
        )}
      </button>

      <button
        type="button"
        onPointerDown={(event) => event.stopPropagation()}
        onClick={() => onRemoveRule(rule.field)}
        className="rounded-lg p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-500 focus:outline-none dark:text-slate-500 dark:hover:bg-red-900/30 dark:hover:text-red-300"
        title="Remover"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </Reorder.Item>
  );
}

export default function TaskSortBuilder({ value, onApply }: TaskSortBuilderProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftRules, setDraftRules] = useState<TaskSortRule[]>(getDefaultRules(value));
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const activeListRef = useRef<HTMLDivElement | null>(null);

  const resetDraft = useCallback(() => {
    setDraftRules(getDefaultRules(value));
  }, [value]);

  const availableFields = useMemo(
    () => ALL_FIELDS.filter((field) => !draftRules.some((rule) => rule.field === field)),
    [draftRules],
  );

  const hasPendingChanges = buildTaskSortParam(draftRules) !== buildTaskSortParam(value);

  const toggleDirection = (field: TaskSortField) => {
    setDraftRules((current) =>
      current.map((rule) =>
        rule.field === field
          ? {
              ...rule,
              direction: rule.direction === "asc" ? "desc" : "asc",
            }
          : rule,
      ),
    );
  };

  const removeRule = (field: TaskSortField) => {
    setDraftRules((current) => {
      const next = current.filter((rule) => rule.field !== field);
      return getDefaultRules(next);
    });
  };

  const addRule = (field: TaskSortField) => {
    if (draftRules.some((rule) => rule.field === field)) {
      return;
    }

    setDraftRules((current) => [...current, { field, direction: "asc" }]);
  };

  const closePanel = () => {
    setIsOpen(false);
    resetDraft();
  };

  return (
    <div className="relative inline-flex">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => {
          if (isOpen) {
            closePanel();
            return;
          }

          setDraftRules(getDefaultRules(value));
          setIsOpen(true);
        }}
        className={`inline-flex h-10 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors focus:outline-none ${
          value.length > 0
            ? "border-indigo-300 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-600/50 dark:bg-indigo-900/30 dark:text-indigo-200 dark:hover:bg-indigo-900/50"
            : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        }`}
      >
        <SlidersHorizontal className="h-4 w-4" />
        <span>Ordenar</span>
        <span className="rounded-full bg-white/80 px-2 py-0.5 text-xs dark:bg-slate-800">
          {value.length}
        </span>
      </button>

      <AnchoredPopover
        isOpen={isOpen}
        anchorRef={triggerRef}
        onClose={closePanel}
        zIndex={80}
        className="w-[min(92vw,420px)] overflow-y-auto rounded-2xl border border-gray-200 bg-white p-4 shadow-2xl janus-scrollbar dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wide text-gray-700 dark:text-slate-200">
            Ordenar tarefas
          </h3>
          <button
            type="button"
            onClick={closePanel}
            className="rounded-lg p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus:outline-none dark:hover:bg-slate-800 dark:hover:text-slate-200"
            aria-label="Fechar ordenar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 transition-colors dark:border-indigo-700/60 dark:bg-indigo-950/35">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Ativas (arraste para reordenar)
          </p>

          <div ref={activeListRef} className="max-h-60 overflow-y-auto pr-1 janus-scrollbar">
            <Reorder.Group
              axis="y"
              values={draftRules}
              onReorder={(nextRules) => setDraftRules(getDefaultRules(nextRules))}
              className="space-y-2"
            >
              {draftRules.map((rule, index) => (
                <SortableRuleItem
                  key={rule.field}
                  rule={rule}
                  index={index}
                  activeListRef={activeListRef}
                  onToggleDirection={toggleDirection}
                  onRemoveRule={removeRule}
                />
              ))}
            </Reorder.Group>
          </div>
        </div>

        <div className="mt-3 border-t border-dashed border-gray-300 pt-3 dark:border-slate-700">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
            Inativas (clique para ativar)
          </p>

          <div className="space-y-1.5">
            {availableFields.map((field) => (
              <button
                key={field}
                type="button"
                onClick={() => addRule(field)}
                className="flex w-full items-center gap-2 rounded-lg border border-dashed border-gray-300 bg-gray-50 px-3 py-2 text-left text-gray-500 transition-colors hover:border-gray-400 hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-400 dark:hover:border-slate-500 dark:hover:bg-slate-800"
                title="Ativar campo"
              >
                <Plus className="h-4 w-4" />
                <span className="text-sm font-medium">{FIELD_LABELS[field]}</span>
              </button>
            ))}

            {availableFields.length === 0 && (
              <p className="rounded-lg border border-dashed border-gray-300 px-3 py-2 text-xs text-gray-500 dark:border-slate-700 dark:text-slate-400">
                Todos os campos ja estao ativos.
              </p>
            )}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2">
          <button
            type="button"
            onClick={closePanel}
            className="flex-1 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-600 transition-colors hover:bg-gray-100 focus:outline-none dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={() => {
              onApply(draftRules);
              setIsOpen(false);
            }}
            disabled={!hasPendingChanges}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-blue-500 to-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:from-blue-600 hover:to-indigo-700 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 dark:from-sky-500 dark:to-blue-600 dark:hover:from-sky-400 dark:hover:to-blue-500"
          >
            <Check className="h-4 w-4" />
            Aplicar
          </button>
        </div>
      </AnchoredPopover>
    </div>
  );
}
