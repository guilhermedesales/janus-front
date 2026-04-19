import { motion } from "framer-motion";
import { Play, Pause, RotateCcw } from "lucide-react";

interface PomodoroTimerProps {
  timeLeft: number;
  totalDuration: number;
  isRunning: boolean;
  isPaused: boolean;
  currentType: "focus" | "short-break" | "long-break";
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onReset: () => void;
}

export default function PomodoroTimer({
  timeLeft,
  totalDuration,
  isRunning,
  isPaused,
  currentType,
  onStart,
  onPause,
  onResume,
  onReset,
}: PomodoroTimerProps) {
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const getTypeColor = () => {
    switch (currentType) {
      case "focus":
        return "from-blue-500 to-blue-600";
      case "short-break":
        return "from-green-500 to-green-600";
      case "long-break":
        return "from-purple-500 to-purple-600";
    }
  };

  const getTypeLabel = () => {
    switch (currentType) {
      case "focus":
        return "TEMPO DE FOCO";
      case "short-break":
        return "PAUSA CURTA";
      case "long-break":
        return "PAUSA LONGA";
    }
  };

  const circleLength = 2 * Math.PI * 150;
  const progressRatio =
    totalDuration > 0 ? Math.min(1, Math.max(0, 1 - timeLeft / totalDuration)) : 0;

  return (
    <div className="flex flex-col items-center">
      {/* Timer Circle */}
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
        className="relative"
      >
        {/* Outer Ring */}
        <div className="relative w-80 h-80">
          <svg className="w-full h-full transform -rotate-90">
            {/* Background Circle */}
            <circle
              cx="160"
              cy="160"
              r="150"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              className="text-gray-200 dark:text-slate-700"
            />
            {/* Progress Circle */}
            <motion.circle
              cx="160"
              cy="160"
              r="150"
              stroke="url(#gradient)"
              strokeWidth="8"
              fill="none"
              strokeLinecap="round"
              strokeDasharray={`${circleLength}`}
              strokeDashoffset={`${circleLength * (1 - progressRatio)}`}
              className="transition-all duration-1000"
            />
            <defs>
              <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" className="text-blue-500" stopColor="currentColor" />
                <stop offset="100%" className="text-blue-600" stopColor="currentColor" />
              </linearGradient>
            </defs>
          </svg>

          {/* Timer Content */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="mb-2 text-sm font-medium tracking-wider text-gray-500 dark:text-slate-400">
              {getTypeLabel()}
            </p>
            <div className="font-mono text-7xl font-bold text-gray-900 dark:text-slate-100">
              {formatTime(timeLeft)}
            </div>
          </div>
        </div>
      </motion.div>

      {/* Controls */}
      <div className="flex items-center gap-4 mt-8">
        {!isRunning || isPaused ? (
          <button
            onClick={isRunning && isPaused ? onResume : onStart}
            className={`
              flex items-center gap-2 px-8 py-4 rounded-full
              bg-linear-to-r ${getTypeColor()}
              text-white font-semibold text-lg
              hover:shadow-lg transform hover:scale-105
              transition-all duration-200
            `}
          >
            <Play className="w-6 h-6" fill="currentColor" />
            <span>{isRunning && isPaused ? "Retomar" : "Iniciar"}</span>
          </button>
        ) : (
          <button
            onClick={onPause}
            className="flex items-center gap-2 rounded-full bg-gray-600 px-8 py-4 text-lg font-semibold text-white transition-all duration-200 hover:scale-105 hover:bg-gray-700 hover:shadow-lg dark:bg-slate-700 dark:hover:bg-slate-600"
          >
            <Pause className="w-6 h-6" fill="currentColor" />
            <span>Pausar</span>
          </button>
        )}

        {(isRunning || isPaused) && (
          <motion.button
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            onClick={onReset}
            className="rounded-full bg-gray-100 p-4 text-gray-600 transition-colors hover:bg-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
          >
            <RotateCcw className="w-6 h-6" />
          </motion.button>
        )}
      </div>
    </div>
  );
}
