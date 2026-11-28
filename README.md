# RENOIR Workspace

Un espace personnel de productivité en français, conçu avec Next.js App Router, React, TypeScript et PostgreSQL via Drizzle ORM. L’interface utilise une police variable locale, des illustrations originales et des surfaces vitrées aux accents lavande, menthe et pêche.

## Fonctionnalités

- Tableau de bord : nombre de tâches en cours et terminées, durée de travail planifiée, activité récente.
- Tâches : création, modification, clôture, réouverture, échéance, horaire, priorité, notes et estimation de durée.
- Sous-étapes avec progression visible, récurrence quotidienne / en semaine / hebdomadaire / mensuelle, et prochaine occurrence créée automatiquement à la clôture.
- Corbeille réversible, restauration depuis l’onglet dédié et annulation immédiate des dernières actions.
- Espaces personnalisables, filtres, recherche et calendrier mensuel avec agenda quotidien.
- Assistant intégré : planification, priorisation, bilan et commandes de gestion de tâches en français. Les messages et les modifications sont sauvegardés.
- Recherche rapide avec **Ctrl/⌘ K**, navigation au clavier, dialogues avec gestion du focus et respect des préférences de mouvement réduit.
- Minuteur de concentration persistant, avec pause, reprise et journal de fin de session.
- Agent capable de prioriser, planifier la semaine, déplacer une tâche, la supprimer, calculer la charge restante et expliquer ses capacités.
- Exports autonomes : calendrier iCalendar (`.ics`, avec récurrences) et liste Markdown (`.md`).

## Démarrage

Utiliser Node.js 22 et une instance PostgreSQL. Configurer `DATABASE_URL` dans `.env`, puis installer les dépendances avec `npm install`. Appliquer les tables avec `npx drizzle-kit push`, et lancer `npm run dev`.

Dans l’environnement de prévisualisation géré, initialiser le serveur PostgreSQL avec l’outil de démarrage fourni avant d’appliquer le schéma. Le point de contrôle `/api/health` vérifie la connexion à la base.

Les données d’exemple ne sont créées qu’une fois pour chaque nouvel espace. Les tâches, conversations et préférences sont ensuite stockées côté serveur. Le cookie de session privé et HttpOnly identifie le navigateur : il ne s’agit pas d’une authentification multi-appareils. Sa suppression crée un nouvel espace, sans effacer les données de la base.

## Modes de l’agent

Le **mode intégré** ne nécessite pas de clé externe. Il interprète les intentions de gestion de tâches et calcule ses propositions à partir des données réelles de l’espace. Exemples :

- « Planifie ma journée »
- « Priorise mes tâches »
- « Ajoute une tâche : Préparer la présentation demain à 10h en priorité haute »
- « Termine Préparer la présentation »
- « Fais mon bilan »
- « Déplace la maquette à vendredi »
- « Par quoi commencer ? » ou « Combien de temps me reste-t-il ? »
- « Ajoute une tâche : faire du sport chaque semaine »

Pour les échanges libres avec un modèle de langage, définir `OPENAI_API_KEY` sur le serveur. `OPENAI_MODEL` est facultatif (défaut : `gpt-4.1-mini`). L’intégration utilise l’API Responses avec `store: false`, une limite de temps et des réponses de repli explicites. Les commandes de gestion de tâches restent locales. La clé n’est jamais transférée au client. En mode étendu, le contexte utile des tâches et les derniers messages sont transmis au fournisseur ; le moteur actif est indiqué dans les paramètres.

## Structure

- `src/app` : page serveur, routes API, export iCalendar/Markdown, métadonnées et styles responsives.
- `src/components` : navigation, assistant, formulaires, calendrier, recherche et minuteur.
- `src/lib` : modèles partagés, validation, gestion des sessions et fonctions de persistance.
- `src/db` : connexion PostgreSQL et schéma Drizzle.
- `src/proxy.ts` : attribution d’une session privée.
- `tests/aether.spec.ts` : tests de bout en bout et d’isolation des espaces.

## Vérifications

Exécuter `npx next typegen`, `npm exec tsc -- --noEmit`, puis `npm run build`.

Une fois la version de production disponible, installer le navigateur avec `npx playwright install --with-deps chromium`, puis lancer `npx playwright test`. `PLAYWRIGHT_BASE_URL` permet de choisir l’URL à tester. Les tests utilisent des sessions isolées.

## Ressources graphiques

Les illustrations Aurora et l’orbe sont hébergées localement. La police DM Sans est distribuée sous SIL Open Font License (voir `public/fonts/OFL.txt`). Les icônes proviennent de Lucide. Le portrait d’exemple est fourni par Unsplash.
