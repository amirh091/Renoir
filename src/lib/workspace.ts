import { APP_NAME } from "@/lib/brand";
import { cookies } from "next/headers";
import { and, asc, desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  activities,
  messages,
  spaces,
  taskSteps,
  tasks,
  workspaces,
} from "@/db/schema";
import {
  nextOccurrence,
  shiftDay,
  todayInParis,
  type Repeat,
  type Step,
  type Task,
  type TaskInput,
  type WorkspaceData,
} from "./types";

export class InputError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export async function sessionId() {
  const id = (await cookies()).get("aether_session")?.value;
  if (!id || !/^[0-9a-f-]{36}$/i.test(id))
    throw new InputError("Session expirée. Rechargez votre espace.", 401);
  return id;
}
export function cleanText(value: unknown, max: number, required = true) {
  if (
    typeof value !== "string" ||
    value.trim().length > max ||
    (required && !value.trim())
  )
    throw new InputError("Vérifiez les champs du formulaire.");
  return value.trim();
}
export function validId(value: unknown): string {
  if (
    typeof value !== "string" ||
    !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value)
  )
    throw new InputError("Identifiant invalide.");
  return value;
}

export async function ensureWorkspace(ownerId: string) {
  const today = todayInParis();
  await db.transaction(async (tx) => {
    const added = await tx
      .insert(workspaces)
      .values({ id: ownerId, name: "Cheick Dev" })
      .onConflictDoNothing()
      .returning({ id: workspaces.id });
    if (!added.length) return;
    const s = await tx
      .insert(spaces)
      .values([
        { ownerId, name: "Professionnel", color: "violet" },
        { ownerId, name: "Personnel", color: "mint" },
        { ownerId, name: "Créatif", color: "peach" },
      ])
      .returning();
    const open: [string, number, string, number, string, number, string][] = [
      [
        "Finaliser la maquette web",
        0,
        "high",
        0,
        "10:00",
        45,
        "Vérifier les écrans principaux et préparer la version à partager.",
      ],
      [
        "Préparer la réunion d’équipe",
        0,
        "medium",
        0,
        "14:00",
        30,
        "Rassembler les points à aborder et les prochaines échéances.",
      ],
      [
        "Rassembler les inspirations",
        2,
        "low",
        0,
        "16:00",
        30,
        "Sélectionner les références visuelles pour le prochain projet.",
      ],
      ["Relire le brief créatif", 2, "high", 1, "09:30", 60, ""],
      ["Organiser ma bibliothèque", 1, "low", 1, "", 20, ""],
      ["Faire le point sur le projet", 0, "medium", 2, "11:00", 30, ""],
      ["Planifier ma semaine", 1, "medium", 3, "", 30, ""],
      ["Explorer une nouvelle palette", 2, "low", 4, "", 25, ""],
    ];
    await tx.insert(tasks).values(
      open.map(([title, i, priority, d, dueTime, minutes, notes], n) => ({
        ownerId,
        title,
        spaceId: s[i].id,
        priority,
        dueDate: shiftDay(today, d),
        dueTime,
        minutes,
        notes,
        createdAt: new Date(
          Date.now() -
            [5.9, 0.035, 3.6, 4.8, 0.35, 1.2, 5.3, 2.8][n] * 86400000,
        ),
      })),
    );
    const doneTitles = [
      "Valider la palette de couleurs",
      "Classer les notes de réunion",
      "Mettre à jour le portfolio",
      "Créer le moodboard",
      "Relire la proposition",
      "Exporter les illustrations",
      "Préparer le bilan hebdomadaire",
      "Trier les références",
      "Dessiner les icônes",
      "Réviser le parcours utilisateur",
      "Partager le compte rendu",
      "Organiser les fichiers",
      "Archiver le dossier précédent",
      "Nettoyer la boîte de réception",
      "Sélectionner les typographies",
      "Revoir le planning",
      "Esquisser la page d’accueil",
      "Tester les contrastes",
      "Documenter les composants",
      "Préparer les ressources",
      "Finaliser le prototype",
      "Vérifier la navigation",
      "Compiler les retours",
      "Rédiger la note de cadrage",
    ];
    await tx.insert(tasks).values(
      doneTitles.map((title, n) => {
        const d = new Date(
          Date.now() - (n === 0 ? 12 * 60000 : n * 0.85 * 86400000),
        );
        return {
          ownerId,
          title,
          spaceId: s[n % 3].id,
          priority: "medium",
          dueDate: shiftDay(today, -n),
          completed: true,
          completedAt: d,
          createdAt: new Date(d.getTime() - 2 * 86400000),
          minutes: 25,
        };
      }),
    );
    await tx.insert(activities).values([
      {
        ownerId,
        kind: "completed",
        title: "Valider la palette de couleurs",
        detail: "Tâche terminée",
        createdAt: new Date(Date.now() - 12 * 60000),
      },
      {
        ownerId,
        kind: "created",
        title: "Préparer la réunion d’équipe",
        detail: "Tâche ajoutée",
        createdAt: new Date(Date.now() - 48 * 60000),
      },
      {
        ownerId,
        kind: "space",
        title: "Votre espace Créatif est prêt",
        detail: "Espace créé",
        createdAt: new Date(Date.now() - 96 * 60000),
      },
    ]);
  });
}

export async function loadWorkspace(ownerId: string): Promise<WorkspaceData> {
  const [p, ss, tt, st, mm, aa] = await Promise.all([
    db.select().from(workspaces).where(eq(workspaces.id, ownerId)).limit(1),
    db
      .select()
      .from(spaces)
      .where(eq(spaces.ownerId, ownerId))
      .orderBy(asc(spaces.createdAt)),
    db
      .select()
      .from(tasks)
      .where(eq(tasks.ownerId, ownerId))
      .orderBy(asc(tasks.createdAt)),
    db
      .select()
      .from(taskSteps)
      .where(eq(taskSteps.ownerId, ownerId))
      .orderBy(asc(taskSteps.createdAt)),
    db
      .select()
      .from(messages)
      .where(eq(messages.ownerId, ownerId))
      .orderBy(desc(messages.createdAt))
      .limit(100),
    db
      .select()
      .from(activities)
      .where(eq(activities.ownerId, ownerId))
      .orderBy(desc(activities.createdAt))
      .limit(80),
  ]);
  if (!p[0]) throw new InputError("Espace introuvable.", 404);
  const stepsByTask = new Map<string, Step[]>();
  for (const step of st) {
    const list = stepsByTask.get(step.taskId) ?? [];
    list.push({ id: step.id, title: step.title, completed: step.completed });
    stepsByTask.set(step.taskId, list);
  }
  const toTask = (t: typeof tasks.$inferSelect): Task => ({
    id: t.id,
    title: t.title,
    notes: t.notes,
    spaceId: t.spaceId,
    dueDate: t.dueDate,
    dueTime: t.dueTime,
    minutes: t.minutes,
    priority: t.priority as Task["priority"],
    completed: t.completed,
    repeat: t.repeatRule as Repeat,
    steps: stepsByTask.get(t.id) ?? [],
    createdAt: t.createdAt.toISOString(),
    completedAt: t.completedAt?.toISOString() ?? null,
    deletedAt: t.deletedAt?.toISOString() ?? null,
  });
  return {
    profile: {
      name: p[0].name,
      notifications: p[0].notifications,
      focusDuration: p[0].focusDuration,
    },
    today: todayInParis(),
    engine: process.env.OPENAI_API_KEY ? "openai" : "local",
    spaces: ss.map(({ id, name, color }) => ({
      id,
      name,
      color: color as WorkspaceData["spaces"][number]["color"],
    })),
    tasks: tt.filter((t) => !t.deletedAt).map(toTask),
    trash: tt
      .filter((t) => Boolean(t.deletedAt))
      .sort(
        (a, b) => (b.deletedAt?.getTime() ?? 0) - (a.deletedAt?.getTime() ?? 0),
      )
      .slice(0, 60)
      .map(toTask),
    messages: mm.reverse().map((m) => ({
      id: m.id,
      role: m.role as "assistant" | "user",
      content: m.content,
      createdAt: m.createdAt.toISOString(),
    })),
    activities: aa.map(({ id, kind, title, detail, read, createdAt }) => ({
      id,
      kind,
      title,
      detail,
      read,
      createdAt: createdAt.toISOString(),
    })),
  };
}

export async function validateTask(
  ownerId: string,
  input: Record<string, unknown>,
): Promise<TaskInput> {
  const title = cleanText(input.title, 160),
    notes = cleanText(input.notes ?? "", 4000, false),
    spaceId = validId(input.spaceId);
  const [s] = await db
    .select({ id: spaces.id })
    .from(spaces)
    .where(and(eq(spaces.id, spaceId), eq(spaces.ownerId, ownerId)));
  if (!s) throw new InputError("Choisissez un espace valide.");
  const priority = input.priority;
  if (priority !== "high" && priority !== "medium" && priority !== "low")
    throw new InputError("Priorité invalide.");
  const dueDate = cleanText(input.dueDate, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(dueDate) ||
    !Number.isFinite(Date.parse(dueDate)) ||
    new Date(dueDate).toISOString().slice(0, 10) !== dueDate
  )
    throw new InputError("Date invalide.");
  const dueTime = cleanText(input.dueTime ?? "", 5, false);
  if (dueTime && !/^([01]\d|2[0-3]):[0-5]\d$/.test(dueTime))
    throw new InputError("Heure invalide.");
  const minutes = Number(input.minutes ?? 30);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > 1440)
    throw new InputError(
      "La durée doit être comprise entre 1 et 1440 minutes.",
    );
  const repeat = input.repeat ?? "none";
  if (
    !["none", "daily", "weekdays", "weekly", "monthly"].includes(
      repeat as string,
    )
  )
    throw new InputError("Récurrence invalide.");
  if (input.steps !== undefined && !Array.isArray(input.steps))
    throw new InputError("Sous-étapes invalides.");
  const steps = (
    Array.isArray(input.steps) ? input.steps.slice(0, 30) : []
  ).map((raw) => {
    if (!raw || typeof raw !== "object")
      throw new InputError("Sous-étape invalide.");
    const step = raw as Record<string, unknown>;
    return {
      id: typeof step.id === "string" ? validId(step.id) : undefined,
      title: cleanText(step.title, 160),
      completed: step.completed === true,
    };
  });
  return {
    title,
    notes,
    spaceId,
    priority,
    dueDate,
    dueTime,
    minutes,
    repeat: repeat as Repeat,
    steps,
  };
}

export async function saveTask(ownerId: string, task: TaskInput, id?: string) {
  const { steps, repeat, ...fields } = task;
  await db.transaction(async (tx) => {
    let taskId = "";
    if (id) {
      taskId = validId(id);
      const result = await tx
        .update(tasks)
        .set({ ...fields, repeatRule: repeat })
        .where(and(eq(tasks.ownerId, ownerId), eq(tasks.id, taskId)))
        .returning({ id: tasks.id });
      if (!result.length) throw new InputError("Tâche introuvable.", 404);
    } else {
      const [created] = await tx
        .insert(tasks)
        .values({ ...fields, repeatRule: repeat, ownerId })
        .returning({ id: tasks.id });
      taskId = created.id;
    }
    const existing = await tx
      .select({ id: taskSteps.id })
      .from(taskSteps)
      .where(and(eq(taskSteps.taskId, taskId), eq(taskSteps.ownerId, ownerId)));
    const kept = new Set(steps.flatMap((step) => (step.id ? [step.id] : [])));
    const removed = existing
      .filter((step) => !kept.has(step.id))
      .map((step) => step.id);
    if (removed.length)
      await tx
        .delete(taskSteps)
        .where(
          and(eq(taskSteps.ownerId, ownerId), inArray(taskSteps.id, removed)),
        );
    for (const step of steps) {
      if (step.id && existing.some((item) => item.id === step.id))
        await tx
          .update(taskSteps)
          .set({ title: step.title, completed: step.completed })
          .where(
            and(eq(taskSteps.id, step.id), eq(taskSteps.ownerId, ownerId)),
          );
      else
        await tx.insert(taskSteps).values({
          ownerId,
          taskId,
          title: step.title,
          completed: step.completed,
        });
    }
    await tx.insert(activities).values({
      ownerId,
      kind: id ? "updated" : "created",
      title: fields.title,
      detail: id ? "Tâche modifiée" : "Tâche ajoutée",
    });
  });
}

export async function setTaskDone(
  ownerId: string,
  id: string,
  completed: boolean,
) {
  await db.transaction(async (tx) => {
    const [task] = await tx
      .update(tasks)
      .set({ completed, completedAt: completed ? new Date() : null })
      .where(and(eq(tasks.ownerId, ownerId), eq(tasks.id, validId(id))))
      .returning();
    if (!task) throw new InputError("Tâche introuvable.", 404);
    await tx.insert(activities).values({
      ownerId,
      kind: completed ? "completed" : "updated",
      title: task.title,
      detail: completed ? "Tâche terminée" : "Tâche rouverte",
    });
    if (!completed || task.repeatRule === "none") return;
    const nextDay = nextOccurrence(
      task.dueDate,
      task.repeatRule as Repeat,
      todayInParis(),
    );
    if (!nextDay) return;
    const [existingNext] = await tx
      .select({ id: tasks.id })
      .from(tasks)
      .where(
        and(
          eq(tasks.ownerId, ownerId),
          eq(tasks.title, task.title),
          eq(tasks.dueDate, nextDay),
          eq(tasks.completed, false),
        ),
      )
      .limit(1);
    if (existingNext) return;
    const [copy] = await tx
      .insert(tasks)
      .values({
        ownerId,
        spaceId: task.spaceId,
        title: task.title,
        notes: task.notes,
        priority: task.priority,
        dueDate: nextDay,
        dueTime: task.dueTime,
        minutes: task.minutes,
        repeatRule: task.repeatRule,
      })
      .returning({ id: tasks.id });
    const source = await tx
      .select({ title: taskSteps.title })
      .from(taskSteps)
      .where(eq(taskSteps.taskId, task.id));
    if (source.length)
      await tx.insert(taskSteps).values(
        source.map((step) => ({
          ownerId,
          taskId: copy.id,
          title: step.title,
          completed: false,
        })),
      );
    await tx.insert(activities).values({
      ownerId,
      kind: "repeat",
      title: task.title,
      detail: `Récurrence · prochaine échéance ${nextDay}`,
    });
  });
}

export async function setTaskDeleted(
  ownerId: string,
  id: string,
  deleted: boolean,
) {
  await db.transaction(async (tx) => {
    const [task] = await tx
      .update(tasks)
      .set({ deletedAt: deleted ? new Date() : null })
      .where(and(eq(tasks.ownerId, ownerId), eq(tasks.id, validId(id))))
      .returning();
    if (!task) throw new InputError("Tâche introuvable.", 404);
    await tx.insert(activities).values({
      ownerId,
      kind: deleted ? "deleted" : "restored",
      title: task.title,
      detail: deleted ? "Déplacée dans la corbeille" : "Tâche restaurée",
    });
  });
}

export function apiError(e: unknown) {
  if (e instanceof InputError)
    return Response.json({ error: e.message }, { status: e.status });
  console.error(
    `${APP_NAME} workspace request failed:`,
    e instanceof Error ? e.message : "unknown error",
  );
  return Response.json(
    {
      error:
        "L’espace est momentanément indisponible. Réessayez dans un instant.",
    },
    { status: 500 },
  );
}
