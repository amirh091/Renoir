"use client";
import { useEffect, useMemo, useRef, useState } from "react";

const TASK_ROW_HEIGHT = 74;
const TASK_VIRTUALIZATION_THRESHOLD = 100;
const TASK_VIRTUAL_OVERSCAN = 6;

const countersMemo = (tasks: Task[], trash: Task[], space: string | null) => {
  const inScope = (t: Task) => !space || t.spaceId === space;
  const live = tasks.filter((t) => !t.deletedAt);
  return {
    active: live.filter((t) => !t.completed && inScope(t)).length,
    completed: live.filter((t) => t.completed && inScope(t)).length,
    all: live.filter(inScope).length,
    trash: trash.filter((t) => t.deletedAt && inScope(t)).length,
  };
};
import {
  ArrowRight,
  CalendarDays,
  Check,
  CheckCheck,
  ListChecks,
  ListTodo,
  Plus,
  Repeat,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from "lucide-react";
import {
  dayLabel,
  priorityLabels,
  repeatLabels,
  sortTasks,
  stepProgress,
  type Task,
  type WorkspaceData,
} from "@/lib/types";
import { Dot } from "./ui";

export type TaskTab = "active" | "completed" | "all" | "trash";
type TaskProps = {
  data: WorkspaceData;
  onEdit: (t: Task) => void;
  onToggle: (t: Task) => void;
};
export function TaskRow({
  task,
  data,
  onEdit,
  onToggle,
  compact = false,
}: TaskProps & { task: Task; compact?: boolean }) {
  const space = data.spaces.find((s) => s.id === task.spaceId);
  const progress = stepProgress(task);
  return (
    <div
      className={`task-row ${task.completed ? "is-done" : ""} ${compact ? "compact" : ""} ${progress.total && !task.completed ? "has-steps" : ""}`}
    >
      <button
        className="task-check"
        aria-label={`${task.completed ? "Rouvrir" : "Terminer"} : ${task.title}`}
        aria-pressed={task.completed}
        onClick={() => onToggle(task)}
      >
        {task.completed && <Check size={12} />}
      </button>
      <button
        className="task-detail-btn"
        onClick={() => onEdit(task)}
        title={`Modifier : ${task.title}`}
      >
        <span className="task-title">{task.title}</span>
        <span className="task-meta">
          <span className="space-meta">
            <Dot color={space?.color} />
            {space?.name}
          </span>
          <span className="meta-divider">·</span>
          <span className="date-meta">
            {!compact && <CalendarDays size={11} />}{" "}
            {dayLabel(task.dueDate, data.today)}
            {!compact && task.dueTime ? `, ${task.dueTime}` : ""}
          </span>
          {progress.total > 0 && (
            <span className="step-meta" title="Sous-étapes">
              <ListChecks size={10} />
              {progress.done}/{progress.total}
            </span>
          )}
          {task.repeat !== "none" && (
            <span
              className="step-meta repeat-meta"
              title={repeatLabels[task.repeat]}
            >
              <Repeat size={10} />
              {!compact && repeatLabels[task.repeat]}
            </span>
          )}
        </span>
      </button>
      <span className={`priority ${task.priority}`}>
        <i />
        {priorityLabels[task.priority]}
      </span>
    </div>
  );
}
export function TaskPanel({
  data,
  onEdit,
  onToggle,
  onAll,
  onAdd,
}: TaskProps & { onAll: () => void; onAdd: () => void }) {
  const list = sortTasks(data.tasks.filter((t) => !t.completed)).slice(0, 3);
  return (
    <section className="panel task-panel">
      <div className="panel-heading">
        <div className="heading-group">
          <span className="icon-tile violet">
            <ListTodo size={18} />
          </span>
          <h2>Mes tâches</h2>
        </div>
        <button className="text-link" onClick={onAll}>
          Tout voir <ArrowRight size={13} />
        </button>
      </div>
      <div className="preview-tasks">
        {list.map((t) => (
          <TaskRow
            key={t.id}
            task={t}
            data={data}
            onEdit={onEdit}
            onToggle={onToggle}
            compact
          />
        ))}
        {!list.length && (
          <div className="empty-state small-empty">
            <CheckCheck size={26} />
            <p>Tout est à jour.</p>
          </div>
        )}
      </div>
      <button className="add-task-dashed" onClick={onAdd}>
        <Plus size={14} /> Ajouter une tâche
      </button>
    </section>
  );
}
function TrashRow({
  task,
  data,
  restore,
  busy,
}: {
  task: Task;
  data: WorkspaceData;
  restore: () => void;
  busy: boolean;
}) {
  const space = data.spaces.find((s) => s.id === task.spaceId);
  return (
    <div className="task-row is-done trash-row">
      <span className="event-icon peach">
        <Trash2 size={13} />
      </span>
      <button
        className="task-detail-btn"
        onClick={restore}
        title={`Rétablir : ${task.title}`}
      >
        <span className="task-title">{task.title}</span>
        <span className="task-meta">
          <span className="space-meta">
            <Dot color={space?.color} />
            {space?.name}
          </span>
          <span className="meta-divider">·</span>
          <span className="date-meta">
            Supprimée{" "}
            {task.deletedAt
              ? new Date(task.deletedAt).toLocaleDateString("fr-FR", {
                  day: "numeric",
                  month: "short",
                })
              : ""}
          </span>
        </span>
      </button>
      <button className="secondary-btn mini" disabled={busy} onClick={restore}>
        <RotateCcw size={12} /> Rétablir
      </button>
    </div>
  );
}
export function TasksView({
  data,
  onEdit,
  onToggle,
  onAdd,
  onRestore,
  selectedSpace,
  tab,
  setTab,
  restoring,
}: TaskProps & {
  onAdd: () => void;
  onRestore: (t: Task) => void;
  selectedSpace: string | null;
  tab: TaskTab;
  setTab: (t: TaskTab) => void;
  restoring: string | null;
}) {
  const [query, setQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [priority, setPriority] = useState("all");
  const [order, setOrder] = useState("date");
  const [firstVirtualRow, setFirstVirtualRow] = useState(0);
  const taskListRef = useRef<HTMLDivElement>(null);
  const space = data.spaces.find((s) => s.id === selectedSpace);
  useEffect(() => {
    const timeout = window.setTimeout(() => setDebouncedQuery(query), 200);
    return () => window.clearTimeout(timeout);
  }, [query]);
  const list = useMemo(() => {
    const normalizedQuery = debouncedQuery.toLocaleLowerCase();
    if (tab === "trash")
      return data.trash.filter(
        (t) =>
          (!selectedSpace || t.spaceId === selectedSpace) &&
          t.title.toLocaleLowerCase().includes(normalizedQuery),
      );
    const items = sortTasks(
      data.tasks.filter(
        (t) =>
          (!selectedSpace || t.spaceId === selectedSpace) &&
          (tab === "all" || (tab === "completed") === t.completed) &&
          (priority === "all" || t.priority === priority) &&
          t.title.toLocaleLowerCase().includes(normalizedQuery),
      ),
    );
    if (order === "priority") {
      const rank = { high: 0, medium: 1, low: 2 };
      items.sort((a, b) => rank[a.priority] - rank[b.priority]);
    }
    if (order === "recent")
      items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return items;
  }, [
    data.tasks,
    data.trash,
    selectedSpace,
    tab,
    priority,
    debouncedQuery,
    order,
  ]);
  const virtualized = list.length > TASK_VIRTUALIZATION_THRESHOLD;
  const visibleStart = Math.max(0, firstVirtualRow - TASK_VIRTUAL_OVERSCAN);
  const visibleEnd = Math.min(
    list.length,
    firstVirtualRow + TASK_VIRTUAL_OVERSCAN * 2 + 1,
  );
  const visibleTasks = virtualized
    ? list.slice(visibleStart, visibleEnd)
    : list;
  useEffect(() => {
    taskListRef.current?.scrollTo({ top: 0 });
  }, [selectedSpace, tab, priority, order, debouncedQuery, virtualized]);
  const counters = useMemo(
    () => countersMemo(data.tasks, data.trash, selectedSpace),
    [data.tasks, data.trash, selectedSpace],
  );
  return (
    <div className="view-enter">
      <div className="page-heading">
        <div>
          <span className="eyebrow">
            {space ? "ESPACE DE TRAVAIL" : "ORGANISATION"}
          </span>
          <h1>
            {space && <Dot color={space.color} />} {space?.name ?? "Mes tâches"}
          </h1>
          <p>Des priorités claires, des projets qui avancent.</p>
        </div>
        <button className="primary-btn" onClick={onAdd}>
          <Plus size={16} /> Nouvelle tâche
        </button>
      </div>
      <section className="panel full-tasks">
        <div className="task-tabs" role="tablist" aria-label="État des tâches">
          {(
            [
              ["active", "En cours", counters.active],
              ["completed", "Terminées", counters.completed],
              ["all", "Toutes", counters.all],
              ["trash", "Corbeille", counters.trash],
            ] as const
          ).map(([t, label, count]) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              className={tab === t ? "selected" : ""}
              onClick={() => setTab(t)}
            >
              {label}
              <span>{count}</span>
            </button>
          ))}
        </div>
        <div className="filter-bar">
          <div className="search-field">
            <Search size={15} />
            <input
              placeholder="Rechercher une tâche…"
              aria-label="Rechercher une tâche"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <button
                className="icon-btn"
                onClick={() => setQuery("")}
                aria-label="Effacer la recherche"
              >
                <X size={13} />
              </button>
            )}
          </div>
          {tab !== "trash" && (
            <>
              <label className="select-field">
                <SlidersHorizontal size={13} />
                <select
                  aria-label="Filtrer par priorité"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="all">Toutes les priorités</option>
                  <option value="high">Priorité haute</option>
                  <option value="medium">Priorité moyenne</option>
                  <option value="low">Priorité basse</option>
                </select>
              </label>
              <label className="select-field">
                <select
                  aria-label="Trier les tâches"
                  value={order}
                  onChange={(e) => setOrder(e.target.value)}
                >
                  <option value="date">Par échéance</option>
                  <option value="priority">Par priorité</option>
                  <option value="recent">Plus récentes</option>
                </select>
              </label>
            </>
          )}
        </div>
        <div
          ref={taskListRef}
          className={`full-task-list ${virtualized ? "virtual-task-list" : ""}`}
          onScroll={
            virtualized
              ? (event) => {
                  const row = Math.floor(
                    event.currentTarget.scrollTop / TASK_ROW_HEIGHT,
                  );
                  setFirstVirtualRow((current) =>
                    current === row ? current : row,
                  );
                }
              : undefined
          }
        >
          {virtualized && (
            <div
              className="virtual-task-spacer"
              aria-hidden="true"
              style={{ height: visibleStart * TASK_ROW_HEIGHT }}
            />
          )}
          {tab === "trash"
            ? visibleTasks.map((t) => (
                <div
                  className={virtualized ? "virtual-task-item" : undefined}
                  key={t.id}
                >
                  <TrashRow
                    task={t}
                    data={data}
                    restore={() => onRestore(t)}
                    busy={restoring === t.id}
                  />
                </div>
              ))
            : visibleTasks.map((t) => (
                <div
                  className={virtualized ? "virtual-task-item" : undefined}
                  key={t.id}
                >
                  <TaskRow
                    task={t}
                    data={data}
                    onEdit={onEdit}
                    onToggle={onToggle}
                  />
                </div>
              ))}
          {virtualized && (
            <div
              className="virtual-task-spacer"
              aria-hidden="true"
              style={{ height: (list.length - visibleEnd) * TASK_ROW_HEIGHT }}
            />
          )}
          {!list.length && (
            <div className="empty-state">
              {tab === "trash" ? <Trash2 size={30} /> : <ListTodo size={30} />}
              <h3>
                {tab === "trash"
                  ? "Corbeille vide"
                  : query || priority !== "all"
                    ? "Aucun résultat"
                    : "Une page blanche"}
              </h3>
              <p>
                {tab === "trash"
                  ? "Les tâches supprimées apparaissent ici et peuvent être rétablies."
                  : query || priority !== "all"
                    ? "Essayez un autre titre ou une autre priorité."
                    : "Aucune tâche dans cette vue pour le moment."}
              </p>
              {tab !== "trash" && (
                <button className="secondary-btn" onClick={onAdd}>
                  <Plus size={14} />
                  Créer une tâche
                </button>
              )}
            </div>
          )}
        </div>
        <div className="list-footer">
          {list.length} tâche{list.length > 1 ? "s" : ""} affichée
          {list.length > 1 ? "s" : ""}
          <span>
            <CheckCheck size={12} /> Sauvegarde automatique
          </span>
        </div>
      </section>
    </div>
  );
}
