export type View = "calendar" | "kanban" | "notes";
export type ItemKind = "event" | "commitment" | "task" | "note";

export type CalendarEntry = {
  id: string;
  title: string;
  date: Date;
  kind: "event" | "commitment" | "task" | "project";
  description: string | null;
  location: string | null;
  time: string | null;
  status: string;
  djNames?: string[];
};

export const WEEKDAYS = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"];
export const BOARD_COLUMNS = [
  { id: "todo", label: "A fazer" },
  { id: "in_progress", label: "Em andamento" },
  { id: "completed", label: "Concluído" },
] as const;

export function dateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function normalizeBoardStatus(status: string) {
  const normalized = status.toLowerCase();
  if (["completed", "complete", "done", "concluído", "concluido"].includes(normalized))
    return "completed";
  if (["in_progress", "in progress", "doing", "em andamento"].includes(normalized))
    return "in_progress";
  return "todo";
}

export function displayStatus(status: string) {
  return (
    BOARD_COLUMNS.find((column) => column.id === normalizeBoardStatus(status))?.label ?? status
  );
}
