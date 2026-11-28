"use client";
import { APP_NAME } from "@/lib/brand";
import Image from "next/image";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bell,
  CalendarDays,
  Check,
  ChevronRight,
  ChevronsUpDown,
  CircleAlert,
  Grid2X2,
  Headphones,
  Keyboard,
  LayoutDashboard,
  ListTodo,
  Menu,
  Moon,
  PanelLeftClose,
  Plus,
  Search,
  Settings2,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import {
  sortTasks,
  viewLabels,
  type Task,
  type View,
  type WorkspaceData,
} from "@/lib/types";
import { BrandMark, Dot, Modal, type Mutate } from "./ui";
import { AdvancedStats, AgentPanel, Stats, Welcome } from "./overview";
import { TaskPanel, TasksView, type TaskTab } from "./tasks";
import { ActivityPanel } from "./activity";
import { CalendarView } from "./calendar";
import { useFocusTimer } from "./focus-timer";

const NotificationsDialog = dynamic(() =>
  import("./dialogs").then((module) => module.NotificationsDialog),
);
const FocusDialog = dynamic(() =>
  import("./focus").then((module) => module.FocusDialog),
);
const TaskDialog = dynamic(() =>
  import("./task-dialog").then((module) => module.TaskDialog),
);
const SearchDialog = dynamic(() =>
  import("./dialogs").then((module) => module.SearchDialog),
);
const SettingsDialog = dynamic(() =>
  import("./dialogs").then((module) => module.SettingsDialog),
);
const ShortcutsDialog = dynamic(() =>
  import("./dialogs").then((module) => module.ShortcutsDialog),
);
const SpaceDialog = dynamic(() =>
  import("./dialogs").then((module) => module.SpaceDialog),
);

type Dialog =
  | "settings"
  | "space"
  | "search"
  | "notifications"
  | "focus"
  | "shortcuts"
  | "clearChat"
  | null;
const nav = [
  { id: "overview", icon: LayoutDashboard },
  { id: "agent", icon: Sparkles },
  { id: "tasks", icon: ListTodo },
  { id: "calendar", icon: CalendarDays },
] as const;
const hashes: Record<View, string> = {
  overview: "vue-ensemble",
  agent: "agent",
  tasks: "taches",
  calendar: "calendrier",
  activity: "activite",
};
export function Dashboard({ initial }: { initial: WorkspaceData }) {
  const [data, setData] = useState(initial),
    [view, setView] = useState<View>("overview"),
    [selectedSpace, setSpace] = useState<string | null>(null),
    [tab, setTab] = useState<TaskTab>("active");
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [dialog, setDialog] = useState<Dialog>(null),
    [drawer, setDrawer] = useState(false),
    [editor, setEditor] = useState<{
      task?: Task;
      date?: string;
      spaceId?: string;
    } | null>(null),
    [thinking, setThinking] = useState(false),
    [pending, setPending] = useState(""),
    [restoring, setRestoring] = useState<string | null>(null);
  const [toast, setToast] = useState<{
    text: string;
    error: boolean;
    undo?: Record<string, unknown>;
  } | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const firstSend = useRef(false);
  const busyTasks = useRef(new Set<string>());
  const notify = useCallback(
    (
      text: string,
      error = false,
      undo?: Record<string, unknown>,
      duration?: number,
    ) => {
      setToast({ text, error, undo });
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(
        () => setToast(null),
        duration ?? (error ? 6500 : undo ? 8000 : 3300),
      );
    },
    [],
  );
  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    },
    [],
  );
  useEffect(() => {
    const saved = window.localStorage.getItem("renoir-theme");
    const preferred = window.matchMedia("(prefers-color-scheme: light)").matches
      ? "light"
      : "dark";
    const next = saved === "light" || saved === "dark" ? saved : preferred;
    setTheme(next);
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    window.localStorage.setItem("renoir-theme", theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    meta?.setAttribute("content", theme === "light" ? "#f4f3f8" : "#101016");
  }, [theme]);
  const request = useCallback(
    (
      route: string,
      body: Record<string, unknown>,
      message?: string,
    ): Promise<boolean> => {
      const next = queue.current.then(async () => {
        try {
          const r = await fetch(route, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
            signal: AbortSignal.timeout(42000),
          });
          const result = await r.json();
          if (!r.ok)
            throw new Error(
              result.error || "Impossible de sauvegarder cette action.",
            );
          setData(result);
          if (message) notify(message);
          return true;
        } catch (e) {
          notify(
            e instanceof Error && e.name !== "TypeError"
              ? e.message
              : "Connexion interrompue. Réessayez dans un instant.",
            true,
          );
          return false;
        }
      });
      queue.current = next;
      return next;
    },
    [notify],
  );
  const mutate: Mutate = useCallback(
    async (body, msg, undo) => {
      const ok = await request("/api/workspace", body, undo ? undefined : msg);
      if (ok && undo && msg) notify(msg, false, undo);
      return ok;
    },
    [request, notify],
  );
  const timer = useFocusTimer(data.profile.focusDuration, (n) => {
    void mutate(
      { action: "finishFocus", minutes: n },
      "Session terminée. Accordez-vous une pause !",
    );
  });
  const navigate = useCallback((v: View, space?: string) => {
    setView(v);
    setSpace(space || null);
    setDrawer(false);
    setDialog(null);
    const hash = space ? `espace/${space}` : hashes[v];
    if (location.hash.slice(1) !== hash)
      window.history.pushState(null, "", `#${hash}`);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  useEffect(() => {
    const readHash = () => {
      const hash = window.location.hash.slice(1);
      if (hash.startsWith("espace/")) {
        setView("tasks");
        setSpace(hash.slice(7));
      } else {
        setView(
          (Object.keys(hashes) as View[]).find((v) => hashes[v] === hash) ||
            "overview",
        );
        setSpace(null);
      }
      setDrawer(false);
      setDialog(null);
    };
    readHash();
    window.addEventListener("popstate", readHash);
    window.addEventListener("hashchange", readHash);
    return () => {
      window.removeEventListener("popstate", readHash);
      window.removeEventListener("hashchange", readHash);
    };
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setEditor(null);
        setDialog((d) => (d === "search" ? null : "search"));
      }
      if (e.key === "Escape") setDrawer(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (!drawer) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [drawer]);
  const send = async (text: string) => {
    if (firstSend.current) return false;
    firstSend.current = true;
    setThinking(true);
    setPending(text);
    const ok = await request("/api/agent", { text });
    setThinking(false);
    setPending("");
    firstSend.current = false;
    return ok;
  };
  const restore = async (t: Task) => {
    setRestoring(t.id);
    await mutate({ action: "restoreTask", id: t.id }, "Tâche rétablie");
    setRestoring(null);
  };
  const toggle = async (t: Task) => {
    if (busyTasks.current.has(t.id)) return;
    busyTasks.current.add(t.id);
    setData((w) => ({
      ...w,
      tasks: w.tasks.map((x) =>
        x.id === t.id
          ? {
              ...x,
              completed: !t.completed,
              completedAt: !t.completed ? new Date().toISOString() : null,
            }
          : x,
      ),
    }));
    const ok = await mutate(
      { action: "toggleTask", id: t.id, completed: !t.completed },
      t.completed
        ? "Tâche rouverte"
        : t.repeat !== "none"
          ? "Terminée · la prochaine échéance est créée"
          : "Une tâche de moins. Bien joué !",
      t.repeat === "none"
        ? { action: "toggleTask", id: t.id, completed: t.completed }
        : undefined,
    );
    if (!ok)
      setData((w) => ({
        ...w,
        tasks: w.tasks.map((x) => (x.id === t.id ? t : x)),
      }));
    busyTasks.current.delete(t.id);
  };
  const openAdd = (date?: string) => {
    setDialog(null);
    setEditor({ date, spaceId: selectedSpace || undefined });
  };
  const edit = (t: Task) => {
    setDialog(null);
    setEditor({ task: t });
  };
  const openDialog = (d: Dialog) => {
    setDrawer(false);
    setDialog(d);
  };
  useEffect(() => {
    const shortcuts = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target?.closest(
          "input, textarea, select, [contenteditable='true'], [role='dialog']",
        )
      )
        return;
      const key = e.key.toLowerCase();
      if (key === "?") {
        e.preventDefault();
        setEditor(null);
        setDialog("shortcuts");
      } else if (key === "n") {
        e.preventDefault();
        setDialog(null);
        setEditor({ spaceId: selectedSpace || undefined });
      } else if (key === "f") {
        e.preventDefault();
        setDialog("focus");
      } else if (key === "t") {
        e.preventDefault();
        setTab("active");
        navigate("tasks");
      } else if (key === "a") {
        e.preventDefault();
        navigate("agent");
      } else if (key === "c") {
        e.preventDefault();
        navigate("calendar");
      } else if (key === "h") {
        e.preventDefault();
        navigate("overview");
      }
    };
    window.addEventListener("keydown", shortcuts);
    return () => window.removeEventListener("keydown", shortcuts);
  }, [navigate, selectedSpace]);
  const onTasks = (done: boolean) => {
    setTab(done ? "completed" : "active");
    navigate("tasks");
  };
  const space = data.spaces.find((s) => s.id === selectedSpace),
    count = data.tasks.filter((t) => !t.completed).length;
  const unread =
    data.profile.notifications && data.activities.some((a) => !a.read);
  const agentProps = {
    data,
    thinking,
    pending,
    onSend: send,
    onExpand: () => navigate("agent"),
    onNewTask: () => openAdd(),
    onClear: () => openDialog("clearChat"),
  };
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">
        Aller au contenu
      </a>
      {drawer && (
        <button
          aria-label="Fermer le menu"
          className="drawer-backdrop"
          onClick={() => setDrawer(false)}
        />
      )}
      <aside
        className={`sidebar ${drawer ? "drawer-open" : ""}`}
        aria-label="Navigation principale"
      >
        <div className="brand-row">
          <a
            className="brand"
            href="#vue-ensemble"
            onClick={(e) => {
              e.preventDefault();
              navigate("overview");
            }}
          >
            <BrandMark />
            <span>{APP_NAME}</span>
          </a>
          <button
            className="mobile-close icon-btn"
            aria-label="Fermer la navigation"
            onClick={() => setDrawer(false)}
          >
            <PanelLeftClose size={18} />
          </button>
        </div>
        <div className="sidebar-scroll">
          <div className="sidebar-label">ESPACE DE TRAVAIL</div>
          <nav className="main-nav">
            {nav.map((n) => (
              <a
                key={n.id}
                href={`#${hashes[n.id]}`}
                aria-current={
                  view === n.id && !selectedSpace ? "page" : undefined
                }
                className={`nav-item ${view === n.id && !selectedSpace ? "active" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  if (n.id === "tasks") setTab("active");
                  navigate(n.id);
                }}
              >
                <n.icon size={18} strokeWidth={1.65} />
                <span>{viewLabels[n.id]}</span>
                {n.id === "tasks" ? (
                  <small className="nav-count">{count}</small>
                ) : view === n.id && !selectedSpace ? (
                  <i className="nav-active-light" />
                ) : null}
              </a>
            ))}
          </nav>
          <div className="sidebar-divider" />
          <div className="sidebar-label spaces-label">
            MES ESPACES
            <button
              className="tiny-icon"
              aria-label="Ajouter un espace"
              title="Ajouter un espace"
              onClick={() => openDialog("space")}
            >
              <Plus size={14} />
            </button>
          </div>
          <nav className="space-nav">
            {data.spaces.map((s) => (
              <a
                key={s.id}
                href={`#espace/${s.id}`}
                className={`space-item ${selectedSpace === s.id ? "selected" : ""}`}
                onClick={(e) => {
                  e.preventDefault();
                  setTab("active");
                  navigate("tasks", s.id);
                }}
              >
                <Dot color={s.color} />
                <span>{s.name}</span>
                <ChevronRight size={12} />
              </a>
            ))}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <button className="focus-promo" onClick={() => openDialog("focus")}>
            <div className="focus-promo-rings" />
            <span className="focus-promo-label">
              <Headphones size={13} /> FOCUS ROOM
            </span>
            <strong>
              {timer.started ? `${timer.time} · Focus` : "Mode concentration"}
            </strong>
            <span className="focus-promo-action">
              {timer.started ? "Ouvrir le minuteur" : "Lancer une session"}
              <ArrowUpRight size={13} />
            </span>
          </button>
          <button
            className="settings-nav"
            onClick={() => openDialog("settings")}
          >
            <Settings2 size={17} />
            Paramètres
          </button>
          <button
            className="user-profile"
            onClick={() => openDialog("settings")}
          >
            <span className="avatar-wrap">
              <Image
                unoptimized
                src="/images/profile.svg"
                width={38}
                height={38}
                alt=""
              />
              <i />
            </span>
            <span>
              <strong>{data.profile.name}</strong>
              <small>Espace personnel</small>
            </span>
            <ChevronsUpDown size={14} />
          </button>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumbs">
            <button
              className="mobile-menu icon-btn"
              onClick={() => setDrawer(true)}
              aria-label="Ouvrir le menu"
            >
              <Menu size={20} />
            </button>
            <span className="crumb-home">
              <Grid2X2 size={14} />
            </span>
            <span className="crumb-workspace">Workspace</span>
            <span className="crumb-slash">/</span>
            <strong>{space?.name || viewLabels[view]}</strong>
          </div>
          <div className="top-actions">
            <button
              className="top-icon theme-toggle"
              onClick={() => setTheme((current) => current === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Activer le mode clair" : "Activer le mode sombre"}
              title={theme === "dark" ? "Mode clair" : "Mode sombre"}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <span className="system-status">
              <Dot />
              Agent opérationnel
            </span>
            <span className="top-divider" />
            <button
              className="top-icon search-trigger"
              onClick={() => openDialog("search")}
              aria-label="Recherche rapide"
              title="Recherche rapide (Ctrl / ⌘ K)"
            >
              <Search size={17} />
            </button>
            <button
              className="top-icon"
              onClick={() => openDialog("shortcuts")}
              aria-label="Aide et raccourcis clavier"
              title="Aide et raccourcis clavier (?)"
            >
              <Keyboard size={17} />
            </button>
            <button
              className="top-icon notification-trigger"
              onClick={() => openDialog("notifications")}
              aria-label={unread ? "Notifications non lues" : "Notifications"}
            >
              <Bell size={17} />
              {unread && <i />}
            </button>
          </div>
        </header>
        <main id="main-content" className={`main-content view-${view}`}>
          <div className="content-inner">
            {view === "overview" && (
              <div className="dashboard-grid view-enter">
                <Welcome data={data} />
                <Stats
                  data={data}
                  onTasks={onTasks}
                  onPlan={() => navigate("calendar")}
                />
                <AdvancedStats data={data} />
                <div className="work-panels">
                  <AgentPanel {...agentProps} />
                  <TaskPanel
                    data={data}
                    onToggle={toggle}
                    onEdit={edit}
                    onAdd={() => openAdd()}
                    onAll={() => onTasks(false)}
                  />
                </div>
                <ActivityPanel data={data} onAll={() => navigate("activity")} />
              </div>
            )}
            {view === "tasks" && (
              <TasksView
                data={data}
                onToggle={toggle}
                onEdit={edit}
                onAdd={() => openAdd()}
                selectedSpace={selectedSpace}
                tab={tab}
                setTab={setTab}
                onRestore={restore}
                restoring={restoring}
              />
            )}{" "}
            {view === "calendar" && (
              <CalendarView data={data} onAdd={openAdd} onEdit={edit} />
            )}{" "}
            {view === "agent" && (
              <div className="view-enter">
                <div className="page-heading">
                  <div>
                    <span className="eyebrow">INTELLIGENCE PERSONNELLE</span>
                    <h1>
                      Votre agent IA <Sparkles size={25} />
                    </h1>
                    <p>Un partenaire pour réfléchir, organiser et avancer.</p>
                  </div>
                  <span className="light-badge">
                    <ShieldCheck size={13} />
                    Conversation privée
                  </span>
                </div>
                <AgentPanel {...agentProps} expanded />
              </div>
            )}
            {view === "activity" && (
              <ActivityPanel data={data} expanded onAll={() => {}} />
            )}
            <footer className="page-footer">
              <span>
                <BrandMark size={13} />
                {APP_NAME} Workspace
              </span>
              <span>
                <span className="footer-dot" />
                Votre espace est synchronisé
              </span>
            </footer>
          </div>
        </main>
      </div>
      {editor && (
        <TaskDialog
          data={data}
          {...editor}
          mutate={mutate}
          onClose={() => setEditor(null)}
        />
      )}{" "}
      {dialog === "settings" && (
        <SettingsDialog
          data={data}
          mutate={mutate}
          onClose={() => setDialog(null)}
        />
      )}{" "}
      {dialog === "space" && (
        <SpaceDialog mutate={mutate} onClose={() => setDialog(null)} />
      )}{" "}
      {dialog === "search" && (
        <SearchDialog
          data={data}
          navigate={navigate}
          onEdit={edit}
          onClose={() => setDialog(null)}
        />
      )}{" "}
      {dialog === "notifications" && (
        <NotificationsDialog
          data={data}
          mutate={mutate}
          onClose={() => setDialog(null)}
          onAll={() => navigate("activity")}
        />
      )}{" "}
      {dialog === "focus" && (
        <FocusDialog
          data={data}
          timer={timer}
          onClose={() => setDialog(null)}
        />
      )}{" "}
      {dialog === "shortcuts" && (
        <ShortcutsDialog onClose={() => setDialog(null)} />
      )}{" "}
      {dialog === "clearChat" && (
        <Modal
          title="Effacer la conversation ?"
          subtitle="Les messages seront supprimés. Vos tâches et vos espaces seront conservés."
          onClose={() => setDialog(null)}
        >
          <div className="dialog-actions">
            <button className="secondary-btn" onClick={() => setDialog(null)}>
              Annuler
            </button>
            <button
              className="danger-btn"
              onClick={async () => {
                if (
                  await mutate({ action: "clearChat" }, "Conversation effacée")
                )
                  setDialog(null);
              }}
            >
              Effacer les messages
            </button>
          </div>
        </Modal>
      )}
      {toast && (
        <div
          className={`toast ${toast.error ? "error" : ""}`}
          role={toast.error ? "alert" : "status"}
        >
          {toast.error ? <CircleAlert size={16} /> : <Check size={16} />}
          <span>{toast.text}</span>
          {toast.undo && (
            <button
              className="toast-action"
              onClick={async () => {
                const undo = toast.undo;
                setToast(null);
                if (undo) await mutate(undo, "Action annulée");
              }}
            >
              Annuler
            </button>
          )}
          <button
            className="tiny-icon"
            onClick={() => setToast(null)}
            aria-label="Fermer le message"
          >
            <X size={13} />
          </button>
        </div>
      )}
    </div>
  );
}
