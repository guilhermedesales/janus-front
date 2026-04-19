import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, FolderPlus, PenSquare, Pipette, Search } from "lucide-react";
import CategoryIcon from "./CategoryIcon";
import { AVAILABLE_CATEGORY_ICONS, CATEGORY_ICON_GROUPS } from "./categoryIconOptions";
import type { Category, CreateCategoryDTO } from "../../../types/focus.types";

const CATEGORY_NAME_MAX_LENGTH = 42;
const CATEGORY_DESCRIPTION_MAX_LENGTH = 220;

const PRESET_COLORS = [
  "#3B82F6",
  "#8B5CF6",
  "#EF4444",
  "#F59E0B",
  "#10B981",
  "#06B6D4",
  "#F97316",
  "#EC4899",
  "#6366F1",
  "#14B8A6",
];

const CATEGORY_MODAL_DRAFT_STORAGE_KEY = "janus:category-modal-draft:v1";

interface CategoryModalDraft {
  nome: string;
  desc: string;
  icon: string;
  cor: string;
  activeIconGroupId: string;
  iconSearchTerm: string;
}

interface AddCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (category: CreateCategoryDTO) => Promise<void>;
  onUpdate?: (categoryId: string, category: CreateCategoryDTO) => Promise<void>;
  categoryToEdit?: Category | null;
}

export default function AddCategoryModal({
  isOpen,
  onClose,
  onCreate,
  onUpdate,
  categoryToEdit,
}: AddCategoryModalProps) {
  const isEditing = Boolean(categoryToEdit);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryDescription, setNewCategoryDescription] = useState("");
  const [selectedIcon, setSelectedIcon] = useState<string>(AVAILABLE_CATEGORY_ICONS[0]);
  const [selectedColor, setSelectedColor] = useState(PRESET_COLORS[0]);
  const [activeIconGroupId, setActiveIconGroupId] = useState(CATEGORY_ICON_GROUPS[0]?.id ?? "");
  const [iconSearchTerm, setIconSearchTerm] = useState("");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const clearStoredDraft = () => {
    localStorage.removeItem(CATEGORY_MODAL_DRAFT_STORAGE_KEY);
  };

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    setSaveError(null);

    if (categoryToEdit) {
      setNewCategoryName(categoryToEdit.nome);
      setNewCategoryDescription(categoryToEdit.desc ?? "");
      setSelectedIcon(categoryToEdit.icon || AVAILABLE_CATEGORY_ICONS[0]);
      setSelectedColor(categoryToEdit.cor || PRESET_COLORS[0]);
      setIconSearchTerm("");

      const matchingGroup = CATEGORY_ICON_GROUPS.find((group) =>
        group.icons.includes(categoryToEdit.icon),
      );
      setActiveIconGroupId(matchingGroup?.id ?? CATEGORY_ICON_GROUPS[0]?.id ?? "");
      return;
    }

    const rawDraft = localStorage.getItem(CATEGORY_MODAL_DRAFT_STORAGE_KEY);
    if (!rawDraft) {
      setNewCategoryName("");
      setNewCategoryDescription("");
      setSelectedIcon(AVAILABLE_CATEGORY_ICONS[0]);
      setSelectedColor(PRESET_COLORS[0]);
      setActiveIconGroupId(CATEGORY_ICON_GROUPS[0]?.id ?? "");
      setIconSearchTerm("");
      return;
    }

    try {
      const parsedDraft = JSON.parse(rawDraft) as Partial<CategoryModalDraft>;
      setNewCategoryName(parsedDraft.nome ?? "");
      setNewCategoryDescription(parsedDraft.desc ?? "");
      setSelectedIcon(parsedDraft.icon ?? AVAILABLE_CATEGORY_ICONS[0]);
      setSelectedColor(parsedDraft.cor ?? PRESET_COLORS[0]);
      setActiveIconGroupId(parsedDraft.activeIconGroupId ?? CATEGORY_ICON_GROUPS[0]?.id ?? "");
      setIconSearchTerm(parsedDraft.iconSearchTerm ?? "");
    } catch {
      setNewCategoryName("");
      setNewCategoryDescription("");
      setSelectedIcon(AVAILABLE_CATEGORY_ICONS[0]);
      setSelectedColor(PRESET_COLORS[0]);
      setActiveIconGroupId(CATEGORY_ICON_GROUPS[0]?.id ?? "");
      setIconSearchTerm("");
    }
  }, [categoryToEdit, isOpen]);

  useEffect(() => {
    if (!isOpen || isEditing) {
      return;
    }

    const payload: CategoryModalDraft = {
      nome: newCategoryName,
      desc: newCategoryDescription,
      icon: selectedIcon,
      cor: selectedColor,
      activeIconGroupId,
      iconSearchTerm,
    };

    localStorage.setItem(CATEGORY_MODAL_DRAFT_STORAGE_KEY, JSON.stringify(payload));
  }, [
    activeIconGroupId,
    iconSearchTerm,
    isEditing,
    isOpen,
    newCategoryDescription,
    newCategoryName,
    selectedColor,
    selectedIcon,
  ]);

  const groupedIcons = useMemo(() => {
    const selectedGroup = CATEGORY_ICON_GROUPS.find((group) => group.id === activeIconGroupId);
    return selectedGroup?.icons ?? AVAILABLE_CATEGORY_ICONS;
  }, [activeIconGroupId]);

  const visibleIcons = useMemo(() => {
    const normalizedSearch = iconSearchTerm.trim().toLowerCase();
    const sourceIcons = normalizedSearch ? AVAILABLE_CATEGORY_ICONS : groupedIcons;

    if (!normalizedSearch) {
      return sourceIcons;
    }

    return sourceIcons.filter((iconName) =>
      iconName
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .toLowerCase()
        .includes(normalizedSearch),
    );
  }, [groupedIcons, iconSearchTerm]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryName.trim()) return;

    const normalizedName = newCategoryName.trim().slice(0, CATEGORY_NAME_MAX_LENGTH);
    const normalizedDescription = newCategoryDescription
      .trim()
      .slice(0, CATEGORY_DESCRIPTION_MAX_LENGTH);

    const payload: CreateCategoryDTO = {
      nome: normalizedName,
      desc: normalizedDescription || undefined,
      icon: selectedIcon,
      cor: selectedColor,
    };

    setLoading(true);
    try {
      if (isEditing && categoryToEdit && onUpdate) {
        await onUpdate(categoryToEdit.id, payload);
      } else {
        await onCreate(payload);
      }

      setNewCategoryName("");
      setNewCategoryDescription("");
      setSelectedIcon(AVAILABLE_CATEGORY_ICONS[0]);
      setSelectedColor(PRESET_COLORS[0]);
      setActiveIconGroupId(CATEGORY_ICON_GROUPS[0]?.id ?? "");
      setIconSearchTerm("");
      setSaveError(null);
      clearStoredDraft();
      onClose();
    } catch (error) {
      console.error("[AddCategoryModal] Failed to save category:", error);
      setSaveError("Nao foi possivel salvar a categoria. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.9, opacity: 0, y: 20 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          exit={{ scale: 0.9, opacity: 0, y: 20 }}
          className="w-full max-w-5xl overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="max-h-[92vh] overflow-y-auto janus-scrollbar">
            <div className="sticky top-0 z-10 rounded-t-3xl border-b border-gray-200 bg-white/95 p-5 backdrop-blur-sm dark:border-slate-700 dark:bg-slate-900/95 sm:p-6">
              <div className="flex items-center justify-between gap-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      isEditing
                        ? "bg-linear-to-br from-amber-500 to-orange-600"
                        : "bg-linear-to-br from-blue-500 to-indigo-600"
                    }`}
                  >
                    {isEditing ? (
                      <PenSquare className="h-5 w-5 text-white" />
                    ) : (
                      <FolderPlus className="h-5 w-5 text-white" />
                    )}
                  </div>

                  <div className="min-w-0">
                    <h2 className="truncate text-xl font-bold text-gray-900 dark:text-slate-100">
                      {isEditing ? "Editar categoria" : "Nova categoria"}
                    </h2>
                    <p className="text-sm text-gray-600 dark:text-slate-400">
                      Defina nome, cor e icone para manter o espaco de tarefas organizado.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6 p-5 sm:p-6">
              {saveError && (
                <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-800/60 dark:bg-red-950/40 dark:text-red-200">
                  {saveError}
                </div>
              )}

              <section className="rounded-2xl border border-gray-200 bg-linear-to-br from-gray-50 to-gray-100 p-4 dark:border-slate-700 dark:from-slate-900 dark:to-slate-800">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                  Previa ao vivo
                </p>

                <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
                  <div
                    className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl shadow-sm"
                    style={{ backgroundColor: selectedColor }}
                  >
                    <CategoryIcon iconName={selectedIcon} className="h-6 w-6 text-white" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-base font-bold text-gray-900 dark:text-slate-100">
                      {newCategoryName || "Nome da categoria"}
                    </p>
                    <p className="line-clamp-1 overflow-hidden text-ellipsis text-sm text-gray-500 dark:text-slate-400">
                      {newCategoryDescription || "Sem descricao"}
                    </p>
                  </div>
                </div>
              </section>

              <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <section className="min-w-0 space-y-5">
                  <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-4 dark:border-slate-700 dark:bg-slate-950/50">
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Nome da categoria
                    </label>
                    <input
                      type="text"
                      value={newCategoryName}
                      onChange={(e) =>
                        setNewCategoryName(e.target.value.slice(0, CATEGORY_NAME_MAX_LENGTH))
                      }
                      placeholder="Ex: Trabalho, Estudos..."
                      maxLength={CATEGORY_NAME_MAX_LENGTH}
                      className="w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-base font-medium text-gray-800 transition-colors focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500"
                      autoFocus
                      required
                    />
                    <p className="mt-1 text-right text-xs text-gray-500 dark:text-slate-400">
                      {newCategoryName.length}/{CATEGORY_NAME_MAX_LENGTH}
                    </p>
                  </div>

                  <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-4 dark:border-slate-700 dark:bg-slate-950/50">
                    <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Descricao
                    </label>
                    <textarea
                      value={newCategoryDescription}
                      onChange={(e) =>
                        setNewCategoryDescription(
                          e.target.value.slice(0, CATEGORY_DESCRIPTION_MAX_LENGTH),
                        )
                      }
                      placeholder="Contexto opcional para essa categoria"
                      rows={4}
                      maxLength={CATEGORY_DESCRIPTION_MAX_LENGTH}
                      className="w-full resize-none wrap-anywhere rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 transition-colors focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500"
                    />
                    <p className="mt-1 text-right text-xs text-gray-500 dark:text-slate-400">
                      {newCategoryDescription.length}/{CATEGORY_DESCRIPTION_MAX_LENGTH}
                    </p>
                  </div>
                </section>

                <section className="min-w-0 space-y-5">
                  <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-4 dark:border-slate-700 dark:bg-slate-950/50">
                    <label className="mb-3 block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Cor
                    </label>

                    <div className="mb-3 grid grid-cols-5 gap-2 sm:grid-cols-10">
                      {PRESET_COLORS.map((color) => (
                        <motion.button
                          key={color}
                          type="button"
                          onClick={() => setSelectedColor(color)}
                          whileHover={{ scale: 1.08 }}
                          whileTap={{ scale: 0.95 }}
                          className={`aspect-square w-full rounded-xl transition-all ${
                            selectedColor === color
                              ? "scale-105 shadow-md ring-2 ring-white dark:ring-slate-900"
                              : "hover:scale-105"
                          }`}
                          style={{
                            backgroundColor: color,
                          }}
                          aria-label={`Selecionar cor ${color}`}
                        />
                      ))}
                    </div>

                    <label className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200">
                      <Pipette className="h-4 w-4" />
                      Color picker
                      <input
                        type="color"
                        value={selectedColor}
                        onChange={(event) => setSelectedColor(event.target.value)}
                        className="h-8 w-10 cursor-pointer rounded border border-gray-200 dark:border-slate-600"
                      />
                    </label>
                  </div>

                  <div className="rounded-2xl border border-gray-200 bg-gray-50/60 p-4 dark:border-slate-700 dark:bg-slate-950/50">
                    <label className="mb-3 block text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-slate-400">
                      Icone
                    </label>

                    <div className="relative mb-3">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400 dark:text-slate-500" />
                      <input
                        type="text"
                        value={iconSearchTerm}
                        onChange={(event) => setIconSearchTerm(event.target.value)}
                        placeholder="Buscar icone..."
                        className="w-full rounded-xl border border-gray-200 bg-white py-2.5 pl-10 pr-3 text-sm text-gray-700 transition-colors focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-sky-500"
                      />
                    </div>

                    <div className="mb-3 flex gap-2 overflow-x-auto pb-1 janus-scrollbar">
                      {CATEGORY_ICON_GROUPS.map((group) => (
                        <button
                          key={group.id}
                          type="button"
                          onClick={() => setActiveIconGroupId(group.id)}
                          className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                            activeIconGroupId === group.id
                              ? "bg-blue-100 text-blue-700 dark:bg-sky-900/45 dark:text-sky-200"
                              : "bg-gray-100 text-gray-600 hover:bg-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                          }`}
                        >
                          {group.label}
                        </button>
                      ))}
                    </div>

                    <div className="max-h-64 overflow-y-auto rounded-xl border border-gray-200 bg-white p-3 janus-scrollbar dark:border-slate-700 dark:bg-slate-900">
                      <div className="grid grid-cols-6 gap-2 sm:grid-cols-7 xl:grid-cols-8">
                        {visibleIcons.map((iconName) => (
                          <motion.button
                            key={iconName}
                            type="button"
                            onClick={() => setSelectedIcon(iconName)}
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.95 }}
                            className={`aspect-square w-full rounded-xl transition-all ${
                              selectedIcon === iconName
                                ? "border-2 border-blue-500 bg-blue-100 shadow-sm dark:border-sky-400 dark:bg-sky-900/40"
                                : "border-2 border-gray-200 bg-gray-50 hover:border-gray-300 hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-800 dark:hover:border-slate-500 dark:hover:bg-slate-700"
                            }`}
                            title={iconName.replace(/([a-z])([A-Z])/g, "$1 $2")}
                          >
                            <span className="flex h-full w-full items-center justify-center">
                              <CategoryIcon
                                iconName={iconName}
                                className={`h-5 w-5 ${
                                  selectedIcon === iconName
                                    ? "text-blue-600 dark:text-sky-300"
                                    : "text-gray-600 dark:text-slate-300"
                                }`}
                              />
                            </span>
                          </motion.button>
                        ))}
                      </div>

                      {visibleIcons.length === 0 && (
                        <p className="mt-2 rounded-lg border border-dashed border-gray-300 px-3 py-2 text-sm text-gray-500 dark:border-slate-600 dark:text-slate-400">
                          Nenhum icone encontrado para a busca.
                        </p>
                      )}
                    </div>
                  </div>
                </section>
              </div>

              <div className="flex flex-col-reverse gap-3 border-t border-gray-200 pt-4 dark:border-slate-700 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={loading}
                  className="rounded-xl bg-gray-100 px-6 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-200 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={loading || !newCategoryName.trim()}
                  className="rounded-xl bg-linear-to-r from-blue-500 to-indigo-600 px-6 py-3 font-semibold text-white shadow-sm transition-all hover:from-blue-600 hover:to-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {loading ? "Salvando..." : isEditing ? "Salvar alteracoes" : "Criar categoria"}
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
