import { useEffect, useMemo, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import SelectDropdownList, { type SelectDropdownOption } from "./SelectDropdownList";

export interface IconSelectOption extends SelectDropdownOption {
  triggerIcon?: LucideIcon;
}

interface IconSelectProps {
  value: string;
  onChange: (value: string) => void;
  options: IconSelectOption[];
  placeholder: string;
  defaultTriggerIcon?: LucideIcon;
  className?: string;
  menuClassName?: string;
}

export default function IconSelect({
  value,
  onChange,
  options,
  placeholder,
  defaultTriggerIcon,
  className = "",
  menuClassName = "",
}: IconSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const selectedOption = useMemo(
    () => options.find((option) => option.value === value),
    [options, value],
  );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen]);

  const TriggerIcon = selectedOption?.triggerIcon ?? selectedOption?.icon ?? defaultTriggerIcon;

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className={`flex w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm transition-colors dark:border-slate-600 dark:bg-slate-900 ${
          isOpen
            ? "border-blue-500 shadow-sm dark:border-sky-500"
            : "hover:border-gray-300 dark:hover:border-slate-500"
        }`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {TriggerIcon ? (
            <TriggerIcon className="h-4 w-4 shrink-0 text-gray-500 dark:text-slate-300" />
          ) : (
            <span className="h-2 w-2 shrink-0 rounded-full bg-gray-300 dark:bg-slate-500" />
          )}

          <span
            className={`truncate text-left ${
              selectedOption
                ? "text-gray-700 dark:text-slate-100"
                : "text-gray-400 dark:text-slate-500"
            }`}
          >
            {selectedOption?.label ?? placeholder}
          </span>
        </span>

        <ChevronDown
          className={`h-4 w-4 shrink-0 text-gray-400 transition-transform dark:text-slate-500 ${
            isOpen ? "rotate-180" : ""
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.16 }}
            className={`absolute left-0 top-[calc(100%+8px)] z-40 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900 ${menuClassName}`}
          >
            <SelectDropdownList
              options={options}
              selectedValue={value}
              onSelect={(nextValue) => {
                onChange(nextValue);
                setIsOpen(false);
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
