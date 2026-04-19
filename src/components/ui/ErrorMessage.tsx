import { motion, AnimatePresence } from "framer-motion";
import { AlertCircle, X } from "lucide-react";

interface ErrorMessageProps {
  message: string | null;
  onDismiss?: () => void;
}

export default function ErrorMessage({ message, onDismiss }: ErrorMessageProps) {
  return (
    <AnimatePresence>
      {message && (
        <motion.div
          initial={{ opacity: 0, y: -10, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -10, height: 0 }}
          transition={{ duration: 0.3 }}
          className="overflow-hidden"
        >
          <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 dark:border-red-500/40 dark:bg-red-950/40">
            <AlertCircle className="mt-0.5 shrink-0 text-red-600 dark:text-red-300" size={20} />
            <p className="flex-1 text-sm text-red-600 dark:text-red-300">{message}</p>
            {onDismiss && (
              <button
                onClick={onDismiss}
                className="shrink-0 text-red-400 transition-colors hover:text-red-600 dark:text-red-400 dark:hover:text-red-200"
                aria-label="Fechar mensagem de erro"
              >
                <X size={18} />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
