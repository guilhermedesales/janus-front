import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, Check } from "lucide-react";
import type { Category } from "../../../types/focus.types";
import CategoryIcon from "./CategoryIcon";

interface CategorySelectProps {
  categories: Category[];
  value: string;
  onChange: (categoryId: string) => void;
  placeholder?: string;
  required?: boolean;
}

export default function CategorySelect({
  categories,
  value,
  onChange,
  placeholder = "Escolha uma categoria...",
  required = false,
}: CategorySelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const selectedCategory = categories.find((c) => c.id === value);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`flex w-full items-center justify-between rounded-xl border-2 px-4 py-3 text-left text-base transition-all dark:bg-slate-900 ${
          isOpen
            ? "border-blue-500 shadow-sm dark:border-sky-500"
            : "border-gray-200 hover:border-gray-300 dark:border-slate-700 dark:hover:border-slate-500"
        }`}
      >
        <div className="flex items-center gap-3 flex-1">
          {selectedCategory ? (
            <>
              <div
                className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: selectedCategory.cor + "20" }}
              >
                <CategoryIcon
                  iconName={selectedCategory.icon}
                  className="w-4 h-4"
                  style={{ color: selectedCategory.cor }}
                />
              </div>
              <span className="font-semibold" style={{ color: selectedCategory.cor }}>
                <span className="block max-w-44 truncate">{selectedCategory.nome}</span>
              </span>
            </>
          ) : (
            <span className="text-gray-500 dark:text-slate-400">{placeholder}</span>
          )}
        </div>
        <ChevronDown
          className={`w-5 h-5 text-gray-400 transition-transform dark:text-slate-500 ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute z-50 mt-2 max-h-60 w-full overflow-y-auto rounded-xl border-2 border-gray-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
          >
            {categories.length === 0 ? (
              <div className="p-4 text-center text-sm text-gray-500 dark:text-slate-400">
                Nenhuma categoria disponível
              </div>
            ) : (
              <div className="py-2">
                {categories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    onClick={() => {
                      onChange(category.id);
                      setIsOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 px-4 py-3 transition-colors hover:bg-gray-50 dark:hover:bg-slate-800 ${
                      value === category.id ? "bg-blue-50 dark:bg-sky-900/30" : ""
                    }`}
                  >
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: category.cor + "20" }}
                    >
                      <CategoryIcon
                        iconName={category.icon}
                        className="w-5 h-5"
                        style={{ color: category.cor }}
                      />
                    </div>
                    <span
                      className="flex-1 truncate text-left font-semibold"
                      style={{ color: category.cor }}
                    >
                      {category.nome}
                    </span>
                    {value === category.id && (
                      <Check className="w-5 h-5 text-blue-600 dark:text-sky-300" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {required && !value && (
        <input
          type="text"
          required
          value={value}
          onChange={() => {}}
          className="absolute opacity-0 pointer-events-none"
          tabIndex={-1}
        />
      )}
    </div>
  );
}
