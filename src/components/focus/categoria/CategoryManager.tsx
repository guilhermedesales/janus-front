import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Plus, X, Trash2 } from "lucide-react";
import type { Category, CreateCategoryDTO } from "../../../types/focus.types";
import CategoryIcon from "./CategoryIcon";
import { AVAILABLE_CATEGORY_ICONS } from "./categoryIconOptions";

interface CategoryManagerProps {
  categories: Category[];
  onCreateCategory: (data: CreateCategoryDTO) => Promise<Category | null | void>;
  onDeleteCategory: (id: string) => Promise<boolean | void>;
}

const PRESET_COLORS = [
  "#3B82F6", // blue
  "#10B981", // green
  "#F59E0B", // amber
  "#EF4444", // red
  "#8B5CF6", // purple
  "#EC4899", // pink
  "#06B6D4", // cyan
  "#F97316", // orange
  "#84CC16", // lime
  "#6366F1", // indigo
];

export default function CategoryManager({
  categories,
  onCreateCategory,
  onDeleteCategory,
}: CategoryManagerProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [name, setName] = useState("");
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);
  const [selectedIcon, setSelectedIcon] = useState<string>(AVAILABLE_CATEGORY_ICONS[0]);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) return;

    setLoading(true);
    try {
      await onCreateCategory({
        nome: name.trim(),
        cor: selectedColor,
        icon: selectedIcon,
      });

      // Reset form
      setName("");
      setSelectedColor(PRESET_COLORS[0]);
      setSelectedIcon(AVAILABLE_CATEGORY_ICONS[0]);
      setIsFormOpen(false);
    } catch (error) {
      console.error("Erro ao criar categoria:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-slate-100">
          Gerenciar Categorias
        </h3>
        {!isFormOpen && (
          <button
            onClick={() => setIsFormOpen(true)}
            className="flex items-center gap-2 rounded-lg bg-blue-500 px-4 py-2 text-white transition-colors hover:bg-blue-600 dark:bg-sky-500 dark:hover:bg-sky-400"
          >
            <Plus className="w-4 h-4" />
            <span>Nova Categoria</span>
          </button>
        )}
      </div>

      {/* Create Form */}
      <AnimatePresence>
        {isFormOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="rounded-xl border border-gray-200 bg-white p-6 shadow-lg dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center justify-between mb-4">
              <h4 className="font-semibold text-gray-900 dark:text-slate-100">Nova Categoria</h4>
              <button
                onClick={() => setIsFormOpen(false)}
                className="text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Name */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300">
                  Nome da Categoria
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Trabalho, Pessoal, Estudos..."
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:border-transparent focus:ring-2 focus:ring-blue-500 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
                  required
                  autoFocus
                />
              </div>

              {/* Icon Selector */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300">
                  Ícone
                </label>
                <div className="grid grid-cols-8 gap-2">
                  {AVAILABLE_CATEGORY_ICONS.map((iconName) => (
                    <button
                      key={iconName}
                      type="button"
                      onClick={() => setSelectedIcon(iconName)}
                      className={`
                          w-10 h-10 rounded-lg flex items-center justify-center transition-all
                          ${
                            selectedIcon === iconName
                              ? "bg-blue-100 border-2 border-blue-500"
                              : "border border-gray-200 bg-gray-50 hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700"
                          }
                        `}
                    >
                      <CategoryIcon
                        iconName={iconName}
                        className="w-5 h-5 text-gray-700 dark:text-slate-200"
                      />
                    </button>
                  ))}
                </div>
              </div>

              {/* Color Selector */}
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-slate-300">
                  Cor
                </label>
                <div className="grid grid-cols-10 gap-2">
                  {PRESET_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setSelectedColor(color)}
                      className={`
                        w-10 h-10 rounded-lg transition-all
                        ${
                          selectedColor === color
                            ? "ring-2 ring-offset-2 ring-gray-400 scale-110"
                            : "hover:scale-105"
                        }
                      `}
                      style={{ backgroundColor: color }}
                    />
                  ))}
                </div>
              </div>

              {/* Preview */}
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 dark:border-slate-700 dark:bg-slate-800">
                <p className="mb-2 text-xs text-gray-600 dark:text-slate-400">Visualização:</p>
                <div
                  className="inline-flex items-center gap-2 px-3 py-2 rounded-lg text-white font-medium"
                  style={{ backgroundColor: selectedColor }}
                >
                  <CategoryIcon iconName={selectedIcon} className="w-4 h-4" size={16} />
                  <span>{name || "Nome da Categoria"}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={loading || !name.trim()}
                  className="flex-1 rounded-lg bg-blue-500 py-2 font-medium text-white transition-colors hover:bg-blue-600 disabled:cursor-not-allowed disabled:bg-gray-300 dark:bg-sky-500 dark:hover:bg-sky-400 dark:disabled:bg-slate-700"
                >
                  {loading ? "Criando..." : "Criar Categoria"}
                </button>
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="rounded-lg bg-gray-100 px-6 py-2 font-medium text-gray-700 transition-colors hover:bg-gray-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Categories List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {categories.map((category) => (
          <motion.div
            key={category.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="group rounded-lg border border-gray-200 bg-white p-4 transition-all hover:shadow-md dark:border-slate-700 dark:bg-slate-900"
          >
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-lg flex items-center justify-center text-white"
                style={{ backgroundColor: category.cor }}
              >
                <CategoryIcon iconName={category.icon} className="w-6 h-6" size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <h4 className="truncate font-semibold text-gray-900 dark:text-slate-100">
                  {category.nome}
                </h4>
              </div>
              <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button
                  onClick={() => onDeleteCategory(category.id)}
                  className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-400 dark:hover:bg-red-900/35 dark:hover:text-red-200"
                  title="Deletar categoria"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {categories.length === 0 && (
        <div className="py-12 text-center text-gray-500 dark:text-slate-400">
          <p>Nenhuma categoria criada ainda.</p>
          <p className="text-sm mt-1">Clique em "Nova Categoria" para começar!</p>
        </div>
      )}
    </div>
  );
}
