"use client";
import { useState } from "react";
import { ArrowUpRight, Check, Plus, Repeat, Trash2, X } from "lucide-react";
import {
  priorityLabels,
  repeatLabels,
  type Priority,
  type Repeat as RepeatRule,
  type StepInput,
  type Task,
  type TaskInput,
  type WorkspaceData,
} from "@/lib/types";
import { Modal, type Mutate } from "./ui";

export function TaskDialog({
  data,
  task,
  date,
  spaceId,
  onClose,
  mutate,
}: {
  data: WorkspaceData;
  task?: Task;
  date?: string;
  spaceId?: string;
  onClose: () => void;
  mutate: Mutate;
}) {
  const [form, setForm] = useState<TaskInput>({
    title: task?.title ?? "",
    spaceId: task?.spaceId ?? spaceId ?? data.spaces[0].id,
    priority: task?.priority ?? "medium",
    dueDate: task?.dueDate ?? date ?? data.today,
    dueTime: task?.dueTime ?? "",
    minutes: task?.minutes ?? 30,
    notes: task?.notes ?? "",
    repeat: task?.repeat ?? "none",
    steps: [],
  });
  const [steps, setSteps] = useState<StepInput[]>(
    task?.steps.map((step) => ({
      id: step.id,
      title: step.title,
      completed: step.completed,
    })) ?? [],
  );
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false),
    [deleting, setDeleting] = useState(false);
  const field = <K extends keyof TaskInput>(k: K, val: TaskInput[K]) =>
    setForm((f) => ({ ...f, [k]: val }));
  const addStep = () => {
    const title = draft.trim();
    if (!title || steps.length >= 30) return;
    setSteps((items) => [...items, { title, completed: false }]);
    setDraft("");
  };
  return (
    <Modal
      title={task ? "Modifier la tâche" : "Nouvelle tâche"}
      subtitle={
        task
          ? "Ajustez les détails de votre prochaine étape."
          : "Une idée devient une action concrète."
      }
      onClose={() => {
        if (!busy) onClose();
      }}
    >
      <form
        className="dialog-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          const ok = await mutate(
            {
              action: "saveTask",
              ...form,
              steps,
              ...(task ? { id: task.id } : {}),
            },
            task ? "Tâche mise à jour" : "Nouvelle tâche ajoutée",
          );
          setBusy(false);
          if (ok) onClose();
        }}
      >
        <label>
          Titre de la tâche
          <input
            data-autofocus
            required
            maxLength={160}
            value={form.title}
            onChange={(e) => field("title", e.target.value)}
            placeholder="Que souhaitez-vous accomplir ?"
          />
        </label>
        <div className="form-grid">
          <label>
            Espace
            <select
              value={form.spaceId}
              onChange={(e) => field("spaceId", e.target.value)}
            >
              {data.spaces.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Priorité
            <select
              value={form.priority}
              onChange={(e) => field("priority", e.target.value as Priority)}
            >
              {Object.entries(priorityLabels).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-grid">
          <label>
            Échéance
            <input
              required
              type="date"
              value={form.dueDate}
              onChange={(e) => field("dueDate", e.target.value)}
            />
          </label>
          <label>
            Heure <small>facultatif</small>
            <input
              type="time"
              value={form.dueTime}
              onChange={(e) => field("dueTime", e.target.value)}
            />
          </label>
        </div>
        <div className="form-grid">
          <label>
            Durée estimée <small>minutes</small>
            <input
              required
              type="number"
              min={1}
              max={1440}
              value={form.minutes || ""}
              onChange={(e) => field("minutes", Number(e.target.value))}
            />
          </label>
          <label>
            Répétition
            <select
              value={form.repeat}
              onChange={(e) => field("repeat", e.target.value as RepeatRule)}
            >
              {Object.entries(repeatLabels).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
        </div>
        {form.repeat !== "none" && (
          <p className="dialog-note">
            <Repeat size={13} />
            Une nouvelle échéance sera créée automatiquement lorsque cette tâche
            sera terminée.
          </p>
        )}
        <div className="step-editor">
          <div className="step-editor-head">
            <span>
              Sous-étapes <small>{steps.length}/30</small>
            </span>
            {steps.length > 0 && (
              <small>
                {steps.filter((s) => s.completed).length}/{steps.length}{" "}
                terminées
              </small>
            )}
          </div>
          {steps.map((step, index) => (
            <div className="step-line" key={step.id ?? `new-${index}`}>
              <button
                type="button"
                className={`step-check ${step.completed ? "done" : ""}`}
                aria-label={`${step.completed ? "Rouvrir" : "Cocher"} : ${step.title}`}
                aria-pressed={step.completed}
                onClick={() =>
                  setSteps((items) =>
                    items.map((item, i) =>
                      i === index
                        ? { ...item, completed: !item.completed }
                        : item,
                    ),
                  )
                }
              >
                {step.completed && <Check size={10} />}
              </button>
              <input
                aria-label={`Sous-étape ${index + 1}`}
                value={step.title}
                maxLength={160}
                onChange={(e) =>
                  setSteps((items) =>
                    items.map((item, i) =>
                      i === index ? { ...item, title: e.target.value } : item,
                    ),
                  )
                }
              />
              <button
                type="button"
                className="tiny-icon"
                aria-label={`Retirer la sous-étape : ${step.title}`}
                onClick={() =>
                  setSteps((items) => items.filter((_, i) => i !== index))
                }
              >
                <X size={12} />
              </button>
            </div>
          ))}
          <div className="step-add">
            <input
              value={draft}
              maxLength={160}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addStep();
                }
              }}
              placeholder="Découper en petites étapes…"
              aria-label="Nouvelle sous-étape"
            />
            <button
              type="button"
              className="secondary-btn mini"
              onClick={addStep}
              disabled={!draft.trim() || steps.length >= 30}
            >
              <Plus size={12} /> Ajouter
            </button>
          </div>
        </div>
        <label>
          Notes <small>facultatif</small>
          <textarea
            rows={3}
            maxLength={4000}
            value={form.notes}
            onChange={(e) => field("notes", e.target.value)}
            placeholder="Ajoutez un peu de contexte…"
          />
        </label>
        {deleting ? (
          <div className="delete-confirm">
            <p>Déplacer cette tâche dans la corbeille ?</p>
            <button
              type="button"
              className="secondary-btn"
              onClick={() => setDeleting(false)}
            >
              La conserver
            </button>
            <button
              type="button"
              className="danger-btn"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                const ok = await mutate(
                  { action: "deleteTask", id: task?.id },
                  "Tâche déplacée dans la corbeille",
                  { action: "restoreTask", id: task?.id },
                );
                setBusy(false);
                if (ok) onClose();
              }}
            >
              Supprimer
            </button>
          </div>
        ) : (
          <div className="dialog-actions">
            {task && (
              <button
                type="button"
                className="icon-btn danger-icon"
                aria-label="Supprimer la tâche"
                onClick={() => setDeleting(true)}
              >
                <Trash2 size={16} />
              </button>
            )}
            <button type="button" className="secondary-btn" onClick={onClose}>
              Annuler
            </button>
            <button
              className="primary-btn"
              type="submit"
              disabled={busy || !form.title.trim()}
            >
              {busy
                ? "Enregistrement…"
                : task
                  ? "Enregistrer"
                  : "Créer la tâche"}
              <ArrowUpRight size={15} />
            </button>
          </div>
        )}
      </form>
    </Modal>
  );
}
