import { useMemo, useState } from "react";
import { Check, Filter, PenSquare, Plus, Tag as TagIcon, Trash2, X } from "lucide-react";
import type { CreateTagDTO, Tag } from "../../../types/focus.types";

const PRESET_TAG_COLORS = [
  "#3B82F6",
  "#8B5CF6",
  "#EF4444",
  "#F59E0B",
  "#10B981",
  "#06B6D4",
  "#EC4899",
  "#14B8A6",
  "#6366F1",
  "#F97316",
];

interface TagManagerPanelProps {
  tags: Tag[];
  loading: boolean;
  selectedTags?: string[];
  onToggleFilterTag?: (tagName: string) => void;
  onCreateTag: (payload: CreateTagDTO) => Promise<Tag | null>;
  onUpdateTag: (tagId: string, payload: CreateTagDTO) => Promise<Tag | null>;
  onDeleteTag: (tagId: string) => Promise<boolean>;
}

function normalizeTagName(value: string): string {
  return value.trim().replace(/^#/, "");
}

export default function TagManagerPanel({
  tags,
  loading,
  selectedTags = [],
  onToggleFilterTag,
  onCreateTag,
  onUpdateTag,
  onDeleteTag,
}: TagManagerPanelProps) {
  const [searchValue, setSearchValue] = useState("");
  const [newTagName, setNewTagName] = useState("");
  const [newTagColor, setNewTagColor] = useState(PRESET_TAG_COLORS[0]);
  const [isCreating, setIsCreating] = useState(false);

  const [editingTagId, setEditingTagId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState("");
  const [editingColor, setEditingColor] = useState(PRESET_TAG_COLORS[0]);
  const [busyTagId, setBusyTagId] = useState<string | null>(null);

  const selectedTagRegistry = useMemo(() => {
    const registry = new Set<string>();
    selectedTags.forEach((tag) => registry.add(tag.toLowerCase()));
    return registry;
  }, [selectedTags]);

  const visibleTags = useMemo(() => {
    const query = searchValue.trim().toLowerCase();

    return [...tags]
      .filter((tag) => {
        if (!query) {
          return true;
        }

        return tag.nome.toLowerCase().includes(query);
      })
      .sort((first, second) => first.nome.localeCompare(second.nome, "pt-BR"));
  }, [searchValue, tags]);

  const handleCreateTag = async () => {
    const normalizedName = normalizeTagName(newTagName);
    if (!normalizedName) {
      return;
    }

    const alreadyExists = tags.some(
      (tag) => tag.nome.trim().toLowerCase() === normalizedName.toLowerCase(),
    );

    if (alreadyExists) {
      setNewTagName("");
      return;
    }

    setIsCreating(true);
    try {
      const createdTag = await onCreateTag({
        nome: normalizedName,
        cor: newTagColor,
      });

      if (createdTag) {
        setNewTagName("");
        setNewTagColor(PRESET_TAG_COLORS[0]);
      }
    } finally {
      setIsCreating(false);
    }
  };

  const startEditingTag = (tag: Tag) => {
    setEditingTagId(tag.id);
    setEditingName(tag.nome);
    setEditingColor(tag.cor ?? PRESET_TAG_COLORS[0]);
  };

  const cancelEditingTag = () => {
    setEditingTagId(null);
    setEditingName("");
    setEditingColor(PRESET_TAG_COLORS[0]);
  };

  const saveEditingTag = async () => {
    if (!editingTagId) {
      return;
    }

    const normalizedName = normalizeTagName(editingName);
    if (!normalizedName) {
      return;
    }

    setBusyTagId(editingTagId);
    try {
      const updatedTag = await onUpdateTag(editingTagId, {
        nome: normalizedName,
        cor: editingColor,
      });

      if (updatedTag) {
        cancelEditingTag();
      }
    } finally {
      setBusyTagId(null);
    }
  };

  const handleDeleteTag = async (tag: Tag) => {
    const shouldDelete = window.confirm(`Deseja remover a tag #${tag.nome}?`);
    if (!shouldDelete) {
      return;
    }

    setBusyTagId(tag.id);
    try {
      await onDeleteTag(tag.id);
      if (editingTagId === tag.id) {
        cancelEditingTag();
      }
    } finally {
      setBusyTagId(null);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center justify-between gap-2">
        <h3 className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-gray-600 dark:text-slate-300">
          <TagIcon className="h-4 w-4" />
          Tags
        </h3>
        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600 dark:bg-slate-800 dark:text-slate-300">
          {tags.length}
        </span>
      </div>

      <input
        type="text"
        value={searchValue}
        onChange={(event) => setSearchValue(event.target.value)}
        placeholder="Buscar tag"
        className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
      />

      <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-2.5 dark:border-slate-700 dark:bg-slate-950/60">
        <div className="flex gap-2">
          <input
            type="text"
            value={newTagName}
            onChange={(event) => setNewTagName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                void handleCreateTag();
              }
            }}
            placeholder="Nova tag"
            className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500"
          />

          <input
            type="color"
            value={newTagColor}
            onChange={(event) => setNewTagColor(event.target.value)}
            className="h-9 w-12 rounded-lg border border-gray-200 bg-white p-1 dark:border-slate-600 dark:bg-slate-900"
            aria-label="Cor da tag"
          />

          <button
            type="button"
            onClick={() => {
              void handleCreateTag();
            }}
            disabled={isCreating || !normalizeTagName(newTagName)}
            className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Criar
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {PRESET_TAG_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              onClick={() => setNewTagColor(color)}
              className={`h-5 w-5 rounded-full border transition-transform hover:scale-110 ${
                newTagColor.toLowerCase() === color.toLowerCase()
                  ? "border-white ring-2 ring-slate-400"
                  : "border-transparent"
              }`}
              style={{ backgroundColor: color }}
              aria-label={`Selecionar cor ${color}`}
            />
          ))}
        </div>
      </div>

      <div className="max-h-66 space-y-2 overflow-y-auto pr-0.5 janus-scrollbar">
        {loading && (
          <p className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-xs text-gray-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400">
            Carregando tags...
          </p>
        )}

        {!loading && visibleTags.length === 0 && (
          <p className="rounded-lg border border-dashed border-gray-300 px-3 py-4 text-center text-xs text-gray-500 dark:border-slate-700 dark:text-slate-400">
            Nenhuma tag encontrada.
          </p>
        )}

        {visibleTags.map((tag) => {
          const isBusy = busyTagId === tag.id;
          const isEditing = editingTagId === tag.id;
          const isActiveFilter = selectedTagRegistry.has(tag.nome.toLowerCase());

          if (isEditing) {
            return (
              <div
                key={tag.id}
                className="space-y-2 rounded-lg border border-blue-200 bg-blue-50 p-2.5 dark:border-sky-700/60 dark:bg-sky-950/30"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={editingName}
                    onChange={(event) => setEditingName(event.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-2.5 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void saveEditingTag();
                      }
                    }}
                  />
                  <input
                    type="color"
                    value={editingColor}
                    onChange={(event) => setEditingColor(event.target.value)}
                    className="h-9 w-12 rounded-lg border border-gray-200 bg-white p-1 dark:border-slate-600 dark:bg-slate-900"
                    aria-label="Cor em edicao"
                  />
                </div>

                <div className="flex items-center justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={cancelEditingTag}
                    className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void saveEditingTag();
                    }}
                    disabled={isBusy || !normalizeTagName(editingName)}
                    className="rounded-lg bg-blue-600 px-2 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Check className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div
              key={tag.id}
              className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 transition-colors ${
                isActiveFilter
                  ? "border-blue-300 bg-blue-50 dark:border-sky-700/60 dark:bg-sky-950/30"
                  : "border-gray-200 bg-white dark:border-slate-700 dark:bg-slate-900"
              }`}
            >
              <span
                className="inline-flex h-3.5 w-3.5 shrink-0 rounded-full"
                style={{ backgroundColor: tag.cor ?? "#3B82F6" }}
              />
              <span className="min-w-0 flex-1 truncate text-sm font-medium text-gray-700 dark:text-slate-200">
                #{tag.nome}
              </span>

              {onToggleFilterTag && (
                <button
                  type="button"
                  onClick={() => onToggleFilterTag(tag.nome)}
                  className={`rounded-md p-1.5 transition-colors ${
                    isActiveFilter
                      ? "bg-blue-100 text-blue-700 hover:bg-blue-200 dark:bg-sky-900/50 dark:text-sky-200 dark:hover:bg-sky-800/70"
                      : "text-gray-400 hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                  }`}
                  title={isActiveFilter ? "Remover do filtro" : "Filtrar por essa tag"}
                >
                  <Filter className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => startEditingTag(tag)}
                className="rounded-md p-1.5 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                title="Editar tag"
              >
                <PenSquare className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  void handleDeleteTag(tag);
                }}
                disabled={isBusy}
                className="rounded-md p-1.5 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 dark:text-slate-400 dark:hover:bg-red-900/35 dark:hover:text-red-300"
                title="Remover tag"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
