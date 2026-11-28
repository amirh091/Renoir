"use client";
import Image from "next/image";
import { useState } from "react";
import {
  ArrowRight,
  Bell,
  CalendarDays,
  Check,
  CheckCheck,
  CircleCheck,
  CornerDownLeft,
  Download,
  FileText,
  Folder,
  Keyboard,
  LayoutDashboard,
  ListTodo,
  LockKeyhole,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import {
  viewLabels,
  type SpaceColor,
  type Task,
  type View,
  type WorkspaceData,
} from "@/lib/types";
import { Dot, Modal, type Mutate } from "./ui";
import { ActivityRow } from "./activity";

export function SettingsDialog({
  data,
  mutate,
  onClose,
}: {
  data: WorkspaceData;
  mutate: Mutate;
  onClose: () => void;
}) {
  const [name, setName] = useState(data.profile.name),
    [minutes, setMinutes] = useState(data.profile.focusDuration),
    [notify, setNotify] = useState(data.profile.notifications),
    [busy, setBusy] = useState(false);
  return (
    <Modal
      title="Paramètres"
      subtitle="Un espace de travail à votre image."
      onClose={onClose}
    >
      <form
        className="dialog-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const ok = await mutate(
            {
              action: "settings",
              name,
              focusDuration: minutes,
              notifications: notify,
            },
            "Préférences enregistrées",
          );
          setBusy(false);
          if (ok) onClose();
        }}
      >
        <div className="settings-profile">
          <Image
            unoptimized
            src="/images/profile.jpg"
            width={48}
            height={48}
            alt="Avatar du profil"
          />
          <div>
            <strong>{data.profile.name}</strong>
            <span>
              <LockKeyhole size={11} /> Espace personnel privé
            </span>
          </div>
        </div>
        <label>
          Nom affiché
          <input
            required
            maxLength={48}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Durée de focus par défaut
          <select
            value={minutes}
            onChange={(e) => setMinutes(Number(e.target.value))}
          >
            {[15, 25, 45, 50].map((n) => (
              <option key={n} value={n}>
                {n} minutes
              </option>
            ))}
          </select>
        </label>
        <div className="setting-row">
          <div>
            <strong>Indicateur de notifications</strong>
            <p>Afficher un point pour les activités non lues.</p>
          </div>
          <button
            type="button"
            className={`toggle ${notify ? "on" : ""}`}
            role="switch"
            aria-checked={notify}
            aria-label="Indicateur de notifications"
            onClick={() => setNotify(!notify)}
          >
            <i />
          </button>
        </div>
        <div className="engine-info">
          <Sparkles size={17} />
          <div>
            <strong>
              {data.engine === "openai"
                ? "Intelligence OpenAI connectée"
                : "Assistant de planification intégré"}
            </strong>
            <p>
              {data.engine === "openai"
                ? "Les demandes conversationnelles utilisent le modèle configuré sur le serveur."
                : "Planification, priorités et gestion de tâches sans clé API. Le mode conversationnel étendu s’active avec OPENAI_API_KEY côté serveur."}
            </p>
          </div>
        </div>
        <div className="setting-row">
          <div>
            <strong>Emporter votre espace</strong>
            <p>Un agenda pour votre calendrier, un fichier lisible partout.</p>
          </div>
          <Download size={17} />
        </div>
        <div className="export-row">
          <a
            className="secondary-btn"
            href="/api/export?format=ics"
            download
            title="Exporter les tâches actives au format iCalendar"
          >
            <Download size={14} /> Calendrier .ics
          </a>
          <a
            className="secondary-btn"
            href="/api/export?format=md"
            download
            title="Exporter toutes les tâches en Markdown"
          >
            <FileText size={14} /> Tâches .md
          </a>
        </div>
        <p className="privacy-note">
          <ShieldCheck size={14} />
          Vos données sont sauvegardées dans l’espace privé de ce navigateur.
          Les tâches de départ sont des exemples modifiables.
        </p>
        <div className="dialog-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Annuler
          </button>
          <button
            type="submit"
            className="primary-btn"
            disabled={busy || !name.trim()}
          >
            {busy ? "Enregistrement…" : "Enregistrer"}
            <Check size={15} />
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function SpaceDialog({
  mutate,
  onClose,
}: {
  mutate: Mutate;
  onClose: () => void;
}) {
  const [name, setName] = useState(""),
    [color, setColor] = useState<SpaceColor>("violet"),
    [busy, setBusy] = useState(false);
  return (
    <Modal
      title="Nouvel espace"
      subtitle="Regroupez les tâches d’un projet ou d’un domaine de vie."
      onClose={onClose}
    >
      <form
        className="dialog-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const ok = await mutate(
            { action: "addSpace", name, color },
            "Espace créé",
          );
          setBusy(false);
          if (ok) onClose();
        }}
      >
        <label>
          Nom de l’espace
          <input
            required
            maxLength={35}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex. Studio créatif"
          />
        </label>
        <fieldset className="color-picker">
          <legend>Couleur de l’espace</legend>
          {(
            [
              ["violet", "Lavande"],
              ["mint", "Menthe"],
              ["peach", "Pêche"],
              ["blue", "Azur"],
            ] as const
          ).map(([c, label]) => (
            <button
              type="button"
              key={c}
              aria-label={label}
              aria-pressed={color === c}
              className={`color-swatch ${c} ${color === c ? "chosen" : ""}`}
              onClick={() => setColor(c)}
            >
              {color === c && <Check size={15} />}
            </button>
          ))}
        </fieldset>
        <div className="space-preview">
          <Folder size={18} />
          <Dot color={color} />
          <strong>{name || "Votre nouvel espace"}</strong>
          <span>0 tâche</span>
        </div>
        <div className="dialog-actions">
          <button type="button" className="secondary-btn" onClick={onClose}>
            Annuler
          </button>
          <button
            type="submit"
            className="primary-btn"
            disabled={busy || !name.trim()}
          >
            {busy ? "Création…" : "Créer l’espace"}
            <ArrowRight size={14} />
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function SearchDialog({
  data,
  onClose,
  navigate,
  onEdit,
}: {
  data: WorkspaceData;
  onClose: () => void;
  navigate: (v: View) => void;
  onEdit: (t: Task) => void;
}) {
  const [query, setQuery] = useState(""),
    [index, setIndex] = useState(0);
  const q = query.toLocaleLowerCase();
  const all = [
    ...(["overview", "agent", "tasks", "calendar", "activity"] as View[]).map(
      (v) => ({
        id: v,
        title: viewLabels[v],
        group: "Navigation",
        icon:
          v === "agent"
            ? Sparkles
            : v === "tasks"
              ? ListTodo
              : v === "calendar"
                ? CalendarDays
                : LayoutDashboard,
        action: () => {
          onClose();
          navigate(v);
        },
      }),
    ),
    ...[...data.tasks]
      .sort((a, b) => Number(a.completed) - Number(b.completed))
      .map((t) => ({
        id: t.id,
        title: t.title,
        group: t.completed ? "Tâche terminée" : "Tâche en cours",
        icon: t.completed ? CircleCheck : ListTodo,
        action: () => {
          onClose();
          onEdit(t);
        },
      })),
  ];
  const results = all
    .filter((r) => r.title.toLocaleLowerCase().includes(q))
    .slice(0, 9);
  return (
    <Modal title="Recherche rapide" className="search-modal" onClose={onClose}>
      <div className="command-input">
        <Search size={19} />
        <input
          data-autofocus
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setIndex((i) => Math.min(results.length - 1, i + 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setIndex((i) => Math.max(0, i - 1));
            }
            if (e.key === "Enter") {
              e.preventDefault();
              results[index]?.action();
            }
          }}
          placeholder="Une tâche, une page, une idée…"
          aria-label="Rechercher dans l’espace"
        />
      </div>
      <div className="command-results">
        {results.map((r, i) => (
          <button
            key={r.id}
            className={i === index ? "highlighted" : ""}
            onMouseEnter={() => setIndex(i)}
            onClick={r.action}
          >
            <r.icon size={16} />
            <span>
              {r.title}
              <small>{r.group}</small>
            </span>
            <CornerDownLeft size={12} />
          </button>
        ))}
        {!results.length && (
          <div className="empty-state">
            <Search size={24} />
            <p>Aucun résultat pour « {query} ».</p>
          </div>
        )}
      </div>
      <div className="command-foot">
        <span>↑ ↓ Naviguer</span>
        <span>↵ Ouvrir</span>
        <span>Échap Fermer</span>
      </div>
    </Modal>
  );
}
export function NotificationsDialog({
  data,
  mutate,
  onClose,
  onAll,
}: {
  data: WorkspaceData;
  mutate: Mutate;
  onClose: () => void;
  onAll: () => void;
}) {
  const unread = data.activities.filter((a) => !a.read).length;
  const [busy, setBusy] = useState(false);
  return (
    <Modal
      title="Notifications"
      subtitle={
        unread
          ? `${unread} activité${unread > 1 ? "s" : ""} non lue${unread > 1 ? "s" : ""}.`
          : "Vous avez lu toutes les activités."
      }
      onClose={onClose}
    >
      <div className="notification-tools">
        <span className="light-badge">
          <Bell size={12} />
          Votre espace
        </span>
        <button
          className="text-link"
          disabled={!unread || busy}
          onClick={async () => {
            setBusy(true);
            await mutate(
              { action: "readNotifications" },
              "Notifications marquées comme lues",
            );
            setBusy(false);
          }}
        >
          <CheckCheck size={14} />
          Tout marquer comme lu
        </button>
      </div>
      <div className="notifications-list">
        {data.activities.slice(0, 8).map((a) => (
          <div key={a.id} className={a.read ? "read" : "unread"}>
            <ActivityRow item={a} />
          </div>
        ))}
      </div>
      <button className="secondary-btn full-width" onClick={onAll}>
        Consulter l’historique
        <ArrowRight size={14} />
      </button>
    </Modal>
  );
}

export function ShortcutsDialog({ onClose }: { onClose: () => void }) {
  const shortcuts: [string, string[]][] = [
    ["Nouvelle tâche", ["N"]],
    ["Recherche rapide", ["Ctrl", "K"]],
    ["Mes tâches", ["T"]],
    ["Agent RENOIR", ["A"]],
    ["Calendrier", ["C"]],
    ["Vue d’ensemble", ["H"]],
    ["Mode concentration", ["F"]],
    ["Fermer une fenêtre", ["Échap"]],
    ["Afficher cette aide", ["?"]],
  ];
  return (
    <Modal
      title="Raccourcis clavier"
      subtitle="Votre espace au bout des doigts, sans quitter le clavier."
      onClose={onClose}
    >
      <div className="shortcut-intro">
        <Keyboard size={16} />
        <span>Les raccourcis sont inactifs pendant la saisie d’un texte.</span>
      </div>
      <div className="shortcut-list">
        {shortcuts.map(([label, keys]) => (
          <div className="shortcut-line" key={label}>
            <span>{label}</span>
            <span className="shortcut-keys">
              {keys.map((key) => (
                <kbd className="key" key={key}>
                  {key}
                </kbd>
              ))}
            </span>
          </div>
        ))}
      </div>
      <div className="dialog-actions">
        <span className="shortcuts-tip">
          <Sparkles size={13} /> Dites simplement « aide » à votre agent.
        </span>
        <button className="primary-btn" onClick={onClose}>
          Compris
          <Check size={15} />
        </button>
      </div>
    </Modal>
  );
}
