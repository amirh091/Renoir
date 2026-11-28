"use client";
import { useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Plus,
} from "lucide-react";
import {
  isoDay,
  minutesLabel,
  sortTasks,
  type Task,
  type WorkspaceData,
} from "@/lib/types";
import { Dot } from "./ui";

export function CalendarView({
  data,
  onEdit,
  onAdd,
}: {
  data: WorkspaceData;
  onEdit: (t: Task) => void;
  onAdd: (date: string) => void;
}) {
  const [selected, setSelected] = useState(data.today);
  const [month, setMonth] = useState(
    () => new Date(`${data.today.slice(0, 7)}-01T12:00:00`),
  );
  const offset = (month.getDay() + 6) % 7;
  const start = new Date(month);
  start.setDate(1 - offset);
  const cells = Array.from(
    {
      length:
        Math.ceil(
          (offset +
            new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()) /
            7,
        ) * 7,
    },
    (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      return d;
    },
  );
  const active = sortTasks(data.tasks.filter((t) => !t.completed));
  const dayTasks = active.filter((t) => t.dueDate === selected);
  const move = (n: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + n, 1, 12);
    setMonth(next);
    setSelected(isoDay(next));
  };
  return (
    <div className="view-enter">
      <div className="page-heading">
        <div>
          <span className="eyebrow">VOTRE PLANNING</span>
          <h1>Calendrier</h1>
          <p>Prenez du recul sur vos journées à venir.</p>
        </div>
        <button className="primary-btn" onClick={() => onAdd(selected)}>
          <Plus size={16} />
          Nouvelle tâche
        </button>
      </div>
      <div className="calendar-layout">
        <section className="panel calendar-panel">
          <div className="calendar-toolbar">
            <h2>
              {month.toLocaleDateString("fr-FR", {
                month: "long",
                year: "numeric",
              })}
            </h2>
            <div>
              <button
                className="secondary-btn mini"
                onClick={() => {
                  setSelected(data.today);
                  setMonth(new Date(`${data.today.slice(0, 7)}-01T12:00:00`));
                }}
              >
                Aujourd’hui
              </button>
              <button
                className="icon-btn"
                aria-label="Mois précédent"
                onClick={() => move(-1)}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                className="icon-btn"
                aria-label="Mois suivant"
                onClick={() => move(1)}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
          <div className="calendar-week">
            {["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"].map((d) => (
              <span key={d}>{d}</span>
            ))}
          </div>
          <div className="calendar-grid">
            {cells.map((d) => {
              const date = isoDay(d);
              const items = active.filter((t) => t.dueDate === date);
              return (
                <button
                  key={date}
                  className={`calendar-cell ${d.getMonth() !== month.getMonth() ? "outside" : ""} ${date === selected ? "selected" : ""} ${date === data.today ? "today" : ""}`}
                  onClick={() => {
                    setSelected(date);
                    if (d.getMonth() !== month.getMonth())
                      setMonth(new Date(d.getFullYear(), d.getMonth(), 1, 12));
                  }}
                  aria-label={`${d.toLocaleDateString("fr-FR", { dateStyle: "full" })}, ${items.length} tâches`}
                  aria-pressed={date === selected}
                >
                  <span className="day-number">{d.getDate()}</span>
                  <div className="cell-items">
                    {items.slice(0, 2).map((t) => (
                      <span key={t.id}>
                        <Dot
                          color={
                            data.spaces.find((s) => s.id === t.spaceId)?.color
                          }
                        />
                        <em>{t.title}</em>
                      </span>
                    ))}
                    {items.length > 2 && <small>+{items.length - 2}</small>}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
        <aside className="panel day-agenda">
          <div className="icon-tile violet">
            <CalendarDays size={19} />
          </div>
          <span className="eyebrow">VOTRE JOURNÉE</span>
          <h2>
            {new Date(`${selected}T12:00:00`).toLocaleDateString("fr-FR", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </h2>
          <p>
            {dayTasks.length} tâche{dayTasks.length > 1 ? "s" : ""} planifiée
            {dayTasks.length > 1 ? "s" : ""}
          </p>
          <div className="agenda-list">
            {dayTasks.map((t) => (
              <button key={t.id} onClick={() => onEdit(t)}>
                <span>
                  <Dot
                    color={data.spaces.find((s) => s.id === t.spaceId)?.color}
                  />
                  {t.dueTime || "Dans la journée"}
                </span>
                <strong>{t.title}</strong>
                <small>
                  <Clock3 size={11} />
                  {minutesLabel(t.minutes)}
                </small>
              </button>
            ))}
            {!dayTasks.length && (
              <div className="agenda-empty">
                De l’espace pour vos prochaines idées.
              </div>
            )}
          </div>
          <button className="add-task-dashed" onClick={() => onAdd(selected)}>
            <Plus size={14} />
            Ajouter une tâche
          </button>
        </aside>
      </div>
    </div>
  );
}
