export type Priority = "high" | "medium" | "low";
export type SpaceColor = "violet" | "mint" | "peach" | "blue";
export type View = "overview" | "agent" | "tasks" | "calendar" | "activity";
export interface Space {
  id: string;
  name: string;
  color: SpaceColor;
}
export type Repeat = "none" | "daily" | "weekdays" | "weekly" | "monthly";
export interface Step {
  id: string;
  title: string;
  completed: boolean;
}
export interface Task {
  id: string;
  spaceId: string;
  title: string;
  notes: string;
  priority: Priority;
  dueDate: string;
  dueTime: string;
  minutes: number;
  completed: boolean;
  completedAt: string | null;
  repeat: Repeat;
  steps: Step[];
  createdAt: string;
  deletedAt: string | null;
}
export interface Message {
  id: string;
  role: "assistant" | "user";
  content: string;
  createdAt: string;
}
export interface Activity {
  id: string;
  kind: string;
  title: string;
  detail: string;
  read: boolean;
  createdAt: string;
}
export interface WorkspaceData {
  profile: { name: string; focusDuration: number; notifications: boolean };
  spaces: Space[];
  tasks: Task[];
  trash: Task[];
  messages: Message[];
  activities: Activity[];
  engine: "local" | "openai";
  today: string;
}
export interface StepInput {
  id?: string;
  title: string;
  completed: boolean;
}
export interface TaskInput {
  title: string;
  notes: string;
  spaceId: string;
  priority: Priority;
  dueDate: string;
  dueTime: string;
  minutes: number;
  repeat: Repeat;
  steps: StepInput[];
}
export const priorityLabels: Record<Priority, string> = {
  high: "Haute",
  medium: "Moyenne",
  low: "Basse",
};
export const repeatLabels: Record<Repeat, string> = {
  none: "Aucune",
  daily: "Chaque jour",
  weekdays: "En semaine",
  weekly: "Chaque semaine",
  monthly: "Chaque mois",
};
export const viewLabels: Record<View, string> = {
  overview: "Vue d’ensemble",
  agent: "Agent IA",
  tasks: "Mes tâches",
  calendar: "Calendrier",
  activity: "Activité récente",
};
export const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
export function shiftDay(day: string, amount: number) {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + amount);
  return isoDay(d);
}
export function todayInParis() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Paris",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}
export function dayLabel(day: string, today: string) {
  if (day === today) return "Aujourd’hui";
  if (day === shiftDay(today, 1)) return "Demain";
  if (day === shiftDay(today, -1)) return "Hier";
  return new Date(`${day}T12:00:00`).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
  });
}
/** Calcule la prochaine échéance d’une tâche récurrente, sans jamais rester dans le passé. */
export function nextOccurrence(day: string, repeat: Repeat, today: string) {
  if (repeat === "none") return null;
  const step = (date: Date) => {
    const next = new Date(date);
    if (repeat === "daily") next.setDate(next.getDate() + 1);
    else if (repeat === "weekly") next.setDate(next.getDate() + 7);
    else if (repeat === "monthly") next.setMonth(next.getMonth() + 1);
    else {
      do next.setDate(next.getDate() + 1);
      while (next.getDay() === 0 || next.getDay() === 6);
    }
    return next;
  };
  let cursor = new Date(`${day}T12:00:00`);
  const floor = new Date(`${today}T12:00:00`);
  for (let i = 0; i < 400; i += 1) {
    cursor = step(cursor);
    if (cursor >= floor) return isoDay(cursor);
  }
  return null;
}
export function stepProgress(task: Task) {
  return {
    total: task.steps.length,
    done: task.steps.filter((s) => s.completed).length,
  };
}
export function sortTasks(list: Task[]) {
  const rank = { high: 0, medium: 1, low: 2 };
  return [...list].sort(
    (a, b) =>
      Number(a.completed) - Number(b.completed) ||
      a.dueDate.localeCompare(b.dueDate) ||
      rank[a.priority] - rank[b.priority] ||
      a.createdAt.localeCompare(b.createdAt),
  );
}
export function relativeTime(value: string) {
  const n = Math.max(
    0,
    Math.floor((Date.now() - new Date(value).getTime()) / 60000),
  );
  return n < 1
    ? "À l’instant"
    : n < 60
      ? `Il y a ${n} min`
      : n < 1440
        ? `Il y a ${Math.floor(n / 60)} h`
        : `Il y a ${Math.floor(n / 1440)} j`;
}
export function timeLabel(value: string) {
  return new Date(value).toLocaleTimeString("fr-FR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Paris",
  });
}
export function minutesLabel(n: number) {
  return n >= 60
    ? `${Math.floor(n / 60)} h${n % 60 ? ` ${String(n % 60).padStart(2, "0")}` : ""}`
    : `${n} min`;
}
