# Bienvenue sur le projet FRONT IPPER 👋

## Description
> Cette application est destinée à être utilisée par les administrations publiques.

Les frontend est développé avec le framework Angular.
Le backend s'appuie principalement sur le framework FastAPI.

## Structure du projet

```
📦 ipper-front (frontend)
 ┣ 📂 deployment
 ┣ 📜 README.md
 ┗ 📂 src
   ┣ 📂 app
   ┃   ┣ 📂 core
   ┃   ┃   ┣ 📜 core.module.ts
   ┃   ┃   ┗ 📂 guards
   ┃   ┗ 📜 app.component.ts
   ┣ 📂 environments
   ┣ 📜 main.ts
   ┗ 📜 index.html

📦 ipper (backend)
 ┣ 📂 .gitlab
 ┣ 📜 .gitlab-ci.yml
 ┣ 📂 deployment
 ┣ 📜 README.md
 ┗ 📂 app

```
- 📂 deployment: docker-compose et Dockerfile pour les environnements
- 📂 core: Core module


# Pour contribuer

Les contributions sont les bienvenues : issues, pull requests, conventions de branches et de
commits, lancement du front en local sans secret… tout est dans [CONTRIBUTING.md](CONTRIBUTING.md).
Pour une faille de sécurité, voir [SECURITY.md](SECURITY.md).

# Tests E2E avec Playwright

Les tests end-to-end utilisent [Playwright](https://playwright.dev/) avec [playwright-bdd](https://github.com/nickvdyck/playwright-bdd) pour écrire les scénarios au format Gherkin (BDD).

### Structure

```
📂 e2e
 ┣ 📂 features          # Fichiers .feature (scénarios Gherkin)
 ┣ 📂 steps              # Step definitions (.steps.ts)
 ┣ 📂 support            # Fixtures, helpers et configuration auth
 ┗ 📜 localStorage.config.json  # Tokens d'authentification (non versionné)
```

### Prérequis

1. Créer le fichier d'authentification `e2e/localStorage.config.json` à partir de l'exemple :
```bash
cp e2e/localStorage.config.example.json e2e/localStorage.config.json
```
Renseignez-y vos tokens JWT valides (`app_token`, `app_refresh_token`, etc.).

> **Tip** : Vous pouvez exporter votre localStorage depuis une session authentifiée en collant ce snippet dans la console du navigateur, puis renommer le fichier téléchargé en `localStorage.config.json` :
> ```js
 const data = {};
 for (let i = 0; i < localStorage.length; i++) {
   const key = localStorage.key(i);
   data[key] = localStorage.getItem(key);
 }
 const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
 const a = document.createElement('a');
 a.href = URL.createObjectURL(blob);
 a.download = 'localStorage.json';
 a.click();
 URL.revokeObjectURL(a.href);
 console.log('localStorage exporté :', data);
> ```

2. Lancer l'application **dans un terminal séparé** avant de lancer les tests E2E :
```bash
npm run start:local
```
L'application doit être accessible sur `http://localhost:4200`. (`npm start` sans
suffixe proxifie `/api` vers dev.ipper.fr ; pour un backend local ou les E2E,
utilisez `start:local`.)

> **Important** : Ne lancez pas `npm start` et les tests E2E dans le même terminal. Les tests E2E utilisent les tokens JWT du fichier `localStorage.config.json` pour s'authentifier. Si l'application est démarrée par Playwright (via `webServer` par exemple), le refresh de page peut provoquer une perte du token et faire échouer les tests. En lançant l'application indépendamment, vous gardez le contrôle sur la session et pouvez rafraîchir vos tokens si nécessaire.

### Commandes

| Commande | Description |
|---|---|
| `npm run e2e` | Lancer tous les tests E2E en mode headless |
| `npm run e2e:headed` | Lancer les tests avec le navigateur visible |
| `npm run e2e:ui` | Ouvrir l'interface graphique Playwright |
| `npm run e2e:install` | Installer Chromium (fait automatiquement par les commandes ci-dessus) |
| `npm run e2e:report` | Afficher le dernier rapport de tests |

> **Note** : Les commandes `e2e`, `e2e:headed` et `e2e:ui` installent automatiquement Chromium via `e2e:install` avant de lancer les tests. Il n'est plus nécessaire d'exécuter `npx playwright install` manuellement.

### Configuration

La configuration Playwright se trouve dans [playwright.config.ts](playwright.config.ts). Points clés :
- **Navigateur** : Chromium (Desktop Chrome)
- **Base URL** : `http://localhost:4200`
- **Screenshots** : uniquement en cas d'échec
- **Traces** : activées au premier retry
- **Reporters** : HTML standard + rapport Cucumber HTML

# Feature flags (gérés dans l'admin)

Un feature flag active une fonctionnalité pour tous les utilisateurs d'un environnement,
sans déploiement : un administrateur IPPER la bascule depuis _Admin › Feature flags_.
Le front relit les flags toutes les 5 minutes tant que l'onglet est visible, et dès que
l'onglet repasse au premier plan : le changement se propage sans rechargement de page.

```
Admin › Feature flags  (PUT /api/v1/admin/feature-flags/{name}, permission administration · écriture)
   ↓  AdminFeatureFlagStatesStore (domains/admin/feature-flags) : états stockés, chargés à l'ouverture de la page admin
   ↓  table feature_flag (back) : état seulement, le catalogue reste dans le front
   ↓  GET /api/v1/config  →  { "featureFlags": ["siteTableInlineEdit"] }   (public)
   ↓  FeatureFlagsStore (domaine) : httpResource chargée au bootstrap, rechargée par le store
   ↓       toutes les 5 min (FEATURE_FLAGS_REFRESH_INTERVAL_MS) si l'onglet est visible,
   ↓       et au retour au premier plan ; une erreur réseau garde les derniers flags connus
   ↓  store feature : computed(() => featureFlagsStore.isEnabled()('siteTableInlineEdit'))
   ↓  facade  →  template (@if)
```

## Déclarer un flag

Un littéral de plus dans `FeatureFlagName` (`src/app/domains/feature-flags/feature-flags.models.ts`)
et une entrée dans `FEATURE_FLAG_CATALOG`
(`src/app/domains/admin/feature-flags/feature-flag-states.models.ts`, libellé et description
affichés dans l'admin). Rien à faire côté back : la première bascule crée la ligne.

```ts
// domains/feature-flags/feature-flags.models.ts
export type FeatureFlagName = 'siteTableInlineEdit' | 'autreFlag';

// domains/admin/feature-flags/feature-flag-states.models.ts
export const FEATURE_FLAG_CATALOG = [
  {
    name: 'autreFlag',
    label: 'Autre fonctionnalité',
    description: 'Ce que le flag active.',
  },
];
```

## Consommer un flag

Dans un **store feature** ou une **facade**, jamais dans un composant (exception : le tag
« Nouveau », voir plus bas). `isEnabled()` est
un `computed` : la bascule se propage à tous les utilisateurs au prochain
rafraîchissement, sans rechargement.

```ts
isInlineEditEnabled: computed(() =>
  store._featureFlagsStore.isEnabled()('siteTableInlineEdit'),
),
```

Un flag peut donc passer à **off pendant qu'un utilisateur s'en sert**. La feature doit
le prévoir : ne jamais piéger l'utilisateur, le laisser terminer puis sortir par le chemin
normal. Référence : `SiteTableEditFacade.isModeSwitchVisible` / `canSwitchMode` gardent
le switch Lecture / Édition tant que l'utilisateur est en édition, sans lui permettre d'y
revenir.

Dans les tests unitaires, remplacer le store domaine :

```ts
{ provide: FeatureFlagsStore, useValue: { isEnabled: () => (name) => enabledFlags().includes(name) } }
```

En E2E, le flag est off par défaut sur la CI : le `*.setup.ts` de la feature l'active via
`enableFeatureFlag(name, token)` (`e2e/support/feature-flags.ts`) et le teardown le remet
dans son état initial avec `restoreFeatureFlag` (référence : `e2e/features/tableau-sites/`).

## Afficher un tag « Nouveau »

Déclarer un flag par emplacement (`newTag…`, voir « Déclarer un flag »), puis poser le tag
à côté du libellé (onglet, titre d'encart, entrée de menu), sans store ni facade :

```html
<ipper-new-tag *ipperNewTagFlag="'newTagSiteEvenementsTab'" />
```

Importer `NewTagComponent` et `NewTagFlagDirective`, qui n'accepte que les flags `newTag…`. Le tag ne dépend d'aucune permission :
il s'affiche pour tous les rôles qui voient l'emplacement.

## Retirer un flag

Une fois la feature généralisée : supprimer le littéral, l'entrée du catalogue et les
`@if`. La ligne restée en base apparaît alors dans _Admin › Feature flags › Flags
obsolètes_ ; la supprimer (permission administration · suppression) pour qu'un futur flag
du même nom ne reprenne pas son état.

## Règles

- Un flag n'est pas une sécurité : `GET /config` est public, la feature derrière garde ses
  permissions (`canWrite`, guards).
- Un flag absent du back est off. En local, basculez-le depuis l'admin ou via
  `PUT /api/v1/admin/feature-flags/<name>` avec `{ "isEnabled": true }`.
- Un flag est temporaire : il a vocation à être retiré.

# Versionning lors des tags/releases (étiquettes):

1er chiffre : release majeure : chore (1 par an environ)
2ème chiffre : release intermédiaire : feat (1 par sprint au moins)
3ème chiffre : hotfix, fix, doc
