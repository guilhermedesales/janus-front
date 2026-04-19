import { motion } from "framer-motion";

interface PomodoroTypeButtonsProps {
  currentType: "focus" | "short-break" | "long-break";
  onTypeChange: (type: "focus" | "short-break" | "long-break") => void;
  disabled: boolean;
}

export default function PomodoroTypeButtons({
  currentType,
  onTypeChange,
  disabled,
}: PomodoroTypeButtonsProps) {
  const types = [
    { id: "focus" as const, label: "Foco", color: "blue" },
    { id: "short-break" as const, label: "Pausa curta", color: "green" },
    { id: "long-break" as const, label: "Pausa longa", color: "purple" },
  ];

  return (
    <div className="flex gap-2 rounded-xl bg-gray-100 p-2 dark:bg-slate-800">
      {types.map((type) => {
        const isActive = currentType === type.id;

        return (
          <button
            key={type.id}
            onClick={() => onTypeChange(type.id)}
            disabled={disabled}
            className={`
              relative px-6 py-2 rounded-lg font-medium transition-all duration-200
              ${disabled ? "opacity-50 cursor-not-allowed" : "hover:shadow-md"}
              ${isActive ? "text-white shadow-md" : "text-gray-600 hover:text-gray-900 dark:text-slate-300 dark:hover:text-slate-100"}
            `}
            style={
              isActive
                ? {
                    backgroundColor:
                      type.color === "blue"
                        ? "#3b82f6"
                        : type.color === "green"
                          ? "#10b981"
                          : "#8b5cf6",
                  }
                : {}
            }
          >
            {isActive && (
              <motion.div
                layoutId="activeType"
                className="absolute inset-0 rounded-lg"
                style={{
                  backgroundColor:
                    type.color === "blue"
                      ? "#3b82f6"
                      : type.color === "green"
                        ? "#10b981"
                        : "#8b5cf6",
                }}
                transition={{ type: "spring", stiffness: 380, damping: 30 }}
              />
            )}
            <span className="relative z-10">{type.label}</span>
          </button>
        );
      })}
    </div>
  );
}
