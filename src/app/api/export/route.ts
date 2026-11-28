import { apiError, loadWorkspace, sessionId } from "@/lib/workspace";
import { minutesLabel, repeatLabels, todayInParis } from "@/lib/types";

export const dynamic = "force-dynamic";

const clean = (value: string) =>
  value.replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");

const stamp = (day: string, time: string, offset = 0) => {
  const [hours, minutes] = (time || "09:00").split(":").map(Number);
  const date = new Date(`${day}T12:00:00`);
  if (!Number.isFinite(date.getTime())) return "";
  date.setHours(
    Number.isFinite(hours) ? hours : 9,
    (Number.isFinite(minutes) ? minutes : 0) + offset,
    0,
    0,
  );
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
    "T",
    String(date.getHours()).padStart(2, "0"),
    String(date.getMinutes()).padStart(2, "0"),
    "00",
  ].join("");
};
const utcStamp = () =>
  new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

const rules: Record<string, string> = {
  daily: "FREQ=DAILY",
  weekdays: "FREQ=WEEKLY;BYDAY=MO,TU,WE,TH,FR",
  weekly: "FREQ=WEEKLY",
  monthly: "FREQ=MONTHLY",
};

export async function GET(request: Request) {
  try {
    const id = await sessionId();
    const data = await loadWorkspace(id);
    const format = new URL(request.url).searchParams.get("format") ?? "ics";

    if (format === "md") {
      const lines = [
        `# ${data.profile.name} — Mes tâches`,
        "",
        `> Export du ${new Date().toLocaleDateString("fr-FR")} · ${data.spaces.length} espaces · RENOIR`,
        "",
      ];
      for (const space of data.spaces) {
        const items = data.tasks.filter((task) => task.spaceId === space.id);
        if (!items.length) continue;
        lines.push(`## ${space.name}`, "");
        for (const task of items) {
          lines.push(
            `- [${task.completed ? "x" : " "}] **${task.title}** · ${task.dueDate}${task.dueTime ? ` ${task.dueTime}` : ""} · priorité ${task.priority}${task.repeat !== "none" ? ` · ${repeatLabels[task.repeat].toLowerCase()}` : ""}`,
          );
          for (const step of task.steps)
            lines.push(`  - [${step.completed ? "x" : " "}] ${step.title}`);
          if (task.notes) lines.push(`  > ${task.notes.replace(/\n/g, " ")}`);
        }
        lines.push("");
      }
      return new Response(lines.join("\n"), {
        headers: {
          "Content-Type": "text/markdown; charset=utf-8",
          "Content-Disposition": `attachment; filename="renoir-taches-${data.today}.md"`,
          "Cache-Control": "private, no-store",
        },
      });
    }

    const today = todayInParis();
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//RENOIR//Espace personnel//FR",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
      `X-WR-CALNAME:RENOIR · ${clean(data.profile.name)}`,
      "X-WR-TIMEZONE:Europe/Paris",
    ];
    for (const task of data.tasks.filter((item) => !item.completed)) {
      const space = data.spaces.find((item) => item.id === task.spaceId);
      const time = task.dueTime || "09:00";
      lines.push(
        "BEGIN:VEVENT",
        `UID:${task.id}@renoir.workspace`,
        `DTSTAMP:${utcStamp()}`,
        `DTSTART;TZID=Europe/Paris:${stamp(task.dueDate, time)}`,
        `DTEND;TZID=Europe/Paris:${stamp(task.dueDate, time, task.minutes)}`,
        `SUMMARY:${clean(task.title)}`,
        `DESCRIPTION:${clean(`${space?.name ?? "Tâches"} · ${minutesLabel(task.minutes)}${task.notes ? ` · ${task.notes}` : ""}${task.steps.length ? ` · ${task.steps.filter((s) => s.completed).length}/${task.steps.length} étapes` : ""}`)}`,
        `CATEGORIES:${clean(space?.name ?? "Tâches")}`,
        `PRIORITY:${task.priority === "high" ? 1 : task.priority === "medium" ? 5 : 9}`,
        "STATUS:CONFIRMED",
      );
      if (rules[task.repeat]) lines.push(`RRULE:${rules[task.repeat]}`);
      lines.push("END:VEVENT");
    }
    lines.push("END:VCALENDAR");
    return new Response(lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="renoir-calendrier-${today}.ics"`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    return apiError(error);
  }
}
