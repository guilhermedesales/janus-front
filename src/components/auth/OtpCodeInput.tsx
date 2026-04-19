import { motion } from "framer-motion";
import { useEffect, useMemo, useRef } from "react";

interface OtpCodeInputProps {
  value: string;
  onChange: (value: string) => void;
  length?: number;
  disabled?: boolean;
  autoFocus?: boolean;
}

function onlyDigits(value: string): string {
  return value.replace(/\D/g, "");
}

export default function OtpCodeInput({
  value,
  onChange,
  length = 6,
  disabled = false,
  autoFocus = false,
}: OtpCodeInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  const normalizedValue = useMemo(() => onlyDigits(value).slice(0, length), [value, length]);

  const digits = useMemo(
    () => Array.from({ length }, (_, index) => normalizedValue[index] ?? ""),
    [length, normalizedValue],
  );

  useEffect(() => {
    if (autoFocus && !disabled) {
      inputRefs.current[0]?.focus();
    }
  }, [autoFocus, disabled]);

  function updateDigits(nextDigits: string[]): void {
    onChange(nextDigits.join("").slice(0, length));
  }

  function handleDigitChange(index: number, rawValue: string): void {
    const parsedDigits = onlyDigits(rawValue);
    const nextDigits = [...digits];

    if (!parsedDigits) {
      nextDigits[index] = "";
      updateDigits(nextDigits);
      return;
    }

    if (parsedDigits.length === 1) {
      nextDigits[index] = parsedDigits;
      updateDigits(nextDigits);

      if (index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }
      return;
    }

    for (let offset = 0; offset < parsedDigits.length && index + offset < length; offset += 1) {
      nextDigits[index + offset] = parsedDigits[offset];
    }

    updateDigits(nextDigits);

    const focusIndex = Math.min(index + parsedDigits.length, length - 1);
    inputRefs.current[focusIndex]?.focus();
  }

  function handleKeyDown(index: number, event: React.KeyboardEvent<HTMLInputElement>): void {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      if (index > 0) {
        inputRefs.current[index - 1]?.focus();
      }
      return;
    }

    if (event.key === "ArrowRight") {
      event.preventDefault();
      if (index < length - 1) {
        inputRefs.current[index + 1]?.focus();
      }
      return;
    }

    if (event.key === "Backspace") {
      event.preventDefault();
      const nextDigits = [...digits];

      if (nextDigits[index]) {
        nextDigits[index] = "";
        updateDigits(nextDigits);
        return;
      }

      if (index > 0) {
        nextDigits[index - 1] = "";
        updateDigits(nextDigits);
        inputRefs.current[index - 1]?.focus();
      }
      return;
    }

    if (event.key === "Delete") {
      event.preventDefault();
      const nextDigits = [...digits];
      nextDigits[index] = "";
      updateDigits(nextDigits);
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLDivElement>): void {
    event.preventDefault();

    const pastedDigits = onlyDigits(event.clipboardData.getData("text")).slice(0, length);
    if (!pastedDigits) {
      return;
    }

    const nextDigits = Array.from({ length }, (_, index) => pastedDigits[index] ?? "");
    updateDigits(nextDigits);

    const focusIndex = Math.min(Math.max(pastedDigits.length, 1), length) - 1;
    inputRefs.current[focusIndex]?.focus();
  }

  return (
    <div onPaste={handlePaste} className="space-y-3">
      <div className="flex items-center justify-center gap-2 sm:gap-3">
        {digits.map((digit, index) => (
          <motion.input
            key={index}
            ref={(element) => {
              inputRefs.current[index] = element;
            }}
            value={digit}
            onChange={(event) => handleDigitChange(index, event.target.value)}
            onKeyDown={(event) => handleKeyDown(index, event)}
            onFocus={(event) => event.currentTarget.select()}
            type="text"
            inputMode="numeric"
            autoComplete={index === 0 ? "one-time-code" : "off"}
            disabled={disabled}
            className="h-12 w-11 rounded-xl border border-gray-200 bg-white text-center text-xl font-bold text-gray-900 shadow-sm transition focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-200 disabled:cursor-not-allowed disabled:bg-gray-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-teal-400 dark:focus:ring-teal-900/60 dark:disabled:bg-slate-800 sm:h-14 sm:w-12"
            whileFocus={{ scale: 1.06 }}
            transition={{ type: "spring", stiffness: 320, damping: 24 }}
          />
        ))}
      </div>
      <p className="text-center text-xs text-gray-500 dark:text-slate-400">
        Digite ou cole o codigo completo de 6 digitos.
      </p>
    </div>
  );
}
