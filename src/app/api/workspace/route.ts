import { eq } from "drizzle-orm";
import { db } from "@/db";
import { activities, messages, spaces, workspaces } from "@/db/schema";
import {
  apiError,
  cleanText,
  ensureWorkspace,
  InputError,
  loadWorkspace,
  saveTask,
  sessionId,
  setTaskDeleted,
  setTaskDone,
  validId,
  validateTask,
} from "@/lib/workspace";

export const dynamic = "force-dynamic";
export async function GET() {
  try {
    const id = await sessionId();
    await ensureWorkspace(id);
    return Response.json(await loadWorkspace(id), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (e) {
    return apiError(e);
  }
}
export async function POST(req: Request) {
  try {
    if (!req.headers.get("content-type")?.includes("application/json"))
      throw new InputError("Format non accepté.", 415);
    const id = await sessionId();
    const b = await req.json().catch(() => {
      throw new InputError("Requête invalide.");
    });
    if (!b || typeof b !== "object") throw new InputError("Requête invalide.");
    switch (b.action) {
      case "saveTask":
        await saveTask(
          id,
          await validateTask(id, b),
          b.id ? validId(b.id) : undefined,
        );
        break;
      case "toggleTask":
        if (typeof b.completed !== "boolean")
          throw new InputError("État invalide.");
        await setTaskDone(id, validId(b.id), b.completed);
        break;
      case "deleteTask":
        await setTaskDeleted(id, validId(b.id), true);
        break;
      case "restoreTask":
        await setTaskDeleted(id, validId(b.id), false);
        break;
      case "addSpace": {
        const name = cleanText(b.name, 35);
        if (!["violet", "mint", "peach", "blue"].includes(b.color))
          throw new InputError("Couleur invalide.");
        const existing = await db
          .select()
          .from(spaces)
          .where(eq(spaces.ownerId, id));
        if (existing.length >= 20)
          throw new InputError(
            "Votre espace peut contenir jusqu’à 20 projets.",
          );
        if (
          existing.some(
            (s) => s.name.toLocaleLowerCase() === name.toLocaleLowerCase(),
          )
        )
          throw new InputError("Un espace porte déjà ce nom.");
        await db.transaction(async (tx) => {
          await tx.insert(spaces).values({ ownerId: id, name, color: b.color });
          await tx.insert(activities).values({
            ownerId: id,
            kind: "space",
            title: `Espace ${name}`,
            detail: "Espace créé",
          });
        });
        break;
      }
      case "settings": {
        const name = cleanText(b.name, 48);
        const focusDuration = Number(b.focusDuration);
        if (
          ![15, 25, 45, 50].includes(focusDuration) ||
          typeof b.notifications !== "boolean"
        )
          throw new InputError("Préférences invalides.");
        await db
          .update(workspaces)
          .set({ name, focusDuration, notifications: b.notifications })
          .where(eq(workspaces.id, id));
        break;
      }
      case "readNotifications":
        await db
          .update(activities)
          .set({ read: true })
          .where(eq(activities.ownerId, id));
        break;
      case "clearChat":
        await db.delete(messages).where(eq(messages.ownerId, id));
        break;
      case "finishFocus": {
        const duration = Number(b.minutes);
        if (![15, 25, 45, 50].includes(duration))
          throw new InputError("Durée invalide.");
        await db.insert(activities).values({
          ownerId: id,
          kind: "focus",
          title: `Session de concentration de ${duration} min`,
          detail: "Focus terminé",
        });
        break;
      }
      default:
        throw new InputError("Action inconnue.");
    }
    return Response.json(await loadWorkspace(id));
  } catch (e) {
    return apiError(e);
  }
}
