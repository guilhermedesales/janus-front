import { useEffect, useMemo, useRef, useState } from "react";
import { Hash, Plus, X } from "lucide-react";

interface TagSelectorInputProps {
  value: string[];
  onChange: (tags: string[]) => void;
  availableTags: string[];
  placeholder?: string;
}

function normalizeTagName(rawValue: string): string {
  return rawValue.trim().replace(/^#/, "");
}

export default function TagSelectorInput({
  value,
  onChange,
  availableTags,
  placeholder = "Digite e pressione Enter para criar ou selecionar uma tag",
}: TagSelectorInputProps) {
  const [inputValue, setInputValue] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  const selectedTagsByKey = useMemo(() => {
    const registry = new Set<string>();
    value.forEach((tag) => registry.add(tag.toLowerCase()));
    return registry;
  }, [value]);

  const suggestionList = useMemo(() => {
    const query = inputValue.trim().toLowerCase();

    return availableTags
      .filter((candidate) => !selectedTagsByKey.has(candidate.toLowerCase()))
      .filter((candidate) => (query ? candidate.toLowerCase().includes(query) : true))
      .slice(0, 8);
  }, [availableTags, inputValue, selectedTagsByKey]);

  const addTag = (rawTag: string) => {
    const normalizedTag = normalizeTagName(rawTag);
    if (!normalizedTag) {
      return;
    }

    if (selectedTagsByKey.has(normalizedTag.toLowerCase())) {
      setInputValue("");
      return;
    }

    onChange([...value, normalizedTag]);
    setInputValue("");
  };

  const removeTag = (tagToRemove: string) => {
    onChange(value.filter((tag) => tag !== tagToRemove));
  };

  const canCreateFromInput = useMemo(() => {
    const normalizedInput = normalizeTagName(inputValue).toLowerCase();
    if (!normalizedInput) {
      return false;
    }

    if (selectedTagsByKey.has(normalizedInput)) {
      return false;
    }

    return !availableTags.some((tag) => tag.toLowerCase() === normalizedInput);
  }, [availableTags, inputValue, selectedTagsByKey]);

  return (
    <div ref={containerRef} className="relative">
      <div className="rounded-xl border-2 border-gray-200 px-3 py-2 transition-all focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500 dark:border-slate-700 dark:bg-slate-900">
        <div className="mb-2 flex flex-wrap items-center gap-1.5">
          {value.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:border-sky-700/60 dark:bg-sky-900/35 dark:text-sky-200"
            >
              <Hash className="h-3 w-3" />
              {tag}
              <button
                type="button"
                onClick={() => removeTag(tag)}
                className="rounded-full p-0.5 transition-colors hover:bg-white/80 dark:hover:bg-slate-800"
                aria-label={`Remover tag ${tag}`}
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}

          <input
            type="text"
            value={inputValue}
            onFocus={() => setIsOpen(true)}
            onChange={(event) => {
              setInputValue(event.target.value);
              setIsOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === ",") {
                event.preventDefault();
                addTag(inputValue);
                return;
              }

              if (event.key === "Backspace" && !inputValue.trim() && value.length > 0) {
                removeTag(value[value.length - 1]);
              }
            }}
            placeholder={value.length === 0 ? placeholder : "Adicionar outra tag"}
            className="min-w-45 flex-1 border-none bg-transparent px-1 py-1 text-sm text-gray-700 outline-none placeholder:text-gray-400 dark:text-slate-100 dark:placeholder:text-slate-500"
          />
        </div>
      </div>

      {isOpen && (suggestionList.length > 0 || canCreateFromInput) && (
        <div className="absolute left-0 top-[calc(100%+8px)] z-40 w-full overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg dark:border-slate-700 dark:bg-slate-900">
          <div className="max-h-56 overflow-y-auto p-1.5">
            {canCreateFromInput && (
              <button
                type="button"
                onClick={() => {
                  addTag(inputValue);
                  setIsOpen(false);
                }}
                className="mb-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Plus className="h-4 w-4" />
                Criar tag "{normalizeTagName(inputValue)}"
              </button>
            )}

            {suggestionList.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                onClick={() => {
                  addTag(suggestion);
                  setIsOpen(false);
                }}
                className="mb-1 flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-gray-700 transition-colors hover:bg-gray-100 last:mb-0 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Hash className="h-4 w-4 text-gray-400 dark:text-slate-500" />
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
