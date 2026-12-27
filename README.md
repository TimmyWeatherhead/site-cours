# Site de cours

Site web statique de révision qui organise des cours rédigés en Markdown
(informatique, mathématiques, mécanique, physique) par matière, chapitre et tags.

En ligne : **[timmyweatherhead.github.io/site-cours](https://timmyweatherhead.github.io/site-cours/)**,
avec les cours du dépôt [Cours](https://github.com/TimmyWeatherhead/Cours).

> Projet en construction : itération 0 (fondations).

## Fonctionnalités prévues

- Navigation matière / chapitre / cours, recherche par mots-clés et par tags
- Lecture mobile first, thème sombre, accessibilité
- Étude : favoris, annotations, surlignage, progression stockée localement
- Exercices, quiz et flashcards avec niveaux de difficulté
- Export PDF des cours et des exercices

## Stack

Vue 3, TypeScript strict, Vite, Vue Router, Vitest, ESLint et Oxlint, Prettier.
CSS pur et le minimum de dépendances tierces.

## Démarrage

Prérequis : Node.js (`^22.18` ou `>=24.12`) et Git.

```powershell
npm install
npm run dev
```

## Commandes

| Commande            | Rôle                                                |
| ------------------- | --------------------------------------------------- |
| `npm run dev`       | Serveur de développement                            |
| `npm run check`     | Lint, formatage, types et tests (identique à la CI) |
| `npm test`          | Tests une seule fois                                |
| `npm run test:unit` | Tests en mode « watch »                             |
| `npm run lint`      | Lint avec corrections automatiques                  |
| `npm run format`    | Formatage avec Prettier                             |
| `npm run build`     | Vérification des types et build de production       |

## Architecture

Le code de `src/` est découpé en contextes métier (`catalog`, `study`, `exercises`),
chacun avec les couches `domain`, `application`, `infrastructure` et `ui`.
Les dépendances vont vers l'intérieur (`ui → application → domain`), et un contexte
n'importe jamais depuis un autre : ESLint le vérifie automatiquement.
Le vocabulaire est décrit dans [docs/glossary.md](docs/glossary.md).

## Contribuer

- Les messages de commit suivent les [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat(catalog): add course search`).
- `npm install` active les hooks Git du dossier `.githooks` : `npm run check` s'exécute
  avant chaque commit.
- La CI (GitHub Actions) refait les mêmes contrôles à chaque push.

## Licence

- Code source : [MIT](LICENSE)
- Contenu des cours (dépôt séparé) : [CC BY-NC-ND 4.0](https://creativecommons.org/licenses/by-nc-nd/4.0/deed.fr)
