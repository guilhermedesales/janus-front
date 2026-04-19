import type { TaskSortField, TaskSortRule } from "../../../types/focus.types";
import { TaskSortField as TaskSortFieldValues } from "../../../types/focus.types";

const ALL_FIELDS: TaskSortField[] = [
  TaskSortFieldValues.TITULO,
  TaskSortFieldValues.PRIORIDADE,
  TaskSortFieldValues.STATUS,
  TaskSortFieldValues.MATRIZ,
];

export function buildTaskSortParam(rules: TaskSortRule[]): string {
  return rules
    .filter((rule) => Boolean(rule.field))
    .map((rule) => (rule.direction === "desc" ? `-${rule.field}` : rule.field))
    .join(",");
}

export function parseTaskSortParam(sortParam: string): TaskSortRule[] {
  if (!sortParam.trim()) {
    return [];
  }

  const rules: TaskSortRule[] = [];

  sortParam
    .split(",")
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .forEach((chunk) => {
      const isDesc = chunk.startsWith("-");
      const field = (isDesc ? chunk.slice(1) : chunk) as TaskSortField;

      if (!ALL_FIELDS.includes(field)) {
        return;
      }

      rules.push({
        field,
        direction: isDesc ? "desc" : "asc",
      });
    });

  return rules;
}
