"use client";
import { useState } from "react";
import {
  Activity as ActivityIcon,
  ArrowRight,
  CheckCheck,
  CheckCircle2,
  Clock3,
  FolderPlus,
  Headphones,
  ListFilter,
  Repeat,
  RotateCcw,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { relativeTime, type Activity, type WorkspaceData } from "@/lib/types";
export function activityStyle(kind: string) {
  return kind === "completed"
    ? { icon: CheckCircle2, color: "mint" }
    : kind === "created"
      ? { icon: Plus, color: "violet" }
      : kind === "space"
        ? { icon: FolderPlus, color: "peach" }
        : kind === "deleted"
          ? { icon: Trash2, color: "peach" }
          : kind === "restored"
            ? { icon: RotateCcw, color: "mint" }
            : kind === "repeat"
              ? { icon: Repeat, color: "blue" }
              : kind === "focus"
                ? { icon: Headphones, color: "blue" }
                : { icon: Pencil, color: "blue" };
}
export function ActivityRow({ item }: { item: Activity }) {
  const { icon: Icon, color } = activityStyle(item.kind);
  return (
    <div className="activity-row">
      <span className={`event-icon ${color}`}>
        <Icon size={15} />
      </span>
      <div className="activity-text">
        <strong>{item.title}</strong>
        <span className={`event-type ${color}`}>{item.detail}</span>
      </div>
      <time dateTime={item.createdAt} suppressHydrationWarning>
        <Clock3 size={12} />
        {relativeTime(item.createdAt)}
      </time>
    </div>
  );
}
export function ActivityPanel({
  data,
  expanded,
  onAll,
}: {
  data: WorkspaceData;
  expanded?: boolean;
  onAll: () => void;
}) {
  const [filter, setFilter] = useState("all");
  const list = data.activities.filter(
    (a) => !expanded || filter === "all" || a.kind === filter,
  );
  const items = expanded ? list : list.slice(0, 3);
  return (
    <div className={expanded ? "view-enter" : ""}>
      {expanded && (
        <div className="page-heading">
          <div>
            <span className="eyebrow">JOURNAL DE L’ESPACE</span>
            <h1>Activité récente</h1>
            <p>Le fil de vos projets, au même endroit.</p>
          </div>
        </div>
      )}
      <section className="panel activity-panel">
        <div className="panel-heading">
          <div className="heading-group">
            <span className="outline-heading-icon">
              <ActivityIcon size={19} />
            </span>
            <h2>{expanded ? "Historique des actions" : "Activité récente"}</h2>
          </div>
          {expanded ? (
            <label className="select-field">
              <ListFilter size={13} />
              <select
                aria-label="Filtrer l’activité"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
              >
                <option value="all">Tout l’historique</option>
                <option value="completed">Tâches terminées</option>
                <option value="created">Tâches ajoutées</option>
                <option value="updated">Modifications</option>
                <option value="deleted">Suppressions</option>
                <option value="restored">Restaurations</option>
                <option value="repeat">Récurrences</option>
                <option value="space">Espaces</option>
                <option value="focus">Sessions focus</option>
              </select>
            </label>
          ) : (
            <button className="text-link" onClick={onAll}>
              Historique <ArrowRight size={13} />
            </button>
          )}
        </div>
        <div className="activity-list">
          {items.map((a) => (
            <ActivityRow key={a.id} item={a} />
          ))}
          {!items.length && (
            <div className="empty-state">
              <CheckCheck size={24} />
              <p>Aucune action de ce type pour le moment.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
