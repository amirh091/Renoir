"use client";
import { APP_NAME } from "@/lib/brand";
import { useEffect, useId, useRef, useState } from "react";
import {
  ArrowUpRight,
  BarChart3,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  ChevronRight,
  Clock3,
  CornerDownLeft,
  ListChecks,
  ListOrdered,
  ListTodo,
  Maximize2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Timer,
  Trash2,
  TrendingUp,
} from "lucide-react";
import {
  minutesLabel,
  shiftDay,
  timeLabel,
  type WorkspaceData,
} from "@/lib/types";
import { Dot, Orb } from "./ui";

export function Welcome({ data }: { data: WorkspaceData }) {
  const date = new Date(`${data.today}T12:00:00`).toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  return (
    <section className="welcome-banner">
      <div className="welcome-art" />
      <div className="welcome-content">
        <div className="hero-kicker">
          <span className="hero-asterisk">✦</span> VOTRE ESPACE INTELLIGENT
        </div>
        <h1>
          Bonjour, {data.profile.name}{" "}
          <span className="greeting-spark" aria-hidden="true">
            ✦
          </span>
        </h1>
        <p>Vos projets, vos priorités. Tout est à sa place.</p>
        <div className="hero-date">
          <CalendarDays size={13} />
          {date.charAt(0).toUpperCase() + date.slice(1)}
        </div>
      </div>
      <span className="hero-figure">
        AURORA <i /> 001
      </span>
    </section>
  );
}
function Sparkline({ color, values }: { color: string; values: number[] }) {
  const id = useId().replace(/:/g, "");
  const low = Math.min(...values),
    high = Math.max(...values);
  const points = values.map((v, i) => ({
    x: 2 + (i / (values.length - 1)) * 110,
    y: high === low ? 23 : 40 - ((v - low) / (high - low)) * 35,
  }));
  const bound = (y: number) => Math.max(2, Math.min(44, y));
  const path = points.reduce((d, point, index) => {
    if (!index) return `M${point.x} ${point.y}`;
    const before = points[index - 1],
      previous = points[Math.max(0, index - 2)],
      next = points[Math.min(points.length - 1, index + 1)];
    return `${d} C${before.x + (point.x - previous.x) / 6} ${bound(before.y + (point.y - previous.y) / 6)}, ${point.x - (next.x - before.x) / 6} ${bound(point.y - (next.y - before.y) / 6)}, ${point.x} ${point.y}`;
  }, "");
  return (
    <svg viewBox="0 0 116 48" className="sparkline" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop stopColor={color} stopOpacity=".2" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path} L112 48 L2 48 Z`} fill={`url(#${id})`} />
      <path
        d={path}
        stroke={color}
        strokeWidth="1.8"
        fill="none"
        strokeLinecap="round"
      />
    </svg>
  );
}
export function Stats({
  data,
  onTasks,
  onPlan,
}: {
  data: WorkspaceData;
  onTasks: (done: boolean) => void;
  onPlan: () => void;
}) {
  const open = data.tasks.filter((t) => !t.completed),
    done = data.tasks.filter((t) => t.completed);
  const minutes = open.reduce((sum, t) => sum + t.minutes, 0);
  const monday = shiftDay(
    data.today,
    -((new Date(`${data.today}T12:00:00`).getDay() + 6) % 7),
  );
  const recent = done.filter(
    (t) => t.completedAt && t.completedAt.slice(0, 10) >= monday,
  ).length;
  const dayEnd = Date.parse(`${data.today}T23:59:59Z`);
  const history = Array.from({ length: 14 }, (_, i) => {
    const at = dayEnd - (13 - i) * 43200000;
    const active = data.tasks.filter(
      (t) =>
        Date.parse(t.createdAt) <= at &&
        (!t.completedAt || Date.parse(t.completedAt) > at),
    );
    return [
      active.length,
      done.filter((t) => t.completedAt && Date.parse(t.completedAt) <= at)
        .length,
      active.reduce((total, task) => total + task.minutes, 0),
    ];
  });
  const infos = [
    {
      label: "Tâches en cours",
      val: String(open.length).padStart(2, "0"),
      icon: ListTodo,
      col: "violet",
      line: "#b28bf4",
      sub: `${open.filter((t) => t.dueDate === data.today).length} prévues aujourd’hui`,
      action: () => onTasks(false),
    },
    {
      label: "Tâches terminées",
      val: String(done.length).padStart(2, "0"),
      icon: CheckCircle2,
      col: "mint",
      line: "#70cdb6",
      sub: `+${recent} cette semaine`,
      action: () => onTasks(true),
    },
    {
      label: "Temps planifié",
      val: minutesLabel(minutes),
      icon: Clock3,
      col: "peach",
      line: "#d6a179",
      sub: `Sur ${open.length} tâches actives`,
      action: onPlan,
    },
  ];
  return (
    <section className="stats-grid" aria-label="Indicateurs de votre espace">
      {infos.map((s, i) => (
        <button
          key={s.label}
          className={`stat-card ${s.col}`}
          onClick={s.action}
        >
          <div className="stat-heading">
            <span className={`icon-tile small ${s.col}`}>
              <s.icon size={16} />
            </span>
            <span>{s.label}</span>
          </div>
          <div className="stat-main">
            <strong className={i === 2 ? "time-stat" : ""}>{s.val}</strong>
            <Sparkline
              color={s.line}
              values={history.map((point) => point[i])}
            />
          </div>
          <div className="stat-note">
            {i === 1 ? (
              <ArrowUpRight size={13} />
            ) : i === 0 ? (
              <span className="stat-note-dot" />
            ) : (
              <Timer size={12} />
            )}{" "}
            {s.sub}
          </div>
        </button>
      ))}
    </section>
  );
}

export function AdvancedStats({ data }: { data: WorkspaceData }) {
  const open = data.tasks.filter((task) => !task.completed);
  const completed = data.tasks.filter((task) => task.completed);
  const week = Array.from({ length: 7 }, (_, index) => {
    const day = new Date(`${data.today}T12:00:00`);
    day.setDate(day.getDate() - (6 - index));
    const key = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, "0")}-${String(day.getDate()).padStart(2, "0")}`;
    return {
      label: day.toLocaleDateString("fr-FR", { weekday: "short" }).replace(".", ""),
      count: completed.filter((task) => task.completedAt?.slice(0, 10) === key).length,
    };
  });
  const maxCompleted = Math.max(1, ...week.map((day) => day.count));
  const priorities = {
    high: open.filter((task) => task.priority === "high").length,
    medium: open.filter((task) => task.priority === "medium").length,
    low: open.filter((task) => task.priority === "low").length,
  };
  const totalOpen = open.length;
  const highAngle = totalOpen ? (priorities.high / totalOpen) * 360 : 0;
  const mediumAngle = totalOpen ? (priorities.medium / totalOpen) * 360 : 0;
  const overdue = open.filter(
    (task) => task.dueDate < data.today,
  ).length;
  const completionRate = data.tasks.length
    ? Math.round((completed.length / data.tasks.length) * 100)
    : 0;
  const planedMinutes = open.reduce((sum, task) => sum + task.minutes, 0);

  return (
    <section className="advanced-stats" aria-label="Statistiques avancées">
      <div className="advanced-heading">
        <div>
          <span className="eyebrow">ANALYSE DE PROGRESSION</span>
          <h2><BarChart3 size={18} /> Statistiques avancées</h2>
        </div>
        <span className="rate-badge"><TrendingUp size={13} /> {completionRate}% complétées</span>
      </div>
      <div className="analytics-grid">
        <div className="chart-card weekly-chart">
          <div className="chart-heading">
            <div>
              <strong>Activité de la semaine</strong>
              <span>Tâches terminées par jour</span>
            </div>
            <strong className="chart-total">{week.reduce((sum, day) => sum + day.count, 0)}</strong>
          </div>
          <div className="bar-chart" role="img" aria-label="Graphique des tâches terminées sur sept jours">
            {week.map((day) => (
              <div className="bar-column" key={day.label}>
                <div className="bar-track">
                  <span
                    className="bar-value"
                    style={{ height: `${Math.max(day.count ? 18 : 4, (day.count / maxCompleted) * 100)}%` }}
                    title={`${day.count} tâche${day.count > 1 ? "s" : ""}`}
                  />
                </div>
                <small>{day.label}</small>
              </div>
            ))}
          </div>
        </div>
        <div className="chart-card priority-chart">
          <div className="chart-heading">
            <div>
              <strong>Répartition des priorités</strong>
              <span>{totalOpen} tâches actives</span>
            </div>
          </div>
          <div className="priority-content">
            <div
              className="priority-donut"
              style={{
                background: totalOpen
                  ? `conic-gradient(#d98e9c 0 ${highAngle}deg, #d6b27f ${highAngle}deg ${highAngle + mediumAngle}deg, #8bc7b1 ${highAngle + mediumAngle}deg 360deg)`
                  : "conic-gradient(var(--line) 0 360deg)",
              }}
              role="img"
              aria-label={`${priorities.high} haute, ${priorities.medium} moyenne, ${priorities.low} basse`}
            >
              <span><strong>{totalOpen}</strong><small>actives</small></span>
            </div>
            <div className="priority-legend">
              <span><i className="priority-high" /><b>Haute</b><em>{priorities.high}</em></span>
              <span><i className="priority-medium" /><b>Moyenne</b><em>{priorities.medium}</em></span>
              <span><i className="priority-low" /><b>Basse</b><em>{priorities.low}</em></span>
            </div>
          </div>
        </div>
        <div className="chart-card workload-card">
          <div className="chart-heading">
            <div>
              <strong>Charge de travail</strong>
              <span>Vue rapide</span>
            </div>
          </div>
          <div className="workload-values">
            <div><strong>{overdue}</strong><span>En retard</span></div>
            <div><strong>{minutesLabel(planedMinutes)}</strong><span>À planifier</span></div>
          </div>
        </div>
      </div>
    </section>
  );
}
export function AgentPanel({
  data,
  expanded = false,
  thinking,
  pending,
  onSend,
  onExpand,
  onNewTask,
  onClear,
}: {
  data: WorkspaceData;
  expanded?: boolean;
  thinking: boolean;
  pending: string;
  onSend: (text: string) => Promise<boolean>;
  onExpand: () => void;
  onNewTask: () => void;
  onClear: () => void;
}) {
  const [draft, setDraft] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = box.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [data.messages, thinking, expanded]);
  const submit = async (value: string) => {
    const s = value.trim();
    if (!s || thinking) return;
    setDraft("");
    const ok = await onSend(s);
    if (!ok) setDraft(s);
    input.current?.focus();
  };
  return (
    <section
      className={`panel agent-panel ${expanded ? "agent-expanded" : ""}`}
      aria-label={`Conversation avec ${APP_NAME}`}
    >
      <div className="panel-heading agent-heading">
        <div className="heading-group">
          <div className="orb-frame">
            <Orb size={43} />
          </div>
          <div>
            <div className="title-inline">
              <h2>Agent {APP_NAME}</h2>
              <span className="ai-tag">IA</span>
            </div>
            <span className="agent-presence">
              <Dot /> En ligne
            </span>
          </div>
        </div>
        {expanded ? (
          <button
            className="icon-btn subtle"
            title="Effacer la conversation"
            aria-label="Effacer la conversation"
            onClick={onClear}
            disabled={!data.messages.length}
          >
            <Trash2 size={16} />
          </button>
        ) : (
          <button
            className="icon-btn subtle"
            aria-label="Agrandir la conversation"
            title="Agrandir la conversation"
            onClick={onExpand}
          >
            <Maximize2 size={15} />
          </button>
        )}
      </div>
      <div
        className="chat-stream"
        ref={box}
        role="log"
        aria-live="polite"
        aria-label="Messages de la conversation"
      >
        <div className="chat-message assistant initial-message">
          <div className="message-byline">
            <Sparkles size={12} />
            <strong>{APP_NAME}</strong>
            <span>Votre assistant</span>
          </div>
          <p>
            Bonjour {data.profile.name} ! Je suis prêt à vous accompagner.
            <br />
            Que souhaitez-vous accomplir aujourd’hui ?
          </p>
        </div>
        {data.messages.map((m) => (
          <div className={`chat-message ${m.role}`} key={m.id}>
            <div className="message-byline">
              {m.role === "assistant" ? (
                <Sparkles size={12} />
              ) : (
                <MessageSquare size={12} />
              )}
              <strong>{m.role === "assistant" ? APP_NAME : "Vous"}</strong>
              <span>{timeLabel(m.createdAt)}</span>
            </div>
            <p>{m.content}</p>
          </div>
        ))}
        {pending && (
          <div className="chat-message user">
            <div className="message-byline">
              <strong>Vous</strong>
            </div>
            <p>{pending}</p>
          </div>
        )}
        {thinking && (
          <div
            className="typing-dots"
            aria-label={`${APP_NAME} prépare sa réponse`}
          >
            <span />
            <span />
            <span />
          </div>
        )}
      </div>
      <div className="chat-bottom">
        <div className="suggestion-label">POUR COMMENCER</div>
        <div className="suggestion-row">
          <button
            disabled={thinking}
            onClick={() => submit("Planifie ma journée")}
          >
            <CalendarDays size={13} />
            Planifier ma journée
            <ChevronRight size={12} />
          </button>
          <button
            disabled={thinking}
            onClick={() => submit("Priorise mes tâches")}
          >
            <ListOrdered size={14} />
            Mes priorités
            <ChevronRight size={12} />
          </button>
          {expanded && (
            <button
              disabled={thinking}
              onClick={() => submit("Fais mon bilan")}
            >
              <ListChecks size={14} />
              Mon bilan
              <ChevronRight size={12} />
            </button>
          )}
        </div>
        <form
          className="composer"
          onSubmit={(e) => {
            e.preventDefault();
            void submit(draft);
          }}
        >
          <button
            type="button"
            className="composer-add"
            onClick={onNewTask}
            aria-label="Créer une tâche"
            title="Créer une tâche"
          >
            <Plus size={18} />
          </button>
          <textarea
            ref={input}
            rows={1}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                void submit(draft);
              }
            }}
            maxLength={3000}
            placeholder="Écrivez à votre agent…"
            aria-label="Message à votre agent"
          />
          <button
            type="submit"
            className="send-btn"
            aria-label="Envoyer le message"
            disabled={thinking || !draft.trim()}
          >
            <Send size={15} />
          </button>
        </form>
        {expanded && (
          <div className="composer-hint">
            <span>
              <CheckCheck size={12} /> Conversation sauvegardée
            </span>
            <span>
              <CornerDownLeft size={11} /> Envoyer
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
