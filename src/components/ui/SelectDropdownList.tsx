import type { LucideIcon } from "lucide-react";
import { Check } from "lucide-react";

export interface SelectDropdownOption {
  value: string;
  label: string;
  description?: string;
  icon?: LucideIcon;
}

interface SelectDropdownListProps {
  options: SelectDropdownOption[];
  selectedValue: string;
  onSelect: (value: string) => void;
  emptyMessage?: string;
}

export default function SelectDropdownList({
  options,
  selectedValue,
  onSelect,
  emptyMessage = "Nenhuma opcao disponivel",
}: SelectDropdownListProps) {
  if (options.length === 0) {
    return (
      <div className="px-3 py-4 text-center text-xs text-gray-500 dark:text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="max-h-64 overflow-y-auto p-1.5">
      {options.map((option) => {
        const OptionIcon = option.icon;
        const isSelected = option.value === selectedValue;

        return (
          <button
            key={option.value || "__empty__"}
            type="button"
            onClick={() => onSelect(option.value)}
            className={`mb-1 flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left transition-colors last:mb-0 ${
              isSelected
                ? "bg-blue-50 text-blue-700 dark:bg-sky-900/35 dark:text-sky-200"
                : "text-gray-700 hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            {OptionIcon ? (
              <OptionIcon className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gray-300 dark:bg-slate-600" />
            )}

            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{option.label}</span>
              {option.description && (
                <span className="mt-0.5 block text-xs text-gray-500 dark:text-slate-400">
                  {option.description}
                </span>
              )}
            </span>

            {isSelected && <Check className="h-4 w-4 shrink-0" />}
          </button>
        );
      })}
    </div>
  );
}
