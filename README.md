# Site de cours

Site web statique de révision qui organise des cours rédigés en Markdown
(informatique, mathématiques, mécanique, physique) par matière, chapitre et tags.

En ligne : **[timmyweatherhead.github.io/site-cours](https://timmyweatherhead.github.io/site-cours/)**,
avec les cours d'un dépôt séparé, `Cours`.

## Ce que fait le site

- **Trouver un cours** : par matière, par classe, par parcours ou avec la recherche.
- **Lire à son niveau** : le texte s'adapte à la classe choisie, et chaque cours indique
  ceux à lire avant.
- **S'entraîner** : séances d'exercices tirés des cours, test « Ai-je les bases ? » avant
  un cours, rappels pour les exercices à revoir.
- **Reprendre** : favoris et progression, gardés dans le navigateur, sans compte.
- **Essayer le code** : les exemples Python s'exécutent dans la page.
- **Suivre un projet industriel** : les étapes, les documents et les intervenants, reliés
  aux cours.
- **Lire partout** : téléphone d'abord, thèmes sombre et clair, taille du texte réglable,
  appli installable, lecture hors ligne et annonce des nouveautés.

L'impression, la lecture à voix haute et la page « Métiers » existent, mais elles sont
désactivées dans [config/site.json](config/site.json). Les réglages sont décrits dans
[config/README.md](config/README.md).

## Stack

Vue 3, TypeScript strict, Vite, Vue Router, Vitest, ESLint et Oxlint, Prettier.
CSS pur et le minimum de dépendances tierces.

## Démarrage

Prérequis : Node.js (`^22.18` ou `>=24.12`), Git, et un dossier
`Cours` à côté de celui-ci : le site y lit les cours. Leur dépôt n'est pas forcément
public ; GitHub le lit avec la clé `COURSES_READ_TOKEN`, décrite dans
[config/README.md](config/README.md).

```powershell
npm install
npm run dev
```

## Commandes

| Commande            | Rôle                                                                  |
| ------------------- | --------------------------------------------------------------------- |
| `npm run dev`       | Serveur de développement                                              |
| `npm run check`     | Réglages, lint, formatage, types et tests                             |
| `npm test`          | Tests une seule fois                                                  |
| `npm run test:unit` | Tests en mode « watch »                                               |
| `npm run lint`      | Lint avec corrections automatiques                                    |
| `npm run format`    | Formatage avec Prettier                                               |
| `npm run build`     | Vérification des types et build de production                         |
| `npm run screens`   | Contrôle de l'affichage sur 8 tailles d'écran, sur un site déjà lancé |

## Architecture

Le code de `src/` est découpé par sujet (`catalog`, `reading`, `exercises`, `favorites`,
`projectMap`…), et chaque sujet en couches `domain`, `application`, `infrastructure` et `ui`,
selon ses besoins. Le dossier `app/` assemble les pages.
Les dépendances vont vers l'intérieur (`ui → application → domain`). ESLint le vérifie pour
`catalog` et `exercises`, qui ne peuvent pas non plus importer l'un de l'autre.
Le vocabulaire est décrit dans [docs/glossary.md](docs/glossary.md).

## Contribuer

- Les messages de commit suivent les [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat(catalog): add course search`).
- `npm install` active les hooks Git du dossier `.githooks` : `npm run check` s'exécute
  avant chaque commit.
- La CI (GitHub Actions) refait ces contrôles et vérifie l'affichage de toutes les pages.
  Le site n'est publié que si tout est vert.
- Les tests sont décrits dans [TESTS.md](TESTS.md).

## Licence

- Code source : [MIT](LICENSE)
- Contenu des cours (dépôt séparé) : [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.fr)
