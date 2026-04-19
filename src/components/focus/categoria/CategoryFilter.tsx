import type { Category } from "../../../types/focus.types";
import CategoryIcon from "./CategoryIcon";
import { ListTodo, PenSquare } from "lucide-react";

interface CategoryFilterProps {
  categories: Category[];
  selectedCategoryId: string | null;
  onSelectCategory: (id: string | null) => void;
  taskCounts: Record<string, number>;
  onEditCategory?: (category: Category) => void;
}

export default function CategoryFilter({
  categories,
  selectedCategoryId,
  onSelectCategory,
  taskCounts,
  onEditCategory,
}: CategoryFilterProps) {
  const totalTasks = Object.values(taskCounts).reduce((sum, count) => sum + count, 0);

  return (
    <div className="space-y-3">
      <h3 className="px-1 text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
        Categorias
      </h3>

      <div className="space-y-2.5">
        {/* All Tasks */}
        <button
          type="button"
          onClick={() => onSelectCategory(null)}
          className={`
            group flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left shadow-sm transition-all duration-200
            ${
              selectedCategoryId === null
                ? "border-blue-200 bg-blue-50 text-blue-700 dark:border-sky-700/60 dark:bg-sky-900/35 dark:text-sky-200"
                : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500"
            }
          `}
        >
          <span className="flex min-w-0 items-center gap-2">
            <ListTodo className="h-4 w-4 shrink-0" />
            <span className="truncate font-medium">Todas as tarefas</span>
          </span>
          <span
            className={`
            shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold
            ${
              selectedCategoryId === null
                ? "bg-blue-100 text-blue-700 dark:bg-sky-900/50 dark:text-sky-200"
                : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-300"
            }
          `}
          >
            {totalTasks}
          </span>
        </button>

        {/* Category Items */}
        {categories.map((category) => {
          const count = taskCounts[category.id] || 0;
          const isSelected = selectedCategoryId === category.id;

          return (
            <div key={category.id} className="flex min-w-0 items-stretch gap-2">
              <button
                type="button"
                onClick={() => onSelectCategory(category.id)}
                className={`
                  flex min-w-0 flex-1 items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left shadow-sm transition-all duration-200
                  ${
                    isSelected
                      ? "border-blue-200 bg-blue-50 font-medium dark:border-sky-700/60 dark:bg-sky-900/35"
                      : "border-gray-200 bg-white text-gray-700 hover:border-gray-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-slate-500"
                  }
                `}
                style={isSelected ? { color: category.cor } : {}}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <CategoryIcon iconName={category.icon} className="h-4 w-4 shrink-0" size={16} />
                  <span className="truncate font-medium">{category.nome}</span>
                </span>

                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold text-white"
                  style={{ backgroundColor: category.cor }}
                >
                  {count}
                </span>
              </button>

              {onEditCategory && (
                <button
                  type="button"
                  onClick={() => onEditCategory(category)}
                  className="shrink-0 rounded-xl border border-gray-200 bg-white px-2 text-gray-400 transition-colors hover:border-gray-300 hover:text-gray-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400 dark:hover:border-slate-500 dark:hover:text-slate-200"
                  aria-label={`Editar categoria ${category.nome}`}
                  title="Editar categoria"
                >
                  <PenSquare className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
