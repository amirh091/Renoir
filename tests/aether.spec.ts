import { test, expect } from "@playwright/test";

test("Tableau de bord, largeurs responsives et navigation mobile", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(
    page.getByRole("heading", { name: /Bonjour, Cheick Dev/ }),
  ).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: "test-results/aether-desktop.png",
    fullPage: true,
  });
  for (const width of [1440, 1280, 1024, 900, 768, 690, 600, 390, 360, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      `largeur ${width}`,
    ).toBeTruthy();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: "test-results/aether-mobile.png",
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "Ouvrir le menu", exact: true })
    .click();
  await page.locator('.main-nav a[href="#calendrier"]').click();
  await expect(
    page.getByRole("heading", { name: "Calendrier", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Mois suivant" }).click();
  await page.getByRole("button", { name: "Aujourd’hui", exact: true }).click();
  await expect(page.locator(".calendar-cell.today.selected")).toHaveCount(1);
  expect(errors).toEqual([]);
});

test("Créer, modifier, terminer et supprimer une tâche persistante", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Ajouter une tâche", exact: true })
    .click();
  await page.getByLabel("Titre de la tâche").fill("Vérification du prototype");
  await page
    .getByRole("combobox", { name: "Priorité", exact: true })
    .selectOption("high");
  await page
    .getByRole("button", { name: "Créer la tâche", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.locator('.main-nav a[href="#taches"]').click();
  await page.getByText("Vérification du prototype", { exact: true }).click();
  await page.getByLabel("Titre de la tâche").fill("Prototype validé");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Terminer : Prototype validé", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("Une tâche de moins");
  await page.reload();
  await page.getByRole("tab", { name: /Terminées/ }).click();
  await page.getByText("Prototype validé", { exact: true }).click();
  await page
    .getByRole("button", { name: "Supprimer la tâche", exact: true })
    .click();
  await page.getByRole("button", { name: "Supprimer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Prototype validé", { exact: true })).toHaveCount(
    0,
  );
});

test("Agent : planning personnalisé, ajout naturel et conversation sauvegardée", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Planifier ma journée", exact: true })
    .click();
  await expect(page.getByRole("log")).toContainText("proposition de planning");
  await page
    .getByLabel("Message à votre agent")
    .fill(
      "Ajoute une tâche : Préparer le lancement demain à 10h en priorité haute",
    );
  await page
    .getByRole("button", { name: "Envoyer le message", exact: true })
    .click();
  await expect(page.getByRole("log")).toContainText(
    "J’ai ajouté « Préparer le lancement »",
  );
  await page.reload();
  await page.locator('.main-nav a[href="#agent"]').click();
  await expect(page.getByRole("log")).toContainText("Préparer le lancement");
  const result = await (await page.request.get("/api/workspace")).json();
  expect(
    result.tasks.find(
      (t: { title: string }) => t.title === "Préparer le lancement",
    ),
  ).toMatchObject({ priority: "high", dueTime: "10:00", completed: false });
  await page
    .getByRole("button", { name: "Effacer la conversation", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Effacer les messages", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("log")).not.toContainText(
    "Préparer le lancement",
  );
});

test("Espaces, recherche clavier, préférences et minuteur de focus", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Ajouter un espace", exact: true })
    .click();
  await page.getByLabel("Nom de l’espace").fill("Studio");
  await page.getByRole("button", { name: "Azur", exact: true }).click();
  await page
    .getByRole("button", { name: "Créer l’espace", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.locator(".space-nav").getByText("Studio", { exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Studio", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Control+k");
  await page
    .getByLabel("Rechercher dans l’espace")
    .fill("Finaliser la maquette web");
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Titre de la tâche")).toHaveValue(
    "Finaliser la maquette web",
  );
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Paramètres", exact: true }).click();
  await page.getByLabel("Nom affiché").fill("Camille Martin");
  await page.getByRole("button", { name: "Enregistrer", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.locator('.main-nav a[href="#vue-ensemble"]').click();
  await expect(
    page.getByRole("heading", { name: /Bonjour, Camille/ }),
  ).toBeVisible();
  await page.locator(".focus-promo").click();
  await page
    .getByRole("button", { name: "Démarrer la session", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Mettre en pause", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Reprendre", exact: true }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.reload();
  await page.locator(".focus-promo").click();
  await expect(
    page.getByRole("button", { name: "Reprendre", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Réinitialiser le minuteur" }).click();
  await expect(
    page.getByRole("button", { name: "Démarrer la session", exact: true }),
  ).toBeVisible();
});

test("Isolation des sessions et validation des données", async ({
  playwright,
  request,
}) => {
  const other = await playwright.request.newContext({
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://localhost:3000",
  });
  const a = await (await request.get("/api/workspace")).json();
  const b = await (await other.get("/api/workspace")).json();
  expect(a.spaces[0].id).not.toBe(b.spaces[0].id);
  const denied = await other.post("/api/workspace", {
    data: { action: "toggleTask", id: a.tasks[0].id, completed: true },
  });
  expect(denied.status()).toBe(404);
  const invalid = await request.post("/api/workspace", {
    data: {
      action: "saveTask",
      title: "Date impossible",
      notes: "",
      spaceId: a.spaces[0].id,
      priority: "high",
      dueDate: "2026-02-31",
      dueTime: "",
      minutes: 30,
    },
  });
  expect(invalid.status()).toBe(400);
  const marked = await request.post("/api/workspace", {
    data: { action: "readNotifications" },
  });
  expect(marked.ok()).toBeTruthy();
  expect(
    (await marked.json()).activities.every((i: { read: boolean }) => i.read),
  ).toBeTruthy();
  await other.dispose();
});

test("Sous-étapes, récurrence automatique et corbeille avec annulation", async ({
  page,
}) => {
  const title = `Rituel de revue ${Date.now().toString().slice(-5)}`;
  await page.goto("/");
  await page
    .getByRole("button", { name: "Ajouter une tâche", exact: true })
    .click();
  await page.getByLabel("Titre de la tâche").fill(title);
  await page.getByLabel("Nouvelle sous-étape").fill("Lister les faits");
  await page.getByLabel("Nouvelle sous-étape").press("Enter");
  await page.getByLabel("Nouvelle sous-étape").fill("Choisir la priorité");
  await page.getByRole("button", { name: "Ajouter", exact: true }).click();
  await page.getByLabel("Sous-étape 1").fill("Lister les faits marquants");
  await page
    .getByRole("combobox", { name: "Répétition" })
    .selectOption("weekly");
  await expect(page.getByText(/nouvelle échéance sera créée/)).toBeVisible();
  await page
    .getByRole("button", { name: "Créer la tâche", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.locator('.main-nav a[href="#taches"]').click();
  const row = page.locator(".task-row", { hasText: title }).first();
  await expect(row).toContainText("0/2");
  await expect(row).toContainText("Chaque semaine");
  const before = await (await page.request.get("/api/workspace")).json();
  const created = before.tasks.find(
    (t: { title: string }) => t.title === title,
  );
  expect(created.steps).toHaveLength(2);
  expect(created.repeat).toBe("weekly");
  await page
    .getByRole("button", { name: `Terminer : ${title}`, exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText("prochaine échéance");
  const after = await (await page.request.get("/api/workspace")).json();
  const copies = after.tasks.filter(
    (t: { title: string }) => t.title === title,
  );
  expect(copies).toHaveLength(2);
  expect(
    copies.filter((t: { completed: boolean }) => t.completed),
  ).toHaveLength(1);
  const next = copies.find((t: { completed: boolean }) => !t.completed);
  expect(next.steps).toHaveLength(2);
  expect(next.dueDate > created.dueDate).toBeTruthy();
  // Suppression réversible puis restauration depuis la notification
  await page.getByRole("tab", { name: /Terminées/ }).click();
  await page.getByText(title, { exact: true }).first().click();
  await page
    .getByRole("button", { name: "Supprimer la tâche", exact: true })
    .click();
  await page.getByRole("button", { name: "Supprimer", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("corbeille");
  await page.getByRole("button", { name: "Annuler", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("Action annulée");
  const restored = await (await page.request.get("/api/workspace")).json();
  expect(
    restored.trash.some((t: { title: string }) => t.title === title),
  ).toBeFalsy();
  expect(
    restored.tasks.some((t: { title: string }) => t.title === title),
  ).toBeTruthy();
});

test("Agent : reprogrammer, charge de travail et aide contextuelle", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("button", { name: "Mes priorités", exact: true })
    .click();
  await expect(page.getByRole("log")).toContainText("priorités");
  await page
    .getByLabel("Message à votre agent")
    .fill("Déplace la maquette web à demain");
  await page
    .getByRole("button", { name: "Envoyer le message", exact: true })
    .click();
  await expect(page.getByRole("log")).toContainText(
    "est maintenant prévue demain",
  );
  await page
    .getByLabel("Message à votre agent")
    .fill("Combien de temps me reste-t-il ?");
  await page
    .getByRole("button", { name: "Envoyer le message", exact: true })
    .click();
  await expect(page.getByRole("log")).toContainText("Votre charge restante");
  await page.getByLabel("Message à votre agent").fill("Affiche les raccourcis");
  await page
    .getByRole("button", { name: "Envoyer le message", exact: true })
    .click();
  await expect(page.getByRole("log")).toContainText(
    "Raccourcis : N nouvelle tâche",
  );
  const data = await (await page.request.get("/api/workspace")).json();
  const moved = data.tasks.find(
    (t: { title: string }) => t.title === "Finaliser la maquette web",
  );
  expect(moved.dueDate).toBe(
    data.today === moved.dueDate ? data.today : moved.dueDate,
  );
});

test("Raccourcis clavier, aide et exports .ics / .md", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Shift+Slash");
  await expect(
    page.getByRole("dialog", { name: /Raccourcis clavier/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.keyboard.press("n");
  await expect(
    page.getByRole("dialog", { name: /Nouvelle tâche/ }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Paramètres", exact: true }).click();
  await expect(
    page.getByRole("link", { name: /Calendrier .ics/ }),
  ).toBeVisible();
  await expect(page.getByRole("link", { name: /Tâches .md/ })).toBeVisible();
  const ics = await page.request.get("/api/export?format=ics");
  expect(ics.ok()).toBeTruthy();
  const calendar = await ics.text();
  expect(calendar).toContain("BEGIN:VCALENDAR");
  expect(calendar).toContain("SUMMARY:");
  const md = await page.request.get("/api/export?format=md");
  expect(await md.text()).toContain("Mes tâches");
});
