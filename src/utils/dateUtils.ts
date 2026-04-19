const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function isDateOnlyString(value: string): boolean {
  return DATE_ONLY_PATTERN.test(value);
}

export function parseApiDate(value: string): Date {
  if (DATE_ONLY_PATTERN.test(value)) {
    const [year, month, day] = value.split("-").map(Number);
    return new Date(year, month - 1, day);
  }

  return new Date(value);
}

export function toStartOfDay(value: Date | string): Date {
  const sourceDate = typeof value === "string" ? parseApiDate(value) : new Date(value);
  sourceDate.setHours(0, 0, 0, 0);
  return sourceDate;
}

export function isSameDay(left: Date | string, right: Date | string): boolean {
  return toStartOfDay(left).getTime() === toStartOfDay(right).getTime();
}
