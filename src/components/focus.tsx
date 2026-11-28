"use client";
import { Headphones, Pause, Play, RotateCcw } from "lucide-react";
import type { WorkspaceData } from "@/lib/types";
import { Modal } from "./ui";
import type { useFocusTimer } from "./focus-timer";

export function FocusDialog({
  data,
  timer,
  onClose,
}: {
  data: WorkspaceData;
  timer: ReturnType<typeof useFocusTimer>;
  onClose: () => void;
}) {
  const pct = timer.remaining / (timer.duration * 60);
  return (
    <Modal
      title="Mode concentration"
      subtitle="Un instant de calme. Une seule tâche."
      className="focus-modal"
      onClose={onClose}
    >
      <div className="focus-durations">
        {[15, 25, 45, 50].map((n) => (
          <button
            key={n}
            className={timer.duration === n ? "selected" : ""}
            disabled={timer.started}
            onClick={() => timer.setDuration(n)}
          >
            {n} min
          </button>
        ))}
      </div>
      <div className="focus-clock">
        <svg viewBox="0 0 200 200" aria-hidden="true">
          <defs>
            <linearGradient id="timer-gradient">
              <stop stopColor="#a086ec" />
              <stop offset="1" stopColor="#83d6c5" />
            </linearGradient>
          </defs>
          <circle
            cx="100"
            cy="100"
            r="91"
            stroke="rgba(255,255,255,.05)"
            strokeWidth="3"
            fill="none"
          />
          <circle
            cx="100"
            cy="100"
            r="91"
            stroke="url(#timer-gradient)"
            strokeWidth="3"
            strokeDasharray={`${pct * 571.77} 571.77`}
            transform="rotate(-90 100 100)"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
        <div>
          <Headphones size={21} />
          <strong>{timer.time}</strong>
          <span>
            {timer.end
              ? "EN CONCENTRATION"
              : timer.started
                ? "EN PAUSE"
                : "PRÊT À COMMENCER"}
          </span>
        </div>
      </div>
      <label className="focus-task-label">
        Tâche associée
        <select
          value={timer.task}
          onChange={(e) => timer.setTask(e.target.value)}
        >
          <option value="">Session libre</option>
          {data.tasks
            .filter((t) => !t.completed)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
        </select>
      </label>
      <div className="focus-actions">
        <button
          className="primary-btn"
          onClick={timer.end ? timer.pause : timer.start}
        >
          {timer.end ? <Pause size={15} /> : <Play size={15} />}{" "}
          {timer.end
            ? "Mettre en pause"
            : timer.started
              ? "Reprendre"
              : "Démarrer la session"}
        </button>
        {timer.started && (
          <button
            className="secondary-btn"
            aria-label="Réinitialiser le minuteur"
            onClick={timer.reset}
          >
            <RotateCcw size={15} />
          </button>
        )}
      </div>
      <p className="focus-note">
        Le minuteur reste actif lorsque vous fermez cette fenêtre.
      </p>
    </Modal>
  );
}
