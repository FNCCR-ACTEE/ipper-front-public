# Contribuer à IPPER (front)

Merci de votre intérêt pour IPPER. Ce dépôt contient l'interface web, une application
Angular ; l'API se trouve dans le dépôt
[ipper-back](https://github.com/FNCCR-ACTEE/ipper-back-public).

Les issues et les pull requests extérieures sont les bienvenues : l'équipe les lit et y
répond. Ce guide explique comment signaler un problème, préparer un environnement de
développement et proposer une modification.

En participant, vous vous engagez à respecter le [code de conduite](CODE_OF_CONDUCT.md).

## Sommaire

1. [Signaler un bug ou proposer une évolution](#1-signaler-un-bug-ou-proposer-une-évolution)
2. [Prérequis](#2-prérequis)
3. [Lancer le front en local](#3-lancer-le-front-en-local)
4. [Workflow git](#4-workflow-git)
5. [Conventions de branches et de commits](#5-conventions-de-branches-et-de-commits)
6. [Proposer une pull request](#6-proposer-une-pull-request)
7. [Revue de code](#7-revue-de-code)
8. [Pour aller plus loin](#8-pour-aller-plus-loin)

---

## 1. Signaler un bug ou proposer une évolution

**Une faille de sécurité ne se signale jamais dans une issue publique** : suivez
[SECURITY.md](SECURITY.md).

Pour le reste, ouvrez une issue GitHub sur ce dépôt. Cherchez d'abord si elle existe déjà
; si oui, complétez-la plutôt que d'en ouvrir une autre.

Pour un **bug**, indiquez :

- ce que vous avez fait, ce que vous attendiez et ce qui s'est passé ;
- les étapes pour le reproduire ;
- le navigateur, sa version et, si vous l'avez, le commit ou la version d'IPPER ;
- une capture d'écran ou les erreurs de la console du navigateur, sans donnée personnelle.

Pour une **évolution**, décrivez le besoin avant la solution : qui en a besoin, et
pourquoi. Pour un changement important, attendez qu'on en ait discuté dans l'issue avant
d'écrire le code : cela évite une pull request qui ne pourrait pas être acceptée.

Un problème qui vient de l'API (réponse erronée, erreur 500) relève du dépôt
[ipper-back](https://github.com/FNCCR-ACTEE/ipper-back-public/issues).

**Délai de réponse visé** : une première réponse sous 10 jours ouvrés, pour une issue
comme pour une pull request.

## 2. Prérequis

| Outil  | Version                                 | Usage                                 |
| ------ | --------------------------------------- | ------------------------------------- |
| Node   | celle de [`.nvmrc`](.nvmrc) (`nvm use`) | Développement et tests du front       |
| npm    | fourni avec Node                        | Dépendances                           |
| Git    | 2.40+                                   |                                       |
| Docker | 24+, avec Docker Compose 2.20+          | Uniquement pour lancer l'API en local |

Toutes les dépendances npm viennent du registre public : `npm ci` suffit, sans jeton ni
`.npmrc` particulier.

## 3. Lancer le front en local

```bash
git clone https://github.com/FNCCR-ACTEE/ipper-front-public.git ipper-front
cd ipper-front
nvm use
npm ci
```

Le front a besoin d'une API. `npm start` relaie `/api` vers l'environnement de
développement hébergé d'IPPER, qui demande un compte ProConnect rattaché à un organisme
public : sans ce compte, lancez l'API en local comme ci-dessous.

### API locale, sans secret

L'API tourne dans Docker à partir du dépôt ipper-back, cloné **à côté** de ce dépôt. Le
`.env` se construit à partir de `.env.example` seul ; les identifiants ProConnect peuvent
être factices, puisque la connexion passe par un jeton généré localement.

```bash
# Dans le dossier parent d'ipper-front
git clone https://github.com/FNCCR-ACTEE/ipper-back-public.git ipper-back
cd ipper-back

# .env depuis .env.example, sans secrets chiffrés, ProConnect factice
scripts/setup-env.sh --no-sops --non-interactive \
  --set CLIENT_ID=local --set CLIENT_SECRET=local

# API, base PostGIS avec un jeu de données d'exemple, utilisateurs de test
make up-build
make setup-db
```

L'API répond alors sur http://localhost:8000 (documentation sur `/api/docs`). Le
[README d'ipper-back](https://github.com/FNCCR-ACTEE/ipper-back-public#readme) détaille
les commandes `make`.

Lancez ensuite le front contre cette API :

```bash
cd ../ipper-front
npm run start:local     # http://localhost:4200, /api relayé vers localhost:8000
```

### Se connecter

Sans ProConnect ni envoi de courriel, on se connecte avec un jeton généré pour
l'utilisateur de test. Depuis `ipper-back` :

```bash
docker compose exec -T -e ENVIRONMENT=e2e backend \
  uv run python -m app.cli.generate_token --email e2e-user@fnccr.asso.fr \
  | (cd ../ipper-front && node e2e/scripts/generate-auth-tokens.js)
```

La commande écrit `e2e/localStorage.config.json` (ignoré par git). Ouvrez
http://localhost:4200, puis, dans la console du navigateur, recopiez chaque clé de ce
fichier dans le `localStorage` et rechargez la page :

```js
const config = /* collez ici le contenu de e2e/localStorage.config.json */;
Object.entries(config).forEach(([key, value]) => localStorage.setItem(key, value));
location.reload();
```

Le jeton vaut 24 heures ; relancez la commande pour en obtenir un nouveau. Le même fichier
sert aux tests E2E (voir le [README](README.md#tests-e2e-avec-playwright)).

### Commandes utiles

| Commande              | Rôle                                                        |
| --------------------- | ----------------------------------------------------------- |
| `npm run start:local` | Serveur de développement contre l'API locale                |
| `npm test`            | Tests unitaires Vitest, en mode watch                       |
| `npm run ci:test`     | Tests unitaires en une passe, avec couverture (comme la CI) |
| `npm run ci:lint`     | ESLint, comme la CI                                         |
| `npm run format`      | Corrige le lint et formate avec Prettier                    |
| `npm run build`       | Build de production                                         |
| `npm run e2e`         | Tests E2E Playwright (front et API locaux démarrés)         |

## 4. Workflow git

Le dépôt suit un git flow simplifié :

| Branche   | Rôle                                                        |
| --------- | ----------------------------------------------------------- |
| `main`    | Code en production                                          |
| `develop` | Intégration : **toutes les pull requests visent `develop`** |

Contributeur externe, travaillez depuis un fork :

```bash
# Une fois : votre fork en origin, le dépôt officiel en upstream
git remote add upstream https://github.com/FNCCR-ACTEE/ipper-front-public.git

# Pour chaque contribution : partir d'un develop à jour
git fetch upstream
git switch -c fix-site-table-sort upstream/develop

# ... coder, tester, commiter ...

# Avant d'ouvrir la PR : se remettre à jour, puis pousser
git fetch upstream
git rebase upstream/develop
git push -u origin fix-site-table-sort
```

Les corrections urgentes de production (`hotfix/…`, depuis `main`) sont faites par
l'équipe.

## 5. Conventions de branches et de commits

### Branches

Une branche porte un nom court, en anglais et en kebab-case, de 40 caractères au plus. Si
elle traite une issue GitHub, commencez par son numéro :

```
1234-fix-site-table-sort
add-pdl-export-button
```

### Commits

Les messages suivent
[Conventional Commits](https://www.conventionalcommits.org/fr/v1.0.0/) :

```
<type>(<scope>): <description>
```

- **types** : `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`,
  `chore`, `revert` ;
- **scope** : la partie de l'application concernée (`sites`, `pdl`, `auth`, `admin`,
  `deps`…) ;
- **description** : à l'impératif, sans point final, en-tête de 72 caractères au plus.

```
fix(sites): keep the sort order after a page change
feat(pdl): add an export button to the PDL table
```

La pull request est fusionnée en un seul commit (_squash_) : c'est surtout son titre qui
doit respecter ce format (voir ci-dessous).

Le hook git `pre-commit`, installé par `npm ci`, corrige le lint (`ng lint --fix`) puis
formate les fichiers indexés avec Prettier.

## 6. Proposer une pull request

### Avant de l'ouvrir

- [ ] la branche part de `develop` à jour ;
- [ ] `npm run ci:lint` et `npm run ci:test` passent ;
- [ ] le code neuf a ses tests unitaires (voir [TESTING.md](TESTING.md)) ;
- [ ] le code suit [styleguide.md](styleguide.md) et [architecture.md](architecture.md) ;
- [ ] aucun secret, jeton, `console.log` de débogage ni donnée personnelle.

### Titre

Même format que les commits, éventuellement précédé du numéro de l'issue :

```
#1234 fix(sites): keep the sort order after a page change
```

### Description

Une PR se relit plus vite quand elle dit :

- **pourquoi** : le problème résolu, et le lien vers l'issue (`Closes #1234`) ;
- **quoi** : les changements, en quelques lignes ;
- **comment tester** : les étapes pour vérifier le comportement, avec une capture d'écran
  pour un changement visible ;
- **ce qui n'est pas fait** ou reste à vérifier.

Une PR = un sujet. Mieux vaut deux petites PR qu'une grosse. Ouvrez-la en _draft_ pour
partager un travail en cours.

### Intégration continue

Chaque PR lance le lint, les tests unitaires et les tests E2E touchés par le changement.
Certains contrôles demandent des accès réservés à l'équipe (images Docker privées,
environnement de recette) : ils ne tournent pas sur une PR venant d'un fork, et l'équipe
les lance avant la fusion.

## 7. Revue de code

- Un membre de l'équipe relit chaque PR. Il distingue ce qui est **bloquant** de ce qui
  est une **suggestion** ou une **question**.
- Répondez à chaque commentaire, par une correction ou une explication.
- La PR est fusionnée dans `develop` par l'équipe, en _squash_, une fois approuvée, la CI
  au vert et les conversations résolues.
- Une PR sans nouvelle de son auteur pendant un mois peut être fermée ; elle peut être
  rouverte à tout moment.

## 8. Pour aller plus loin

| Document                                 | Contenu                                                             |
| ---------------------------------------- | ------------------------------------------------------------------- |
| [README.md](README.md)                   | Présentation, tests E2E, feature flags, pipeline                    |
| [architecture.md](architecture.md)       | Architecture domain / feature / pages et ses règles                 |
| [styleguide.md](styleguide.md)           | Standards TypeScript et Angular du projet                           |
| [TESTING.md](TESTING.md)                 | Écrire les tests unitaires                                          |
| [SECURITY.md](SECURITY.md)               | Signaler une faille                                                 |
| [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md) | Code de conduite                                                    |
| [LICENSE](LICENSE)                       | Licence du code ; toute contribution est publiée sous cette licence |
