# Réglages globaux du site

Ce dossier regroupe tous les réglages que l'admin, **Marklhor** (compte GitHub `TimmyWeatherhead`), peut changer sans toucher au code. Il est réservé à l'admin :

- `.github/CODEOWNERS` le donne à `@TimmyWeatherhead` ;
- la CI (`tools/check-owners.ts`) refuse une demande de fusion qui le modifie si elle ne vient pas de ce compte ;
- la règle de la branche `main` exige une demande de fusion et la revue du propriétaire, et seul l'admin peut passer outre.

**Aucun secret ici.** Les jetons et les clés vont dans les secrets GitHub (Settings → Secrets and variables → Actions), et un workflow les lit par `${{ secrets.NOM }}`. `npm run check:config` (avant chaque commit et en CI) refuse tout ce qui ressemble à un secret, dans ce dossier et dans tout le dépôt.

`COURSES_READ_TOKEN` est la clé qui lit le dépôt des cours quand il est privé : un jeton GitHub à grain fin, limité à ce dépôt, avec le seul droit « Contents : Read-only ». Elle est à enregistrer deux fois, dans les secrets « Actions » (publication) et « Dependabot » (mises à jour mensuelles). Quand elle expire, la publication échoue et le site en ligne reste tel quel.

| Fichier                | Ce qu'il règle                                                                                                                                                                                                                               |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `site.json`            | maintenance, impression, lecture à voix haute, page « Métiers » (oui/non), vitesses de lecture par classe, identité (nom du site dans l'en-tête, nom « Réalisé par », compte et dépôts GitHub, contact), « Nouveautés » de l'appli installée |
| `decor.json`           | décor des marges sur grand écran (engrenages de Fibonacci, course, largeur minimale)                                                                                                                                                         |
| `voices.json`          | voix de la lecture à voix haute (licences vérifiées, révision figée)                                                                                                                                                                         |
| `reading-aloud.json`   | mots dits à la place des formules, tableaux, dessins, unités, symboles et code ; parties jamais lues ; pauses de la voix ; suivi de la lecture par la page                                                                                   |
| `python-sandbox.json`  | modules interdits au Python des cours dans le navigateur (js, pyodide, micropip, sys…)                                                                                                                                                       |
| `protection.json`      | nombre de mots qu'une copie du texte garde avant la source du cours (24) ; robots d'IA refusés dans robots.txt (`npm run robots`)                                                                                                            |
| `secret-patterns.json` | règles du contrôle des secrets                                                                                                                                                                                                               |

Chaque fichier a sa vérification (`src/config/application/configFolder.ts`) : un réglage inconnu, d'un mauvais type ou hors bornes bloque la publication, et le site en ligne reste tel quel. Un nouveau fichier sans vérification est refusé.

Pour changer un réglage : modifier le fichier sur une branche, ouvrir une demande de fusion, attendre la CI verte, fusionner. Le site est republié tout seul.
