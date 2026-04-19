import { useMemo, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import AnchoredPopover from "../../ui/AnchoredPopover";

interface TaskDateRangePickerProps {
  startDate?: string;
  endDate?: string;
  onChange: (value: { startDate?: string; endDate?: string }) => void;
}

interface CalendarDay {
  date: Date;
  inCurrentMonth: boolean;
}

const WEEK_DAYS = ["Do", "Se", "Te", "Qa", "Qi", "Se", "Sa"];

function parseDate(value?: string): Date | null {
  if (!value) return null;

  const [year, month, day] = value.split("-").map(Number);
  if (!year || !month || !day) return null;

  return new Date(year, month - 1, day);
}

function normalizeDate(value: Date): Date {
  const normalized = new Date(value);
  normalized.setHours(0, 0, 0, 0);
  return normalized;
}

function toDateString(value: Date): string {
  const normalized = normalizeDate(value);
  const year = normalized.getFullYear();
  const month = String(normalized.getMonth() + 1).padStart(2, "0");
  const day = String(normalized.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isSameDay(left: Date | null, right: Date | null): boolean {
  if (!left || !right) return false;
  return normalizeDate(left).getTime() === normalizeDate(right).getTime();
}

export default function TaskDateRangePicker({
  startDate,
  endDate,
  onChange,
}: TaskDateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [displayMonth, setDisplayMonth] = useState(() => {
    const parsedStart = parseDate(startDate);
    return parsedStart ?? new Date();
  });
  const triggerRef = useRef<HTMLButtonElement | null>(null);

  const selectedStartDate = useMemo(() => parseDate(startDate), [startDate]);
  const selectedEndDate = useMemo(() => parseDate(endDate), [endDate]);

  const monthLabel = useMemo(
    () =>
      displayMonth
        .toLocaleDateString("pt-BR", {
          month: "short",
          year: "numeric",
        })
        .toUpperCase(),
    [displayMonth],
  );

  const calendarDays = useMemo(() => {
    const year = displayMonth.getFullYear();
    const month = displayMonth.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const startDayIndex = firstDayOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const daysInPreviousMonth = new Date(year, month, 0).getDate();

    const days: CalendarDay[] = [];

    for (let i = startDayIndex - 1; i >= 0; i -= 1) {
      days.push({
        date: new Date(year, month - 1, daysInPreviousMonth - i),
        inCurrentMonth: false,
      });
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      days.push({
        date: new Date(year, month, day),
        inCurrentMonth: true,
      });
    }

    while (days.length % 7 !== 0) {
      const nextDay = days.length - (startDayIndex + daysInMonth) + 1;
      days.push({
        date: new Date(year, month + 1, nextDay),
        inCurrentMonth: false,
      });
    }

    return days;
  }, [displayMonth]);

  const handleDaySelection = (date: Date) => {
    const dateString = toDateString(date);

    if (!selectedStartDate || (selectedStartDate && selectedEndDate)) {
      onChange({ startDate: dateString, endDate: undefined });
      return;
    }

    const startTime = normalizeDate(selectedStartDate).getTime();
    const clickedTime = normalizeDate(date).getTime();

    if (clickedTime < startTime) {
      onChange({
        startDate: dateString,
        endDate: toDateString(selectedStartDate),
      });
      setIsOpen(false);
      return;
    }

    onChange({
      startDate: toDateString(selectedStartDate),
      endDate: dateString,
    });
    setIsOpen(false);
  };

  const clearSelection = () => {
    onChange({ startDate: undefined, endDate: undefined });
  };

  const selectSameDay = () => {
    if (!selectedStartDate) return;

    onChange({
      startDate: toDateString(selectedStartDate),
      endDate: toDateString(selectedStartDate),
    });
    setIsOpen(false);
  };

  const getDisplayLabel = () => {
    if (!selectedStartDate && !selectedEndDate) {
      return "Definir periodo (inicio e fim)";
    }

    if (selectedStartDate && !selectedEndDate) {
      return `${selectedStartDate.toLocaleDateString("pt-BR")} - Selecionar fim`;
    }

    if (selectedStartDate && selectedEndDate && isSameDay(selectedStartDate, selectedEndDate)) {
      return selectedStartDate.toLocaleDateString("pt-BR");
    }

    return `${selectedStartDate?.toLocaleDateString("pt-BR")} - ${selectedEndDate?.toLocaleDateString("pt-BR")}`;
  };

  const isInRange = (date: Date) => {
    if (!selectedStartDate || !selectedEndDate) return false;

    const current = normalizeDate(date).getTime();
    const start = normalizeDate(selectedStartDate).getTime();
    const end = normalizeDate(selectedEndDate).getTime();

    return current > start && current < end;
  };

  const isToday = (date: Date) => {
    return isSameDay(date, new Date());
  };

  const handleToggleCalendar = () => {
    if (!isOpen) {
      const parsedStart = parseDate(startDate);
      if (parsedStart) {
        setDisplayMonth(parsedStart);
      }
    }

    setIsOpen((current) => !current);
  };

  return (
    <div className="relative">
      <div className="flex items-center gap-2">
        <button
          ref={triggerRef}
          type="button"
          onClick={handleToggleCalendar}
          className="w-full rounded-xl border-2 border-gray-200 bg-white px-4 py-3 text-left text-sm text-gray-700 transition-all hover:border-blue-300 hover:bg-blue-50 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:bg-slate-800 dark:focus:border-sky-500"
          aria-haspopup="dialog"
          aria-expanded={isOpen}
        >
          <span className="flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-blue-600 dark:text-sky-400" />
              <span>{getDisplayLabel()}</span>
            </span>
            <span className="text-xs font-semibold text-gray-500 dark:text-slate-400">
              Intervalo
            </span>
          </span>
        </button>

        {(selectedStartDate || selectedEndDate) && (
          <button
            type="button"
            onClick={clearSelection}
            className="rounded-lg border border-gray-200 bg-white p-2 text-gray-500 transition-colors hover:bg-gray-50 hover:text-gray-700 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Limpar periodo"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <AnchoredPopover
        isOpen={isOpen}
        anchorRef={triggerRef}
        onClose={() => setIsOpen(false)}
        zIndex={75}
        className="w-[min(92vw,360px)] overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div
          role="dialog"
          aria-label="Selecionar periodo da tarefa"
          className="max-h-[min(70vh,420px)] overflow-y-auto p-4 janus-scrollbar"
        >
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-bold tracking-wide text-gray-900 dark:text-slate-100">
              {monthLabel}
            </h3>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setDisplayMonth(
                    (current) => new Date(current.getFullYear(), current.getMonth() - 1, 1),
                  )
                }
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 focus:outline-none dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Mes anterior"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setDisplayMonth(
                    (current) => new Date(current.getFullYear(), current.getMonth() + 1, 1),
                  )
                }
                className="rounded-lg p-1.5 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700 focus:outline-none dark:text-slate-300 dark:hover:bg-slate-800"
                aria-label="Proximo mes"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mb-2 grid grid-cols-7 gap-1">
            {WEEK_DAYS.map((day) => (
              <div
                key={day}
                className="py-1 text-center text-xs font-semibold text-gray-400 dark:text-slate-500"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-1">
            {calendarDays.map(({ date, inCurrentMonth }) => {
              const isStart = isSameDay(date, selectedStartDate);
              const isEnd = isSameDay(date, selectedEndDate);
              const inRange = isInRange(date);

              return (
                <button
                  key={`${date.toISOString()}-${inCurrentMonth}`}
                  type="button"
                  onClick={() => handleDaySelection(date)}
                  className={`h-9 rounded-lg text-sm transition-all ${
                    isStart || isEnd
                      ? "bg-blue-600 font-semibold text-white shadow-md"
                      : inRange
                        ? "bg-blue-100 text-blue-800 dark:bg-sky-900/50 dark:text-sky-100"
                        : inCurrentMonth
                          ? "text-gray-700 hover:bg-gray-100 dark:text-slate-200 dark:hover:bg-slate-800"
                          : "text-gray-300 hover:bg-gray-100 dark:text-slate-600 dark:hover:bg-slate-800"
                  } focus:outline-none ${
                    isToday(date) && !isStart && !isEnd
                      ? "ring-1 ring-blue-300 dark:ring-sky-600"
                      : ""
                  }`}
                >
                  {date.getDate()}
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3 dark:border-slate-700">
            <p className="text-xs text-gray-500 dark:text-slate-400">
              Clique uma vez para inicio e outra para fim.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={selectSameDay}
                disabled={!selectedStartDate}
                className="rounded-lg border border-gray-200 px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Mesmo dia
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus:outline-none dark:bg-sky-500 dark:hover:bg-sky-400"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      </AnchoredPopover>
    </div>
  );
}
