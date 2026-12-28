# Inventaire des tests

Ce fichier liste tous les tests automatiques du projet, ce que chacun vérifie, et ce qu'il simule (les « mocks »). Il se trouve dans `tests/README.md` du dépôt Cours et dans `TESTS.md` du dépôt site-cours. Il est écrit à la main en tête de section et généré pour les listes de tests ; on le régénère quand on ajoute des tests.

**En tout : 1908 tests**, tous verts le 2026-12-13. Règle du projet : toute nouvelle règle de rédaction arrive avec son contrôle dans `check_format.py` et son test. Chaque test Python porte une phrase en français (sa docstring) : c'est elle qui est reprise ici.

| Dépôt      | Suite                                                                                                                                   | Tests                                                                                                                                                                                                                                        | Lancer                                                                                         | En CI                                                                                                                                                       |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Cours      | vérificateur de mise en forme `tests/test_check_format.py`                                                                              | 272                                                                                                                                                                                                                                          | `python3 -m unittest discover -s tests -v`                                                     | `check-format.yml`, à chaque PR et push sur main                                                                                                            |
| Cours      | outils du humaniseur `tests/test_humanizer.py`                                                                                          | 22                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml`                                                                                                                                          |
| Cours      | outils de l'agent texte français `tests/test_french_text.py`                                                                            | 32                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml`                                                                                                                                          |
| Cours      | lecture des dessins par l'agent schémas `tests/test_figure_reading.py`                                                                  | 17                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml`                                                                                                                                          |
| Cours      | planche de lecture de l'agent schémas `tools/check_figures.py`                                                                          | tous les dessins d'un cours                                                                                                                                                                                                                  | `python3 tools/check_figures.py <cours.md> --sheet planche.html`                               | non (outil de l'agent, rendu par un navigateur)                                                                                                             |
| Cours      | vérificateur de Python `tests/test_check_python.py`                                                                                     | 32                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml` (chaque bloc ```python run exécuté, isolé, deux fois, après refus des détours : `__subclasses__`, `__globals__`, getattr à nom calculé…) |
| Cours      | garde des consignes cachées dans un cours déposé `tests/test_prompt_guard.py`                                                           | 10                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml` ; la garde elle-même tourne dans `agents-new-course.yml` avant Claude                                                                    |
| Cours      | vérificateur de liens `tests/test_check_links.py`                                                                                       | 17                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml`                                                                                                                                          |
| Cours      | agents dans Claude Code et GitHub `tests/test_agent_definitions.py`, `tests/test_agent_pipeline.py`, `tests/test_agents_maintenance.py` | 61                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml` (et `agents-new-course.yml`, `check-sources.yml`)                                                                                        |
| Cours      | messages des commits `tests/test_check_commits.py`                                                                                      | 8                                                                                                                                                                                                                                            | même commande                                                                                  | `check-format.yml` (les commits de chaque PR : en-tête conventionnel, Marklhor seul auteur)                                                                 |
| Cours      | qualité des sources (officielle, sinon universitaire) `tests/test_source_quality.py`                                                    | 11                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml`                                                                                                                                          |
| Cours      | agent des sources officielles `tests/test_official_sources.py`                                                                          | 24                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml`                                                                                                                                          |
| Cours      | filières des cours `tests/test_tracks.py`                                                                                               | 16                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml`                                                                                                                                          |
| Cours      | texte adapté au niveau de lecture `tests/test_level_text.py`                                                                            | 16                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml`                                                                                                                                          |
| Cours      | bibliothèque des prompts `tests/test_prompt_library.py`                                                                                 | 17                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml` (chaque prompt du dépôt listé dans `prompts.md`)                                                                                         |
| Cours      | ordre et structure d'un cours `tests/test_course_structure.py`                                                                          | 14                                                                                                                                                                                                                                           | même commande                                                                                  | `check-format.yml` (`course_structure_guide.py` : document de structure à jour)                                                                             |
| Cours      | relevé des sources officielles `tools/check_sources.py`                                                                                 | tous les textes du registre                                                                                                                                                                                                                  | `python3 tools/check_sources.py .`                                                             | `check-sources.yml`, le lundi (ticket « Sources officielles à revérifier »)                                                                                 |
| Cours      | liens externes `tools/check_links.py`                                                                                                   | tous les liens web                                                                                                                                                                                                                           | `python3 tools/check_links.py .` (`--repair` le lundi)                                         | `check-links.yml`, à chaque PR (rapport) et le lundi (archive + ticket)                                                                                     |
| Cours      | vérification des cours `tools/check_format.py`                                                                                          | tous les cours et leurs dessins (règles dans `tools/format-rules.json`)                                                                                                                                                                      | `python3 tools/check_format.py .`                                                              | `check-format.yml`                                                                                                                                          |
| site-cours | tests unitaires et de composants (Vitest)                                                                                               | 1325 dans 195 fichiers                                                                                                                                                                                                                       | `npm test`                                                                                     | `ci.yml`, à chaque PR et avant chaque publication                                                                                                           |
| site-cours | construction stricte du contenu                                                                                                         | tous les cours                                                                                                                                                                                                                               | `node tools/build-content.ts ../Cours /tmp/out --strict --check-diagrams`                      | `deploy.yml`                                                                                                                                                |
| site-cours | affichage sur chaque écran `tools/check-screens.ts`                                                                                     | toutes les pages, aux 8 tailles de `tools/screens.json` (320 à 2560 px), au chargement, après rechargement et en changeant la taille de la fenêtre sans recharger : en-tête, menu et contenu bien placés, rien ne dépasse le bord de l'écran | `npm run screens -- http://localhost:4173/` (après `npm run build-only` et `npx vite preview`) | `ci.yml`, à chaque PR et avant chaque publication                                                                                                           |
| site-cours | douceur des changements de page `tools/check-fades.ts`                                                                                  | 3 changements filmés dans les 2 thèmes : ni éclair, ni page remplacée d'un coup                                                                                                                                                              | `npm run fades -- http://localhost:4173/` (après `npm run build-only` et `npx vite preview`)   | `ci.yml`, à chaque PR et avant chaque publication                                                                                                           |
| site-cours | réglages et secrets `tools/check-config.ts`                                                                                             | chaque fichier de `config/` validé, aucun jeton ni clé dans le dépôt                                                                                                                                                                         | `npm run check:config`                                                                         | `ci.yml` et le crochet de commit (dans `npm run check`)                                                                                                     |
| site-cours | fichiers réservés à l'admin `tools/check-owners.ts`                                                                                     | une PR qui touche `config/` ou `.github/` vient du propriétaire (CODEOWNERS lu sur la branche de base)                                                                                                                                       | `node tools/check-owners.ts origin/main <compte>`                                              | `ci.yml`, à chaque PR                                                                                                                                       |
| site-cours | types et style du code                                                                                                                  | tout le code, `src/` et `tools/`                                                                                                                                                                                                             | `npm run check` (lint, format, types, tests)                                                   | `ci.yml`, et le crochet de commit                                                                                                                           |
| site-cours | voix libres `tools/voices.ts`                                                                                                           | licences relues, empreintes MD5, genre mesuré de chaque voix                                                                                                                                                                                 | `npm run voices -- check`, `fetch voix-local`, `pitch voix-local --survey`                     | `ci.yml` (job voices) à chaque PR ; `deploy.yml` (check + fetch)                                                                                            |
| site-cours | messages des commits                                                                                                                    | chaque commit                                                                                                                                                                                                                                | crochet `commit-msg` et `node tools/check-commits.mjs origin/main`                             | `ci.yml`, à chaque PR                                                                                                                                       |

## Mots utilisés

- **Test unitaire** : appelle une fonction avec des données écrites dans le test et compare le résultat attendu. Aucune simulation n'est nécessaire.
- **Test de composant** : monte une page ou un composant Vue dans **jsdom**, un faux navigateur en mémoire, puis clique, tape et lit le texte affiché comme le ferait un visiteur.
- **Mock (simulation)** : un faux objet qui remplace une partie lente, imprévisible ou absente pendant le test. Ceux du projet :
  - **faux dépôt** : un dossier temporaire où le test écrit quelques cours, puis qu'il efface à la fin ;
  - **catalogue fabriqué** : un petit catalogue de 2 ou 3 cours écrit dans le test, à la place du vrai catalog.json ;
  - **faux `fetch`** : renvoie des réponses HTTP choisies par le test, sans réseau ;
  - **faux `matchMedia`** : fait croire au composant que l'écran est un smartphone ou un ordinateur, ou que le visiteur a demandé moins d'animation ;
  - **horloge simulée** (`vi.useFakeTimers`) : avance le temps d'un coup, pour tester une animation de 144 s en quelques millisecondes ;
  - **espion** (`vi.spyOn`) : observe ou force une valeur du navigateur, par exemple la hauteur de l'en-tête que jsdom ne calcule pas ;
  - **fonction factice** (`vi.fn()`) : remplace une fonction et retient comment elle a été appelée ;
  - **routeur en mémoire** : les adresses du site sans barre d'adresse réelle.

# 1. Dépôt Cours : le vérificateur de mise en forme

`tools/check_format.py` relit chaque fichier `.md` et chaque dessin `.svg` et vérifie toutes les règles de rédaction demandées pour les cours. Une **erreur** fait échouer la CI ; un **avertissement** est seulement signalé.

**Comment marchent ses tests.** Chaque test crée un **faux dépôt** dans un dossier temporaire avec :

- `MODEL_CHAPTER` : un cours de maths complet (Intégrales, F211) qui respecte toutes les règles ;
- `MODEL_SVG` : un dessin conforme (fond blanc, titre, texte ≥ 12 px, couleurs de la palette) ;
- `IT_COURSE` : un cours d'informatique simple ;
- les 6 images du cours modèle.

Puis le test **abîme un seul point** du modèle (enlève une section, met une fraction au milieu d'une phrase, écrit un texte en 11 px…) et vérifie que le vérificateur signale **exactement ce code**, et rien d'autre. Le premier test vérifie que le modèle intact ne déclenche rien : c'est ce qui garantit que chaque test ne mesure qu'une seule règle.

### Le chapitre modèle passe sans rien signaler ; code de sortie (2)

| Test                                 | Code vérifié |
| ------------------------------------ | ------------ |
| Le chapitre modèle ne déclenche rien | —            |
| Code de sortie                       | —            |

### Règles communes à tous les cours (dont les liens entre cours) (16)

| Test                                                                                                           | Code vérifié        |
| -------------------------------------------------------------------------------------------------------------- | ------------------- |
| Champ obligatoire absent                                                                                       | `en-tete-champ`     |
| En tête absent                                                                                                 | `en-tete-absent`    |
| Niveau dans le titre                                                                                           | `titre-niveau`      |
| Titre repete en tête du texte                                                                                  | `titre-repete`      |
| Saut de niveau de titre                                                                                        | `titre-saut`        |
| Pourcent dans text                                                                                             | `katex-pourcent`    |
| Pourcent échappé permis                                                                                        | —                   |
| Bloc KaTeX non fermé                                                                                           | `katex-bloc-ouvert` |
| Commande LaTeX précédée de deux barres obliques inverses (\\boldsymbol) : le site affiche « boldsymboltext… ». | `katex-commande`    |
| Commande LaTeX à accolade écrite sans barre oblique inverse (boldsymbol{…}) refusée.                           | `katex-commande`    |
| Saut de ligne KaTeX suivi d'une commande (\\ \text, \\\text) permis.                                           | —                   |
| Image sans texte alternatif                                                                                    | `image-alt`         |
| Lien vers un cours introuvable                                                                                 | `lien-cours`        |
| Lien avec ancre vers un cours present                                                                          | —                   |
| Lien externe non verifie ici                                                                                   | —                   |
| Case de schéma cliquable vers un cours introuvable                                                             | `mermaid-lien`      |
| Lien de schéma posé sur une case qui n'existe pas                                                              | `mermaid-lien`      |
| Case de schéma cliquable vers un cours present                                                                 | —                   |
| Un bloc de code n'est pas lu comme du texte                                                                    | —                   |

### Détail des calculs (« :::: calcul ») (8)

| Test                                                                                     | Code vérifié |
| ---------------------------------------------------------------------------------------- | ------------ |
| Bloc « :::: calcul » bien formé : une puce par étape, niveaux 1 à 4, résultat en dernier | —            |
| Bloc « :::: calcul » jamais refermé par « :::: »                                         | `calcul`     |
| Ligne d'un calcul qui n'est pas une étape « - [niveau] … »                               | `calcul`     |
| Niveau de détail hors de la liste (1 à 4)                                                | `calcul`     |
| La dernière étape d'un calcul n'est pas le résultat (niveau 1)                           | `calcul`     |
| Calcul sans aucune étape au niveau « Toutes les étapes »                                 | `calcul`     |
| Étape sans texte ni formule                                                              | `calcul`     |
| Un calcul dans une démonstration ne referme pas la démonstration                         | —            |

### En-tête des cours de maths (8)

| Test                                        | Code vérifié         |
| ------------------------------------------- | -------------------- |
| Classe absente en première étiquette        | `maths-classe`       |
| Niveau incohérent avec la classe            | `maths-niveau`       |
| Plage de niveaux qui commence au bon niveau | —                    |
| Fiche du titre absente des étiquettes       | `maths-fiche`        |
| KaTeX dans le résumé                        | `maths-entete-katex` |
| Ligne fil rouge absente                     | `maths-fil-rouge`    |
| Ligne fil rouge sans vient de               | `maths-fil-rouge`    |
| Premier maillon point de départ             | —                    |

### Les 9 sections des cours de maths (13)

| Test                                                    | Code vérifié           |
| ------------------------------------------------------- | ---------------------- |
| Section manquante                                       | `maths-sections`       |
| Sections dans le désordre                               | `maths-sections`       |
| Une seule sous partie dans représentation               | `maths-representation` |
| Pas de mermaid dans représentation                      | `maths-representation` |
| Deux à retenir                                          | `maths-a-retenir`      |
| Citation non prévue                                     | `maths-citation`       |
| Formules sans ce que cela représente                    | `maths-formules`       |
| Formules sans dessin                                    | `maths-formules`       |
| Formules sans tableau des symboles est un avertissement | `maths-symboles`       |
| Lien fil rouge sans schéma                              | `maths-lien-fil`       |
| Exemple sans étapes                                     | `maths-exemple`        |
| Exemple sans sur le graphe                              | `maths-exemple`        |
| Deux pièges seulement                                   | `maths-pieges`         |

### Les trois exercices et l'exercice pivot (10)

| Test                                                 | Code vérifié         |
| ---------------------------------------------------- | -------------------- |
| Phrase d'introduction absente                        | `maths-exercices`    |
| Titre d'exercice mal formé                           | `maths-exercices`    |
| Exercices mal numérotés                              | `maths-exercices`    |
| Dernier exercice pas pivot                           | `maths-pivot`        |
| Pivot sans dessin avant la solution                  | `maths-pivot`        |
| Correction sans graphe                               | `maths-graphe-exact` |
| Graphe dans le dessin de l'énoncé                    | —                    |
| Correction sans sur le graphe                        | `maths-graphe-exact` |
| Texte alternatif avec crochets et graphes au pluriel | —                    |
| Exercice sans solution                               | `maths-solution`     |

### « Ce qu'il faut retenir », antisèche, ressources (11)

| Test                                                                              | Code vérifié          |
| --------------------------------------------------------------------------------- | --------------------- |
| Formule pas en gras                                                               | `maths-retenir-gras`  |
| Formule dans la phrase d'une puce                                                 | `maths-retenir-ligne` |
| Texte à côté de la formule en gras est un avertissement                           | `maths-retenir-ligne` |
| Antisèche sans son tableau                                                        | `maths-antiseche`     |
| Annuaire pas en dernière ligne                                                    | `maths-ressources`    |
| Vidéo dans le corps du cours                                                      | `maths-video`         |
| Vidéo intégrée                                                                    | `maths-video`         |
| Ressources sans vidéo choisie (seulement des recherches YouTube) : avertissement. | `maths-video-choisie` |
| Vidéo choisie sans « Vidéo — Auteur » : non reconnue.                             | `maths-video-choisie` |
| Vidéo choisie hébergée par l'Université de Lille (Exo7, Lille.Pod) : reconnue.    | —                     |
| Vidéo choisie hébergée ailleurs que sur YouTube ou Lille.Pod : non reconnue.      | `maths-video-choisie` |

### Mise en forme des formules (7)

| Test                                    | Code vérifié     |
| --------------------------------------- | ---------------- |
| Calcul à fraction dans la phrase        | `maths-fraction` |
| Fraction qui nomme une fonction permise | —                |
| Est calcul à fraction                   | —                |
| Question d'énoncé permise               | —                |
| Bloc collé au texte                     | `maths-espace`   |
| Bloc suivi sans ligne vide              | `maths-espace`   |
| Point décimal                           | `maths-virgule`  |

### Schémas Mermaid (4)

| Test                                               | Code vérifié           |
| -------------------------------------------------- | ---------------------- |
| Schéma de gauche à droite                          | `mermaid-sens`         |
| KaTeX dans une étiquette                           | `mermaid-katex`        |
| Ligne d'étiquette trop longue est un avertissement | `mermaid-ligne-longue` |
| Parcours aussi de haut en bas                      | `mermaid-sens`         |

### Dessins SVG (10)

| Test                                 | Code vérifié      |
| ------------------------------------ | ----------------- |
| Dessin introuvable                   | `svg-absent`      |
| SVG mal formé                        | `svg-invalide`    |
| SVG sans titre                       | `svg-titre`       |
| SVG sans fond blanc                  | `svg-fond`        |
| SVG avec lien externe                | `svg-externe`     |
| Texte trop petit                     | `svg-texte-petit` |
| Indice plus petit permis             | —                 |
| Texte trop clair                     | `svg-texte-clair` |
| Couleur héritée d'un groupe          | `svg-texte-clair` |
| Texte blanc sur forme colorée permis | —                 |

#### `src/app/courses/__tests__/CoursesPage.spec.ts` (12)

**Vérifie** : La page « Cours » (plan, classes, reprise, autres entrées) et la page « Parcours ».

**Simule** : le catalogue et la progression, écrits dans `courseSite.ts`.

<details><summary>Les tests</summary>

- shows every subject as a coloured cell with its number of courses
- leads to the other ways in under the plan, the tip sheets folded
- shows the tip sheets unfolded from the « Tips » link of the footer
- counts only the courses of the year chosen, and keeps it for the next visit
- opens with the plan in place: the cells glide only when another year is chosen
- shows the year of a shared link without replacing the usual one, on the way to a subject too
- shows every course for an unknown year in the address
- offers to take a started course up again, nothing at the first visit
- says when no course is published yet
- asks to reload when the content has a newer format
- says when the courses could not be loaded, and tries again on demand
- lists the path pages of each subject, then its courses in order

</details>

### `src/app/subject/__tests__/SubjectPage.spec.ts` (9)

**Vérifie** : La page d'une matière : ses chapitres, le chapitre ouvert, l'état de chaque cours.

**Simule** : le catalogue, la progression et la largeur de l'écran.

<details><summary>Les tests</summary>

- lists the chapters with their number of courses, all closed on a phone
- opens one chapter at a time, and closes it with a second press
- shows the courses of the first chapter beside the list on a computer
- opens the chapter named by the address, as the path of a course and old links do
- finds the same chapter open when coming back from a course
- writes the state of each course, and where to take the last one up again
- keeps the year chosen, and lets choose another
- says when the subject has no course of the year
- shows the golden rosette when the subject does not exist

</details>

### `src/app/subject/__tests__/openChapter.spec.ts` (5)

**Vérifie** : Quel chapitre est ouvert, et comment on le retrouve au retour d'un cours.

**Simule** : l'historique du navigateur.

<details><summary>Les tests</summary>

- is none on a phone at first, the first one with courses on a computer
- is the one of the course to take up again, then of the address, then the one chosen
- stays closed once closed on a phone
- passes over a chapter that is not shown
- is kept in the history entry of the page, beside what the router keeps there

</details>

### `src/catalog/ui/__tests__/CourseToc.spec.ts` (2)

**Vérifie** : Le sommaire d'un cours, replié dans le texte ou déroulé à côté.

**Simule** : la taille des éléments affichés.

<details><summary>Les tests</summary>

- is folded inside the text, unfolded beside it
- marks the section being read, and slides to it when it is out of sight

</details>

## Niveaux de lecture : classe des cours, glossaire, approfondissements (14)

| Test                                                                        | Code vérifié              |
| --------------------------------------------------------------------------- | ------------------------- |
| Classe d'un cours absente de la liste « classes » de index.md               | `classe-inconnue`         |
| Classe d'un cours prise dans la liste : rien à signaler                     | —                         |
| Cours de maths sans champ « classe »                                        | `maths-classe-lecture`    |
| Classe de lecture incohérente avec la classe en étiquette                   | `maths-classe-lecture`    |
| Mot du glossaire sans « apprise en »                                        | `glossaire-apprise`       |
| Définition écrite pour une classe inconnue                                  | `glossaire-classe`        |
| Mot du glossaire sans aucune définition                                     | `glossaire-definition`    |
| Même forme de mot dans deux entrées du glossaire                            | `glossaire-doublon`       |
| Ligne de liste du glossaire sans « clé : valeur »                           | `glossaire-ligne`         |
| Mot du glossaire sans la norme qui le définit (ligne « source »)            | `glossaire-source`        |
| Mot du glossaire sans le lien vers la norme qui le définit (ligne « lien ») | `glossaire-lien`          |
| Lien vers la norme qui n'est pas une adresse https                          | `glossaire-lien`          |
| Section « Approfondissement : titre » acceptée                              | —                         |
| Section d'approfondissement sans « : titre »                                | `approfondissement-titre` |

### TestCareers (12)

| Test                                                                            | Code vérifié |
| ------------------------------------------------------------------------------- | ------------ |
| Titre d'entrée qui n'est ni Secteur, ni Fonction, ni Poste                      | —            |
| Lien « cours » qui ne mène à aucun cours                                        | —            |
| Ligne « cours » sans lien Markdown                                              | —            |
| Classe visée absente de la liste « classes » de index.md                        | —            |
| Fonction sans « famille »                                                       | —            |
| Fonction rangée dans un sous-domaine de sa famille (« sous-famille »), acceptée | —            |
| « sous-famille » réservée aux fonctions, refusée sur un secteur                 | —            |
| Clé réservée à un autre genre (classe visée sur un secteur)                     | —            |
| Ligne de liste sans « clé : valeur »                                            | —            |
| Secteur sans aucun cours ni cours à venir                                       | —            |
| Même entrée écrite deux fois                                                    | —            |
| Poste sans cours propre : accepté (il garde ceux de la fonction)                | —            |

### Chapitres de physique, au même modèle que les maths (7)

| Test                                                                | Code vérifié       |
| ------------------------------------------------------------------- | ------------------ |
| Un chapitre de physique au format modèle ne déclenche rien          | —                  |
| Chapitre de physique sans « Pièges classiques »                     | `maths-sections`   |
| « Sur le schéma. » vaut « Sur le graphe. » (schémas de forces)      | —                  |
| Chapitre de physique qui renvoie à l'annuaire de maths              | `maths-ressources` |
| Exercice de physique corrigé sans démonstration pas à pas masquable | `demonstration`    |
| Exercice de physique corrigé sans vérification en Python            | `demonstration`    |
| Bloc « ::: demonstration » jamais refermé par « ::: »               | `demonstration`    |

### Guide de rédaction : programme officiel, vocabulaire, nombres, démonstrations (16)

| Test                                                                                                                              | Code vérifié                                            |
| --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Guide de rédaction : le chapitre modèle réécrit (programme, démonstrations, Python) ne déclenche rien.                            | —                                                       |
| Guide de rédaction : un dossier pas encore réécrit n'est pas soumis aux règles du guide.                                          | —                                                       |
| Guide de rédaction : ligne « Programme officiel » absente.                                                                        | `programme`                                             |
| Guide de rédaction : programme cité qui n'est pas celui de la classe du cours.                                                    | `programme`                                             |
| Guide de rédaction : terme à éviter (« écart-type ») remplacé par le terme officiel.                                              | `vocabulaire`                                           |
| Guide de rédaction : terme à éviter cité entre guillemets (piège) accepté.                                                        | —                                                       |
| Guide de rédaction : notation P(A                                                                                                 | B) acceptée au BUT, refusée au lycée (on écrit P_B(A)). | `vocabulaire` |
| Guide de rédaction : nom d'unité avec une majuscule (« 12 Newtons ») ; le triangle de Pascal et les lois de Newton sont acceptés. | `vocabulaire`                                           |
| Guide de rédaction : nombre décimal écrit avec un point dans le texte.                                                            | `virgule-decimale`                                      |
| Guide de rédaction : nombre décimal écrit avec un point dans une formule d'un cours hors maths (on écrit 2{,}67).                 | `virgule-decimale`                                      |
| Guide de rédaction : un point dans l'adresse d'un lien n'est pas un nombre décimal.                                               | —                                                       |
| Guide de rédaction : unité collée au nombre (« 12kg » au lieu de « 12 kg »).                                                      | `unite-espace`                                          |
| Guide de rédaction : solution d'exercice sans « ::: demonstration ».                                                              | `demonstration`                                         |
| Guide de rédaction : solution d'exercice sans vérification « ```python run ».                                                     | `demonstration`                                         |
| Guide de rédaction : démonstration qui ne finit pas par « **Conclusion.** ».                                                      | `demonstration`                                         |
| Démonstration jamais refermée par « ::: » (règle commune à tous les cours).                                                       | `demonstration`                                         |

### Raisonnement nommé dans chaque démonstration (6)

| Test                                                                                                                                      | Code vérifié   |
| ----------------------------------------------------------------------------------------------------------------------------------------- | -------------- |
| Raisonnement : démonstrations qui nomment leur raisonnement (démonstration directe) : rien à signaler.                                    | —              |
| Raisonnement : les cinq types de la page Acadomia sont acceptés (directe, contraposée, récurrence, absurde, disjonction de cas).          | —              |
| Raisonnement : démonstration sans ligne « **Raisonnement.** ».                                                                            | `raisonnement` |
| Raisonnement : type de raisonnement absent de la page Acadomia (« par intuition »).                                                       | `raisonnement` |
| Raisonnement : la règle ne vaut que pour les dossiers réécrits.                                                                           | —              |
| Raisonnement : la règle ne vaut que pour les dossiers inscrits dans writing.reasoning_folders (fils déjà vérifiés ou réécrits avec elle). | —              |

### Agents IA : registre et passes de l'agent prof et de l'agent vérificateur (30)

| Test                                                                                                                                                                                  | Code vérifié |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Agents IA : ajouter le champ « filiere » (classement) ne change pas l'empreinte d'un cours ; changer la classe la change.                                                             | —            |
| Agents IA : ajouter une vidéo choisie dans « Ressources et liens » (lien externe que les agents ne relisent pas) ne change pas l'empreinte ; changer une recherche YouTube la change. | —            |
| Agents IA : le registre nomme l'agent prof, sa fonction, ses sources et ses 3 passes par cours.                                                                                       | —            |
| Agents IA : le registre donne pour l'agent prof sa distribution (modèle et éditeur), sa pile MCP complète, son origine et sa nationalité.                                             | —            |
| Agents IA : un agent du registre sans distribution (modèle, éditeur) est refusé.                                                                                                      | `agents`     |
| Agents IA : un agent du registre sans pile MCP est refusé.                                                                                                                            | `agents`     |
| Agents IA : un agent du registre sans nationalité ni origine est refusé.                                                                                                              | `agents`     |
| Agents IA : un agent du registre sans sources pour sa fonction est refusé.                                                                                                            | `agents`     |
| Agents IA : les dossiers d'un spécialiste (« subjects ») sont une liste de chemins non vides, sans barre finale.                                                                      | `agents`     |
| Agents IA : un spécialiste de matière rédige ou relit à la demande, il n'a pas de passes obligatoires (« folders_from » vide).                                                        | `agents`     |
| Agents IA : cours réécrit avec ses 3 passes de l'agent prof : rien à signaler.                                                                                                        | —            |
| Agents IA : cours qui n'a eu que 2 passes de l'agent prof sur les 3 du réglage.                                                                                                       | `agents`     |
| Agents IA : le nombre de passes vient du réglage global ; à 4, les cours à 3 passes sont signalés.                                                                                    | `agents`     |
| Agents IA : cours modifié après la dernière passe (empreinte différente) : il faut une nouvelle passe.                                                                                | `agents`     |
| Agents IA : passes mal numérotées (1, 3, 3).                                                                                                                                          | `agents`     |
| Agents IA : passe sans constats (ce que l'agent a relu et corrigé).                                                                                                                   | `agents`     |
| Agents IA : passe d'un agent absent du registre.                                                                                                                                      | `agents`     |
| Agents IA : le journal parle d'un cours qui n'existe plus.                                                                                                                            | `agents`     |
| Agents IA : journal des agents illisible (JSON cassé).                                                                                                                                | `agents`     |
| Agents IA : un dossier pas encore réécrit ne demande aucune passe de l'agent prof.                                                                                                    | —            |
| Agents IA : le registre nomme l'agent vérificateur (calcul littéral), ses 3 passes sur chaque calcul et les sources données par Timmy.                                                | —            |
| Agents IA : l'agent rédacteur a aussi pour sources bibmath.net, demonstrations-mathematiques.com et la page Acadomia.                                                                 | —            |
| Agents IA : cours qui n'a eu que 2 passes de l'agent vérificateur sur les 3 demandées.                                                                                                | `agents`     |
| Agents IA : agent pas encore en service (« active » à false, l'agent vérificateur jusqu'à la fin de la réécriture) : aucune passe demandée.                                           | `agents`     |
| Agents IA : cours corrigé par l'agent vérificateur après les passes du prof, puis repassé par lui : rien à signaler.                                                                  | —            |
| Agents IA : cours changé après le prof par un agent qui n'a pas le droit de corriger ses cours : le prof doit repasser.                                                               | `agents`     |
| Agents IA : une passe qui laisse le texte inchangé (l'agent des sources entre le prof et le humaniseur) ne demande pas au prof de repasser.                                           | —            |
| Agents IA : cours changé par l'agent des sources, qui n'a pas le droit de corriger les cours du prof : le prof doit repasser.                                                         | `agents`     |
| Agents IA : cours modifié après la dernière passe du vérificateur : il faut une nouvelle passe.                                                                                       | `agents`     |
| Agents IA : l'outil agent_pass.py ajoute la passe suivante, avec l'agent, les constats et l'empreinte du cours.                                                                       | —            |

### Agent humaniseur : tics d'IA, phrases longues, passes après le prof, sens intact (11)

| Test                                                                                                                                                                                                           | Code vérifié    |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Humaniseur : le chapitre modèle réécrit, humanisé avec ses 3 passes après celles du prof, ne déclenche rien.                                                                                                   | —               |
| Humaniseur : il corrige le texte après les passes du prof sans que le prof doive repasser ; les vérificateurs corrigent après lui sans qu'il repasse.                                                          | —               |
| Humaniseur : ses passes doivent venir après toutes celles de l'agent prof (ordre du registre, « after »).                                                                                                      | `agents`        |
| Humaniseur : une passe dont l'empreinte des invariants (formules, nombres, code, liens, titres) diffère de la passe précédente est une erreur « sens-modifie ».                                                | `sens-modifie`  |
| Humaniseur : une passe sans empreinte des invariants, ou sans passe précédente qui en ait une, est une erreur « sens-modifie ».                                                                                | `sens-modifie`  |
| Humaniseur : une phrase de plus de 30 mots dans un cours humanisé est une erreur « phrase-longue ».                                                                                                            | `phrase-longue` |
| Humaniseur : un cours de ses dossiers sans ses 3 passes est une erreur « agents ».                                                                                                                             | `agents`        |
| Humaniseur : agent_pass.py enregistre l'empreinte des invariants à chaque passe et la retrouve, pour une passe ancienne, dans la version du cours enregistrée par git.                                         | —               |
| Humaniseur : le registre nomme l'agent, sa fonction, ses sources (believemy, justdone…), ses 3 passes, sa langue, et le place après les agents prof et sources ; les vérificateurs peuvent corriger ses cours. | —               |
| Humaniseur : une formule creuse d'IA dans un cours humanisé est une erreur « tic-ia ».                                                                                                                         | `tic-ia`        |
| Humaniseur : un dossier pas encore humanisé n'est pas contrôlé sur les tics.                                                                                                                                   | —               |

### Explications de résultat : formelles et aérées (12)

| Test                                                                                                                       | Code vérifié      |
| -------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| Explications : le modèle aux explications en listes étiquetées ne déclenche rien.                                          | —                 |
| Explications : un dossier non inscrit garde ses paragraphes « Ce que cela représente. ».                                   | —                 |
| Explications : du texte sur la ligne du marqueur (paragraphe en bloc).                                                     | `explication`     |
| Explications : marqueur écrit autrement (« **Sur le graphe** (dessin 3). »).                                               | `explication`     |
| Explications : puce sans étiquette en gras finie par un point.                                                             | `explication`     |
| Explications : « Ce que cela représente » sans puce « Interprétation ».                                                    | `explication`     |
| Explications : « Résultat » avant « Méthode ».                                                                             | `explication`     |
| Explications : lecture du graphe dont la dernière puce n'est pas « Interprétation ».                                       | `explication`     |
| Explications : puce de plus de mots que la limite de format-rules.json.                                                    | `explication`     |
| Explications : paragraphe de prose plus long que la limite de format-rules.json.                                           | `paragraphe-long` |
| Explications : une formule $…$ compte pour un seul mot.                                                                    | —                 |
| Explications : un titre « # … » ferme la liste ; les puces de « Ce qu'il faut retenir » ne sont pas lues comme étiquettes. | —                 |

### Calcul littéral : avec les symboles, pas en phrases (4)

| Test                                                                            | Code vérifié      |
| ------------------------------------------------------------------------------- | ----------------- |
| Calcul littéral : un « Résultat » écrit en mots (« l'aire vaut environ 2,67 »). | `calcul-litteral` |
| Calcul littéral : une « Méthode » racontée sans formule.                        | `calcul-litteral` |
| Calcul littéral : un symbole seul ($Q_1$ est la 3e valeur) n'est pas un calcul. | `calcul-litteral` |
| Calcul littéral : une formule centrée $$…$$ placée sous la puce compte.         | —                 |

### Étapes justifiées : une transformation par ligne, annoncée par une phrase (4)

| Test                                                                                                    | Code vérifié      |
| ------------------------------------------------------------------------------------------------------- | ----------------- |
| Étapes justifiées : deux formules séparées par une phrase qui dit ce que l'on fait ne déclenchent rien. | —                 |
| Étapes justifiées : une flèche « ⟹ » entre deux relations saute les étapes du calcul.                   | `etape-justifiee` |
| Étapes justifiées : deux formules empilées sans phrase entre elles.                                     | `etape-justifiee` |
| Étapes justifiées : hors démonstration (formules du cours), deux formules peuvent se suivre.            | —                 |

### Démonstrations sur une fonction : détaillées pas à pas (6)

| Test                                                                                                                           | Code vérifié    |
| ------------------------------------------------------------------------------------------------------------------------------ | --------------- |
| Démonstrations sur une fonction : un calcul détaillé aux niveaux [3] et [4] dans chacune ne déclenche rien.                    | —               |
| Démonstrations sur une fonction : une démonstration qui parle d'une fonction sans bloc « :::: calcul ».                        | `demo-fonction` |
| Démonstrations sur une fonction : un calcul sans étape [3] (Détaillé) ne suffit pas.                                           | `demo-fonction` |
| Démonstrations sur une fonction : une démonstration sans fonction (dénombrement, géométrie) n'a pas besoin de calcul détaillé. | —               |
| Démonstrations sur une fonction : un fil pas encore repris n'est pas bloqué.                                                   | —               |
| Démonstrations sur une fonction : la liste des cours à reprendre donne le cours et le nombre de démonstrations à détailler.    | —               |

### Sources officielles : programme cité, liens, registre à jour (6)

La date du jour est figée sur la dernière vérification du registre (`mock.patch` de `today`), pour que les tests ne changent pas avec le calendrier.

| Test                                                                                                                                                           | Code vérifié        |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Sources officielles : un cours qui cite un programme remplacé (PPN du DUT 2010) est refusé.                                                                    | `source-officielle` |
| Classes BAC+4 et BAC+5 : un cours de master (étiquette master, niveau expert, classe BAC+5) qui cite la fiche nationale du master Mécanique ne déclenche rien. | aucun               |
| Classes BAC+4 et BAC+5 : un cours de BAC+4 qui cite le programme du BUT (BAC+1 à BAC+3) est refusé.                                                            | `programme`         |
| Sources officielles : un programme absent du registre des sources officielles est refusé.                                                                      | `source-officielle` |
| Sources officielles : un lien vers un texte officiel qui pointe vers une copie (site non officiel) est refusé.                                                 | `source-lien`       |
| Sources officielles : un registre qui n'a pas été revérifié depuis plus de 31 jours bloque le contrôle.                                                        | `source-registre`   |
| Sources officielles : chaque programme accepté par classe est dans le registre et s'applique à la date de vérification.                                        | —                   |
| Sources officielles : le registre des agents nomme l'agent des sources officielles, ses sources (France, UE, ONU) et sa passe par cours.                       | —                   |

### Filières : cours communs à plusieurs filières (7)

Champ `filiere` d'un cours (une liste) : chaque filière est connue du catalogue (`tracks` de `format-rules.json`), a la classe du cours, et son programme est cité dans la ligne « Programme officiel ». Le champ est obligatoire dans les dossiers de `tracks.required_folders`.

| Test                                                                                    | Code vérifié        |
| --------------------------------------------------------------------------------------- | ------------------- |
| Filières : cours du BUT qui cite le programme du BUT, rien à signaler.                  | aucun               |
| Filières : cours commun BUT et prépa qui cite le programme de chacune, rien à signaler. | aucun               |
| Filières : cours commun BUT et prépa qui ne cite que le programme du BUT.               | `filiere-programme` |
| Filières : filière inconnue du catalogue (format-rules.json, section « tracks »).       | `filiere-inconnue`  |
| Filières : filière qui n'a pas la classe du cours (master en BAC+1).                    | `filiere-classe`    |
| Filières : champ « filiere » absent dans un dossier où il est obligatoire.              | `filiere-absente`   |
| Filières : champ « filiere » facultatif hors des dossiers où il est obligatoire.        | aucun               |

### Filières : page de progression générée (4)

La partie « # Les cours par filière » des pages de `tracks.progression.pages` est générée par `python3 tools/track_progression.py` ; le vérificateur la compare à ce qu'il génère lui-même.

| Test                                                                                                   | Code vérifié          |
| ------------------------------------------------------------------------------------------------------ | --------------------- |
| Progression par filière : page dont la partie générée liste le cours dans sa filière, rien à signaler. | aucun                 |
| Progression par filière : page dont la partie générée ne suit plus les filières des cours.             | `filiere-progression` |
| Progression par filière : page absente.                                                                | `filiere-progression` |
| Progression par filière : page sans la partie « Les cours par filière ».                               | `filiere-progression` |

### Filières : domaine, page de progression et vrai catalogue (`tests/test_tracks.py`) (16)

Tests unitaires du paquet `tools/tracks/` (conception par le domaine) : catalogue fabriqué dans le test, page de progression rendue à partir de cours fabriqués, puis le vrai catalogue confronté au registre des sources officielles.

| Test                                                                                                            |
| --------------------------------------------------------------------------------------------------------------- |
| Filière : elle enseigne ses classes et pas les autres (la prépa n'a pas de BAC+3).                              |
| Filière : elle est citée quand la ligne contient l'un de ses programmes.                                        |
| Catalogue : un cours commun (BUT et prépa) qui cite le programme de chacune ne déclenche rien.                  |
| Catalogue : filière inconnue du catalogue.                                                                      |
| Catalogue : filière qui n'enseigne pas la classe du cours (prépa en BAC+3).                                     |
| Catalogue : cours commun qui ne cite pas le programme de l'une de ses filières.                                 |
| Catalogue : filière déclarée sans ligne « Programme officiel ».                                                 |
| Catalogue : la même filière écrite deux fois.                                                                   |
| Catalogue : un programme d'une filière absent du registre des sources officielles est signalé.                  |
| Progression : un cours commun BUT et prépa apparaît dans les deux filières.                                     |
| Progression : dans une filière, les cours sont rangés par classe, puis par fil.                                 |
| Progression : une filière sans cours n'a pas de partie.                                                         |
| Progression : le tableau donne la classe, le lien relatif vers le cours et les autres filières du cours.        |
| Vrai catalogue : chaque programme de filière est une citation exacte du registre des sources officielles.       |
| Vrai catalogue : collège, lycée, BUT, prépa, licence, master et ingénieur.                                      |
| Vrai catalogue : le programme d'une filière est accepté pour chaque classe de la filière (programmes_by_grade). |

### Agent des sources officielles : domaine, contrôle d'un cours, relevé hebdomadaire (`tests/test_official_sources.py`) (24)

Tests unitaires du paquet `tools/official_sources/` (conception par le domaine) : registres fabriqués dans le test, date du jour donnée au test ; le relevé écrit dans un dossier temporaire.

| Test                                                                                                                        |
| --------------------------------------------------------------------------------------------------------------------------- |
| Sources officielles : une adresse du domaine d'une autorité, ou d'un de ses sous-domaines, est officielle.                  |
| Sources officielles : un domaine qui imite un domaine officiel (education.gouv.fr.exemple.com) est refusé.                  |
| Sources officielles : un texte s'applique entre sa date de début et sa date de fin, incluses.                               |
| Sources officielles : un texte vérifié il y a plus de « max_age_days » jours est à revérifier.                              |
| Sources officielles : un registre cohérent n'a aucun problème.                                                              |
| Sources officielles : un texte dont l'adresse n'est pas sur un domaine de son autorité est refusé.                          |
| Sources officielles : un texte d'une autorité absente du registre est refusé.                                               |
| Sources officielles : un texte « remplacé » nomme un texte du registre qui le remplace, et sa date de fin.                  |
| Sources officielles : un texte « en vigueur » ne nomme pas de remplaçant ; un état inconnu est refusé.                      |
| Sources officielles : un texte vérifié il y a trop longtemps rend le registre « à revérifier ».                             |
| Sources officielles : deux textes ne peuvent pas avoir la même citation.                                                    |
| Sources officielles : un cours qui cite un programme du registre, applicable aujourd'hui, passe.                            |
| Sources officielles : un programme absent du registre des sources officielles est refusé.                                   |
| Sources officielles : un programme remplacé est refusé, et le message nomme le texte qui le remplace.                       |
| Sources officielles : un programme publié mais pas encore applicable est refusé jusqu'à sa date.                            |
| Sources officielles : un lien vers un texte officiel (BO, arrêté…) doit pointer vers un domaine officiel.                   |
| Sources officielles : les autres liens (vidéos, sites de cours) ne sont pas contrôlés.                                      |
| Sources officielles : le relevé annonce les textes à revérifier bientôt et ceux qui cessent de s'appliquer dans l'année.    |
| Sources officielles : sans texte à revérifier ni fin proche, le relevé le dit en une ligne.                                 |
| Sources officielles : le registre couvre l'État français, l'Union européenne (euro) et l'ONU.                               |
| Sources officielles : le vrai registre respecte ses invariants à la date de sa dernière vérification.                       |
| Sources officielles : le programme de spécialité de terminale de 2019 s'applique jusqu'au 31 août 2027, puis celui de 2026. |
| Sources officielles : le relevé hebdomadaire écrit verif-sources.md et ne bloque rien par défaut.                           |
| Sources officielles : avec --strict, le relevé échoue quand un texte est à revérifier.                                      |

### Agent texte français : français professionnel, passes après le humaniseur, sens intact (10)

| Test                                                                                                                                                                                                                                             | Code vérifié      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------- |
| Texte français : des guillemets droits dans un cours relu sont une erreur « typo-guillemets ».                                                                                                                                                   | `typo-guillemets` |
| Texte français : le chapitre modèle, relu avec ses 3 passes après celles du prof et du humaniseur, ne déclenche rien.                                                                                                                            | —                 |
| Texte français : le registre nomme l'agent, ses sources (CNRTL, Robert, Larousse, CECRL, ANLCI), ses 3 passes, ses deux profils, et le place après le prof, l'agent des sources et le humaniseur ; les vérificateurs peuvent corriger ses cours. | —                 |
| Agents IA : après une passe tardive du texte français, une nouvelle série complète des vérificateurs suffit ; leur ancienne série, plus ancienne, ne compte plus pour l'ordre.                                                                   | —                 |
| Agents IA : une passe du texte français après la dernière série des vérificateurs, sans nouvelle série, est une erreur « agents ».                                                                                                               | `agents`          |
| Texte français : ses passes doivent venir après toutes celles du humaniseur (ordre du registre, « after »).                                                                                                                                      | `agents`          |
| Texte français : un cours de ses dossiers sans ses 3 passes est une erreur « agents ».                                                                                                                                                           | `agents`          |
| Texte français : un dossier pas encore relu par l'agent n'est pas contrôlé.                                                                                                                                                                      | —                 |
| Texte français : une faute d'usage (« quelque soit ») dans un cours relu est une erreur « orthographe ».                                                                                                                                         | `orthographe`     |
| Texte français : une passe dont l'empreinte des invariants (formules, nombres, code, liens, titres) diffère de la passe précédente est une erreur « sens-modifie ».                                                                              | `sens-modifie`    |

### Agent schémas : dessins lus comme une image, passes sur les cours à dessins (`tests/test_check_format.py`) (10)

| Test                                                                                                                       | Code vérifié        |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------- |
| Agent schémas : la passe garde l'empreinte du cours et de ses dessins.                                                     | —                   |
| Agent schémas : le registre nomme l'agent, sa fonction de lecture par image, sa passe par cours et les dossiers qu'il lit. | —                   |
| Agent schémas : les dessins des dossiers hors de la liste « figures » ne sont pas relus.                                   | —                   |
| Agent schémas : un cours qui a des dessins sans passe de l'agent schémas est une erreur.                                   | `agents`            |
| Agent schémas : un cours sans dessin n'attend pas de passe de l'agent schémas.                                             | —                   |
| Agent schémas : un dessin dont le texte contient des crochets (« sur [0 ; 5] ») est bien lu avec ce texte.                 | —                   |
| Agent schémas : un dessin modifié après la passe demande une nouvelle passe, même si le texte du cours n'a pas changé.     | `agents`            |
| Agent schémas : une coquille dans un dessin (point décimal, vocabulaire) est signalée (schema-coquille).                   | `schema-coquille`   |
| Agent schémas : une passe enregistrée sur chaque cours à dessins suffit.                                                   | —                   |
| Agent schémas : une étiquette de dessin hors du cadre est signalée (schema-hors-cadre).                                    | `schema-hors-cadre` |

### Agent schémas : lecture automatique d'un dessin, largeur des étiquettes, planche (`tests/test_figure_reading.py`) (17)

**Comment marchent ses tests.** Chaque dessin est un petit SVG écrit dans le test (dossier temporaire) ou des étiquettes fabriquées à la main ; les métriques de police du test sont un petit tableau (« i », « W ») ; aucune image n'est rendue, aucun navigateur n'est lancé.

| Test                                                                                                               | Code vérifié           |
| ------------------------------------------------------------------------------------------------------------------ | ---------------------- |
| Schémas : le dessin lu donne son titre, son cadre et chaque étiquette avec sa position.                            | —                      |
| Schémas : une étiquette hérite la taille et l'ancrage du groupe qui l'entoure.                                     | —                      |
| Schémas : une étiquette hérite le gras (font-weight) du groupe qui l'entoure.                                      | —                      |
| Schémas : le contour blanc d'une étiquette (halo) ne compte pas comme une seconde étiquette.                       | —                      |
| Schémas : un dessin mal formé est refusé avec un message clair.                                                    | —                      |
| Schémas : la largeur d'une étiquette suit la police, caractère par caractère (« W » est plus large que « i »).     | —                      |
| Schémas : une étiquette en gras prend la largeur du gras.                                                          | —                      |
| Schémas : un caractère absent des métriques compte pour la largeur moyenne des règles.                             | —                      |
| Schémas : les métriques du dépôt sont celles d'Arial (« a » vaut 556 millièmes, « W » 944).                        | —                      |
| Schémas : un dessin propre, dont les valeurs annoncées se voient, ne déclenche rien.                               | —                      |
| Schémas : une étiquette posée hors du cadre du dessin est une erreur (elle n'apparaît pas à l'image).              | `schema-hors-cadre`    |
| Schémas : une étiquette ancrée dans le cadre mais coupée par son bord est une erreur.                              | `schema-hors-cadre`    |
| Schémas : deux étiquettes qui se recouvrent sont signalées en avertissement.                                       | `schema-chevauchement` |
| Schémas : une coquille dans une étiquette ou dans le titre du dessin est une erreur.                               | `schema-coquille`      |
| Schémas : une valeur que le texte annonce pour le dessin et qu'on ne lit pas dessus est signalée en avertissement. | `schema-valeur`        |
| Schémas : la planche montre chaque dessin du cours, numéroté, avec le texte que le cours en donne.                 | —                      |
| Schémas : les règles du dépôt couvrent les mathématiques (statistiques comprises) et la physique.                  | —                      |

### Texte facile à lire : blocs « ::: facile » dans tous les cours (3)

| Test                                                                                                                                  | Code vérifié    |
| ------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Texte facile : un bloc « ::: facile » écrit au niveau A2 dans un cours ne déclenche rien, et n'est pas pris pour une démonstration.   | —               |
| Texte facile : une phrase de plus de 15 mots dans un bloc « ::: facile » est une erreur « facile-phrase », dans n'importe quel cours. | `facile-phrase` |
| Texte facile : un bloc « ::: facile » jamais refermé est une erreur « facile-bloc ».                                                  | `facile-bloc`   |

### Texte adapté au niveau de lecture : blocs « ::: niveau » dans tous les cours (7)

Chaque zone est nommée par un repère caché « <!-- zone-niveau <nom> : <classe> → <classe> --> » (choix A de Timmy, 2026-12-13) ; variantes de N-2 à la classe du cours.

| Test                                                                                                                                   | Code vérifié    |
| -------------------------------------------------------------------------------------------------------------------------------------- | --------------- |
| Texte par niveau : une zone repérée, écrite pour la première et pour le BAC+1 dans un cours de BAC+1, ne déclenche rien.               | —               |
| Texte par niveau : une zone sans repère caché « <!-- zone-niveau … --> » est une erreur « niveau-repere ».                             | `niveau-repere` |
| Texte par niveau : une variante plus de deux classes avant celle du cours (3e dans un cours de BAC+1) est une erreur « niveau-plage ». | `niveau-plage`  |
| Texte par niveau : un passage écrit pour une seule classe est une erreur « niveau-seul ».                                              | `niveau-seul`   |
| Texte par niveau : une classe absente de l'échelle de index.md est une erreur « niveau-classe ».                                       | `niveau-classe` |
| Texte par niveau : sans variante pour la classe du cours, erreur « niveau-cours ».                                                     | `niveau-cours`  |
| Texte par niveau : un bloc « ::: niveau » jamais refermé est une erreur « niveau-bloc ».                                               | `niveau-bloc`   |

### Texte adapté au niveau de lecture : domaine (`tests/test_level_text.py`) (16)

Tests unitaires du paquet `tools/level_text/` (conception par le domaine) : passages lus dans des lignes écrites dans le test, échelle de classes fabriquée.

| Test                                                                                                                                        | Code vérifié           |
| ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- |
| Niveau de lecture : une zone repérée, écrite pour la seconde et pour la terminale, dans un cours de terminale, rien à signaler.             | —                      |
| Niveau de lecture : deux blocs séparés par du texte sont deux passages (chacun seul : erreur « niveau-seul »).                              | `niveau-seul`          |
| Niveau de lecture : classe absente de l'échelle de index.md (« niveau-classe »).                                                            | `niveau-classe`        |
| Niveau de lecture : variantes d'un passage rangées de la plus jeune classe à la plus avancée (« niveau-ordre »).                            | `niveau-ordre`         |
| Niveau de lecture : chaque zone a une variante écrite pour la classe du cours, la plus avancée (« niveau-cours »).                          | `niveau-cours`         |
| Niveau de lecture : bloc « ::: niveau » jamais refermé (« niveau-bloc »).                                                                   | `niveau-bloc`          |
| Niveau de lecture : la classe s'écrit comme on veut (« bac+1 » = « BAC+1 »).                                                                | —                      |
| Niveau de lecture : variantes limitées de N-2 à la classe du cours ; une 3e dans un cours de terminale est trop loin (« niveau-plage »).    | `niveau-plage`         |
| Niveau de lecture : aucune variante au-dessus de la classe du cours (« niveau-plage »).                                                     | `niveau-plage`         |
| Niveau de lecture : une zone sans repère caché « <!-- zone-niveau nom : classe → classe --> » juste avant est signalée (« niveau-repere »). | `niveau-repere`        |
| Niveau de lecture : le repère peut être séparé de sa zone par une ligne vide, et le passage garde son nom.                                  | —                      |
| Niveau de lecture : un repère qui n'est suivi d'aucune zone est signalé (« niveau-repere »).                                                | `niveau-repere`        |
| Niveau de lecture : un repère sans nom ou sans plage « classe → classe » est signalé (« niveau-repere »).                                   | `niveau-repere`        |
| Niveau de lecture : deux zones du même cours ne portent pas le même nom (« niveau-repere-double »).                                         | `niveau-repere-double` |
| Niveau de lecture : la plage écrite dans le repère est celle des variantes, de la première à la dernière (« niveau-repere-plage »).         | `niveau-repere-plage`  |
| Niveau de lecture : un cours sans classe n'a pas de plage à respecter.                                                                      | —                      |

### Démonstrations des formules : dépliables, sources officielles ou universitaires (8)

Demande de Timmy (2026-12-07) : chaque formule théorique a sa démonstration repliée (`::: demonstration <titre>`), tirée d'une source officielle, sinon universitaire (`tools/source-quality.json`, section `formula_proofs` de `tools/format-rules.json`).

- Démonstrations des formules : une formule démontrée, avec une source universitaire, ne déclenche rien.
- Démonstrations des formules : dans un cours inscrit, une formule sans démonstration dépliable est signalée.
- Démonstrations des formules : une démonstration sans ligne « **Source.** » est signalée.
- Démonstrations des formules : un site pédagogique seul (bibmath) ne suffit pas comme source.
- Démonstrations des formules : une source inconnue est signalée dans tout cours, même non inscrit.
- Démonstrations des formules : la démonstration d'un exercice (hors « Les formules ») n'a pas à citer de source.
- Démonstrations des formules : la conclusion lue pour la vérification Python s'arrête avant la ligne « **Source.** ».
- Démonstrations des formules : un cours pas encore inscrit n'est pas bloqué faute de démonstration.

### Qualité des sources : domaine et vrai fichier de règles (`tests/test_source_quality.py`) (11)

Règle de Timmy (2026-12-07), pour tous les agents : source officielle d'abord, à défaut source de qualité universitaire, site pédagogique seulement en complément. Code en DDD dans `tools/source_quality/` (domaine : catégories de sources, politique ; dépôt : `tools/source-quality.json` et les autorités de `tools/official-sources.json`). **Simule** : une petite politique écrite dans le test, puis le vrai fichier.

- qualité des sources : un site de l'État et ses sous-domaines sont des sources officielles.
- qualité des sources : un domaine qui imite un site officiel (education.gouv.fr.exemple.com) n'est pas reconnu.
- qualité des sources : un site d'université (univ-….fr, .edu) ou HAL est une source universitaire.
- qualité des sources : un site pédagogique est classé « complément » et ne suffit pas seul.
- qualité des sources : un blog inconnu n'est dans aucune catégorie.
- démonstration : une source officielle ou universitaire suffit, un complément peut s'y ajouter.
- démonstration : sans lien de source, la démonstration est signalée.
- démonstration : un site pédagogique seul ne suffit pas.
- démonstration : un site inconnu est nommé, pour qu'on le classe dans tools/source-quality.json s'il répond aux critères.
- qualité des sources : les domaines officiels viennent du registre des sources officielles (Légifrance, Éduscol, UE, ONU).
- qualité des sources : le fichier de règles donne l'ordre de recherche, les critères universitaires et les exclusions.

### Le rapport affiché et le fichier JSON (1)

| Test                  | Code vérifié     |
| --------------------- | ---------------- |
| JSON et résumé GitHub | `maths-sections` |

### Les règles vérifiées (codes)

Le détail de chaque règle et son message sont dans `tools/check_format.py`. En résumé :

- **tous les cours** : en-tête complet (titre, niveau, tags, ordre, resume) ; pas de niveau dans le titre ; pas de titre répété ; pas de saut de niveau de titre ; `%` échappé dans KaTeX ; blocs `$$` fermés ; texte alternatif sur chaque image ; chaque lien vers un autre cours mène à un fichier qui existe (`lien-cours`), y compris depuis une case cliquable d'un schéma Mermaid (`mermaid-lien`) ;
- **cours de maths** : classe en première étiquette et niveau cohérent avec elle ; fiche (F111…) en étiquette ; pas de KaTeX dans le titre et le résumé ; « Point de départ du fil » ; les 9 sections dans l'ordre ; « Ce que la notion représente » détaillé ; « À retenir » en citation ; dans « Les formules », chaque formule expliquée par « **Ce que cela représente.** » avec un dessin ; tableau des symboles (avertissement) ; schéma Mermaid du fil rouge ; exemple travaillé ; pièges ; trois exercices numérotés, le dernier « exercice pivot » avec un dessin de la pièce avant la solution, chaque correction finie par un graphe exact et « **Sur le graphe.** » ; « Ce qu'il faut retenir » une formule en gras par ligne ; antisèche ; ressources et vidéo ; calculs à fraction sur leur propre ligne ; espaces autour de `=` ; virgule décimale `{,}` ;
- **Mermaid** : de haut en bas (TB/TD) ; pas de KaTeX dans un schéma ; lignes courtes (avertissement) ;
- **niveaux de lecture** : `classe` d'un cours prise dans la liste `classes` de `index.md` ; pour les maths, classe cohérente avec la classe en étiquette (`but-gmp` → BAC+1 à BAC+3) ; glossaire `glossaire.md` : chaque mot a « apprise en », au moins une définition, des classes connues, aucune forme en double, des lignes « clé : valeur » ; sous-partie « ## Approfondissement : <titre> » ;
- **guide de rédaction** (dossiers réécrits, `writing.folders`) : ligne « Programme officiel » avec un programme de la classe du cours ; termes officiels (`vocabulaire`) ; virgule décimale et espace avant l'unité ; chaque exercice avec sa démonstration `::: demonstration` finie par « **Conclusion.** » et sa vérification ` ```python run ` (voir `guide-redaction/README.md`) ;
- **blocs Python** (`tools/check_python.py`, tous les cours) : chaque bloc ```python run compile (avertissements refusés), n'importe que des modules de `python_check.allowed_modules`, n'appelle ni input, open, eval, globals, vars… ; n'utilise aucun détour vers l'intérieur de Python (noms de `forbidden_names`, attributs de `forbidden_attributes`, getattr/setattr/delattr avec un nom calculé ou spécial) ; s'exécute sans erreur en moins de `timeout_seconds`, affiche quelque chose et au plus `max_output_lines` lignes, la même sortie deux fois (graine fixée) ; avertissements : nombre non arrondi, aucune valeur de la conclusion retrouvée ;
- **humaniseur** (dossiers humanisés, `humanizer.folders`) : aucun tic d'IA de la langue du cours (`tic-ia`) ; mots surveillés au plus N fois par cours (`tic-ia-frequent`, avertissement) ; phrase de 30 mots au plus (`phrase-longue`) ; pas de paragraphe aux phrases de même longueur (`rythme`, avertissement) ; 3 passes du humaniseur après celles du prof ; chaque passe garde l'empreinte des invariants (`sens-modifie`) ;
- **filières** (champ `filiere`, liste) : filière connue (`filiere-inconnue`), qui a la classe du cours (`filiere-classe`), écrite une fois (`filiere-double`), son programme cité dans la ligne « Programme officiel » (`filiere-programme`) ; champ obligatoire dans `tracks.required_folders` (`filiere-absente`) ; page de progression par filière à jour (`filiere-progression`) ; chaque programme d'une filière est une citation du registre des sources officielles (`filiere-registre`) ;
- **texte adapté au niveau de lecture** (tous les cours, section `level_text`) : blocs « ::: niveau <classe> » refermés (`niveau-bloc`), classe de l'échelle `classes` (`niveau-classe`), variantes d'un passage rangées de la plus jeune classe à la plus avancée (`niveau-ordre`), au moins deux (`niveau-seul`), une pour la classe du cours ou avant (`niveau-cours`) ;
- **démonstrations des formules** (cours de `formula_proofs.folders`) : chaque partie `##` de « Les formules » qui montre une formule `$$` a sa démonstration repliée (`preuve-formule`) ; chaque démonstration de ces formules, et toute ligne « **Source.** » d'un cours, cite une source officielle ou universitaire classée par `tools/source-quality.json`, un site pédagogique seul ne suffit pas (`source-demonstration`) ;
- **dessins SVG** : fichier présent et lisible ; titre `<title>` ; pas de ressource externe ; fond blanc ; texte d'au moins 12 px (9 px pour un indice) ; couleurs de texte assez foncées ;
- **agent schémas** (dossiers `figures.folders` : mathématiques, statistiques comprises, et physique) : aucune étiquette hors du cadre, largeur mesurée caractère par caractère sur la police Arial (`schema-hors-cadre`) ; pas de coquille dans le titre ou une étiquette : vocabulaire du guide, virgule décimale, usage du français (`schema-coquille`) ; étiquettes qui se recouvrent (`schema-chevauchement`, avertissement) ; valeur décimale annoncée par le texte de l'image et absente du dessin (`schema-valeur`, avertissement) ; une passe de l'agent sur chaque cours à dessins, enregistrée avec l'empreinte du cours ET de ses dessins (`agents`).

# 1 bis. Dépôt Cours : le vérificateur de liens externes (17)

`tools/check_links.py` essaie chaque lien web des cours : la page doit répondre, une vidéo YouTube doit encore se lancer (oEmbed de YouTube), une recherche YouTube est listée à part. Un site qui refuse les robots est « à vérifier à la main ».

**Traitement des liens morts (choix de Timmy, A + C)** : rien n'est bloqué. Chaque lundi, le workflow `check-links.yml` remplace une page morte par sa copie sur archive.org quand elle existe, dans une PR « Liens morts remplacés par leur archive », et met à jour le ticket GitHub « Liens morts ». Une vidéo morte n'est jamais remplacée par une archive : elle reste dans le ticket.

**Comment marchent ses tests.** Aucun accès au réseau : la fonction `status` (code HTTP d'une adresse) et la fonction `archived` (copie sur archive.org) sont remplacées par des **simulations** (`unittest.mock.patch`) ; `urlopen` est simulé pour lire une réponse d'archive.org fabriquée. Le cours testé est écrit dans un **faux dépôt** temporaire avec quatre liens : une page qui répond, une vidéo, une recherche YouTube et une page morte.

### Classer chaque lien (3)

- Classe les liens (bons, morts, recherches)
- Vidéo supprimée est morte
- Site qui refuse les robots est à vérifier

### Traiter les liens morts (choix A + C) (7)

- Rien n'est bloqué par défaut
- Avec --strict, un lien mort fait échouer
- Sans réparer le cours ne change pas
- Réparer remplace par la copie archivée
- Réparer sans copie archivée laisse le lien mort
- Une vidéo n'est jamais remplacée par une archive
- Rapport pour le ticket

### Lire la copie sur archive.org (3)

- Lit la copie la plus proche
- Aucune copie
- Archive injoignable

### Sources des agents (4)

- Les sources mortes des agents et des textes officiels sont listées à part, avec leur agent ou leur texte
- Une source d'agent morte n'est jamais remplacée par une archive : l'agent des sources la traite
- Avec --sources-only, seuls les registres des agents sont vérifiés, pas les cours
- Sans registres, la liste des sources mortes est vide

# 1 bis bis. Dépôt Cours : les agents dans Claude Code et dans GitHub (61)

Demandé par Timmy le 2026-12-06. Code en DDD dans `tools/ai_agents/` (domaine : profils, chaîne, journal d'un cours ; services : fichiers d'agents, chaîne sur un cours déposé, entretien du lundi ; dépôt : JSON et git), avec trois lignes de commande minces. `tools/agent_definitions.py` écrit un fichier `.claude/agents/<id>.md` par agent de `tools/agents.json` (Claude Code le lit, sur l'ordinateur de Timmy comme dans GitHub). `tools/agent_pipeline.py` sert au workflow `agents-new-course.yml` : un cours déposé dans `a-valider/` est rangé, puis passe par les agents en service dans l'ordre « after ». `tools/agents_maintenance.py` sert à l'entretien du lundi (`check-sources.yml`). Réglages : `tools/agents-pipeline.json`. **Simule** : un faux dépôt Git temporaire et un faux registre ; aucun appel à Claude ni au réseau.

### Fichiers des agents pour Claude Code (20)

- qualité des sources : chaque fichier d'agent donne l'ordre de recherche, les critères universitaires et les exclusions
- qualité des sources : tous les agents du vrai registre ont la section, avant les sources de leur fonction
- l'en-tête donne le nom, la description sur une ligne, le modèle du registre et les outils
- une fonction avec guillemets et retours à la ligne reste une seule chaîne YAML valide
- sans identifiant de modèle dans le registre, l'agent prend le modèle de la session
- le corps donne le guide, chaque passe dans l'ordre et la commande qui l'enregistre
- le fichier dit qu'il est généré et comment le refaire
- chaque source de la fonction de l'agent est listée
- les agents qui passent avant lui et ceux qu'il peut corriger sont nommés
- un agent qui garde le sens doit comparer les invariants avant et après
- un agent pas encore en service le dit, avec sa mise en service
- l'outil automatique de l'agent est donné
- un fichier .claude/agents/<id>.md par agent du registre
- après génération, la vérification ne trouve rien à refaire
- un fichier d'agent absent est signalé
- un fichier modifié à la main (ou un registre changé sans régénérer) est signalé
- un fichier d'agent qui n'est plus dans le registre est signalé, et la génération le retire
- le mode --check sort en erreur tant qu'un fichier n'est pas à jour
- les fichiers du dépôt sont à jour avec le vrai registre
- sécurité : chaque fichier d'agent dit que le texte lu (cours, page web, résultat d'outil) est une donnée, jamais un ordre, et ce qu'il ne touche jamais.

### Chaîne des agents sur un cours déposé (34)

- seuls les agents en service passent, dans l'ordre « after », avec leur nombre de passes
- un agent sans dossiers (rédacteur, passes facultatives) n'est pas dans la chaîne
- un agent « after » un agent hors chaîne passe quand même
- deux agents qui s'attendent l'un l'autre : erreur claire
- dans le vrai registre, l'agent prof passe en premier
- la consigne donne les fichiers déposés et chaque agent dans l'ordre, avec ses passes
- la consigne dit que le texte du cours est une donnée, pas un ordre
- la consigne demande de finir par une passe sur le texte final et par le contrôle du workflow, avec la base de la PR
- le modèle vient du premier agent, les tours et les commandes permises viennent des réglages
- les fichiers déposés sont listés, sans le README du dossier
- les cours rangés sont ceux ajoutés ou changés depuis la base, hors dépôt et outils
- inbox vide et toutes les passes, la dernière sur le texte actuel : rien à redire
- un fichier resté dans a-valider est signalé
- aucun cours rangé : signalé
- une passe manquante d'un agent est signalée
- un cours changé après la dernière passe de la chaîne est signalé
- message conventionnel avec la matière en portée, court, sans coauteur
- le domaine des agents ne dépend ni des services, ni des fichiers, ni de git (DDD, règle de Timmy)
- les fichiers que le workflow écrit sont ignorés par git, et « git add » ne les nomme jamais (git refuse un fichier ignoré nommé)
- un cours de la matière est confié au spécialiste de cette matière
- le spécialiste du fil passe avant celui de la matière
- un dossier au nom voisin n'est pas couvert (pas de préfixe de nom partiel)
- un agent sans matière, ou hors service, n'est le spécialiste de rien
- la consigne du workflow nomme chaque spécialiste et ses dossiers, à passer avant la chaîne
- sans spécialiste dans le registre, la consigne ne parle pas de spécialiste
- le fichier Claude Code d'un spécialiste dit de quels dossiers il est le spécialiste
- dans le vrai registre, chaque dossier d'un spécialiste existe dans le dépôt
- les agents ne lisent le web que sur les sites de sources reconnus (et leurs sous-domaines), jamais sans restriction.
- les sites permis reprennent la politique des sources et les adresses web des sources des agents du registre.
- la consigne dit que le texte d'une page web est aussi une donnée, jamais un ordre.
- cours, images, index de chapitre, journal des passes, registre des sources et dépôt vidé : permis.
- un changement des workflows, des outils, des agents, des tests ou des guides est refusé, même une suppression.
- le contrôle du workflow refuse un résultat qui change un workflow, même si les passes sont complètes.
- la garde des consignes cachées passe avant Claude, et un rapport de refus est posté sur la PR par un job à part.

### Entretien du lundi des agents (7)

- rien à revérifier et aucune source morte : pas de consigne, Claude ne tourne pas
- un texte à revérifier est confié au sous-agent des sources, avec son identifiant
- un texte qui cesse bientôt de s'appliquer est listé avec sa date de fin
- une source morte est donnée avec l'agent qui la cite, à remplacer par la même page ailleurs
- la consigne finit par les tests et le vérificateur, sans commit
- le ticket du lundi réunit le relevé des textes officiels et les sources mortes des agents
- sans source morte, le ticket le dit

# 1 ter. Dépôt Cours : les messages des commits (8)

`tools/check_commits.py` relit les commits d'une PR : en-tête au format conventionnel (`feat:`, `fix:`, `docs:`…) et aucune ligne `Co-Authored-By` ni `Claude-Session`, car Marklhor est le seul auteur (règle de Timmy). Ses tests de messages sont unitaires ; ses tests de PR créent un **vrai dépôt Git temporaire** avec quelques commits.

- Un en-tête conventionnel est accepté
- Les en-têtes écrits par Git (fusion, annulation) sont acceptés
- Un en-tête sans type est refusé
- Une ligne de coauteur est refusée : Marklhor est le seul auteur
- Une ligne de lien de session est refusée
- Des commits conformes après la base passent
- Un seul commit avec un coauteur fait échouer
- Les commits déjà dans la base ne sont pas relus

# 1 quater. Dépôt Cours : le vérificateur de Python (32)

`tools/check_python.py`, appelé par `check_format.py` sur chaque cours, est l'outil de l'agent vérificateur de Python (`verificateur-python`).

Chaque bloc ```python run est exécuté pour de vrai, deux fois, dans un Python isolé (`python -I`, avertissements traités comme des erreurs, dossier vide, durée et mémoire limitées). Mock : aucun, sauf la durée maximale ramenée à 1 s pour la boucle sans fin (`mock.patch.dict`).

### Un bloc seul (17)

| Test                                                                                                  | Code vérifié       |
| ----------------------------------------------------------------------------------------------------- | ------------------ |
| Python : bloc correct (bibliothèque standard, sortie arrondie, déterministe) : rien à signaler.       | —                  |
| Python : erreur de syntaxe (parenthèse non fermée).                                                   | `python-syntaxe`   |
| Python : chaîne non brute avec « \\s » (séquence d'échappement invalide, qui casse le LaTeX) refusée. | `python-syntaxe`   |
| Python : module hors de la liste permise (numpy n'est pas chargé dans le navigateur).                 | `python-module`    |
| Python : appel interdit dans le navigateur (input, open, eval, exec…).                                | `python-interdit`  |
| Python : bloc qui lève une exception à l'exécution (division par zéro).                               | `python-execution` |
| Python : bloc qui déclenche un avertissement de Python (fonction dépréciée), traité comme une erreur. | `python-execution` |
| Python : boucle sans fin, arrêtée par la durée maximale.                                              | `python-duree`     |
| Python : bloc qui n'affiche rien (pas de print).                                                      | `python-sortie`    |
| Python : sortie trop longue pour être lue sous le cours.                                              | `python-sortie`    |
| Python : hasard sans graine (random.seed) : le résultat change d'une visite à l'autre.                | `python-hasard`    |
| Python : hasard avec graine fixée : accepté.                                                          | —                  |
| Python : hasard tiré d'un générateur à graine fixe (random.Random(1)) : accepté.                      | —                  |
| Python : générateur random.Random() créé sans graine : refusé.                                        | `python-hasard`    |
| Python : sortie qui change d'une exécution à l'autre (ordre d'un ensemble de chaînes).                | `python-hasard`    |
| Python : nombre affiché avec trop de décimales (2842.6395939086296) : avertissement.                  | `python-arrondi`   |
| Python : le problème est signalé à la ligne du bloc où il se produit.                                 | —                  |

### Valeurs de la conclusion retrouvées (4)

| Test                                                                                                          | Code vérifié |
| ------------------------------------------------------------------------------------------------------------- | ------------ |
| Python : une valeur de la conclusion (0,966) est retrouvée dans la sortie (0.9659…, arrondie comme le texte). | —            |
| Python : une valeur en pourcentage (99,73 %) est retrouvée dans une sortie en fraction (0.9973).              | —            |
| Python : aucune valeur de la conclusion n'est retrouvée dans la sortie : avertissement.                       | —            |
| Python : conclusion sans valeur numérique : rien à comparer.                                                  | —            |

### Les blocs des cours (5)

| Test                                                                                                        | Code vérifié         |
| ----------------------------------------------------------------------------------------------------------- | -------------------- |
| Python : cours dont le bloc ```python run est correct : rien à signaler.                                    | —                    |
| Python : cours dont le bloc ```python run plante : erreur à la ligne du bloc.                               | `python-execution`   |
| Python : bloc ```python run indenté dans une liste numérotée : exécuté sans l'indentation.                  | —                    |
| Python : un bloc ```python sans « run » est un exemple, il n'est pas exécuté.                               | —                    |
| Python : bloc qui ne retrouve aucune valeur de la conclusion de la démonstration au-dessus : avertissement. | `python-concordance` |

### Détours refusés (5)

Après la PR Cours #153 (protection du Python des cours) : modules du navigateur, code construit à l'exécution et détours vers l'intérieur de Python refusés (code `python-interdit`).

- Python : modules qui ouvrent le navigateur ou installent des paquets (js, pyodide, micropip) refusés.
- Python : code construit à l'exécution (exec, compile, **import**, globals, vars) refusé.
- Python : détours vers l'intérieur de Python (**subclasses**, **globals**, **builtins**, print.**self**, cadres) refusés.
- Python : getattr / setattr avec un nom calculé ou un nom spécial (« ev » + « al », « **globals** ») refusés.
- Python : code objet ordinaire accepté (getattr avec un nom écrit, **name**, **mro**, **init**).

### Agent au registre (1)

| Test                                                                                                                                                       | Code vérifié |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| Agents IA : le registre nomme l'agent vérificateur de Python, ses 3 passes, ses sources (documentation Python, Pyodide, PEP 8) et le contrôle automatique. | —            |

# 1 quinquies. Dépôt Cours : les outils de l'agent humaniseur (22)

`tools/humanizer.py` sert à l'agent humaniseur (guide : `guide-redaction/humaniseur/`). Il liste les tics d'IA de la langue du cours (`format-rules.json`, section `humanizer.languages`), les phrases de plus de 30 mots, les paragraphes au rythme plat, donne l'indice de lisibilité de Kandel et Moles, et l'empreinte des invariants (en-tête, titres, formules, nombres, code, liens, étiquettes) que l'agent ne doit jamais changer. Tests unitaires : du texte écrit dans le test, sans simulation (sauf deux fichiers temporaires pour `--compare`).

| Test                                                                                                                                                    | Code vérifié      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| Humaniseur : changer une formule, un nombre, du code, l'adresse d'un lien, un titre ou l'en-tête change l'empreinte.                                    | —                 |
| Humaniseur : `humanizer.py --compare avant.md après.md` liste les invariants changés et sort en erreur.                                                 | —                 |
| Humaniseur : les étiquettes de structure (« **Données.** », « **Conclusion.** ») sont des invariants, l'emphase ordinaire non.                          | —                 |
| Humaniseur : reformuler la prose garde la même empreinte des invariants.                                                                                | —                 |
| Humaniseur : la formule 207 − 1,015 × mots par phrase − 73,6 × syllabes par mot ; un texte court et simple est plus lisible qu'un texte long et savant. | —                 |
| Humaniseur : syllabes écrites comptées par groupes de voyelles, e muet final retiré.                                                                    | —                 |
| Humaniseur : les lignes de repère du chapitre (« > **Fil rouge** · … », « > **Programme officiel** · … ») ne sont pas mesurées comme des phrases.       | —                 |
| Humaniseur : une formule compte pour un seul mot dans la longueur d'une phrase.                                                                         | —                 |
| Humaniseur : titres, tableaux et formules centrées $$…$$ ne sont pas mesurés comme des phrases.                                                         | —                 |
| Humaniseur : une phrase de plus de 30 mots (impossible à lire d'un souffle) est refusée.                                                                | `phrase-longue`   |
| Humaniseur : un paragraphe dont toutes les phrases ont la même longueur donne un avertissement « rythme ».                                              | `rythme`          |
| Humaniseur : un cours dans une langue sans guide (anglais pour l'instant) est signalé, rien d'autre n'est inventé.                                      | `langue`          |
| Humaniseur : chaque tic a une famille et un conseil de réécriture.                                                                                      | —                 |
| Humaniseur : le français a ses règles (tics, connecteurs surveillés, phrase de 30 mots au plus) et son guide ; la structure accueille d'autres langues. | —                 |
| Humaniseur : l'antithèse dramatique « ce n'est pas X : c'est Y » est refusée, pas la négation simple (« ce n'est pas l'hypoténuse »).                   | `tic-ia`          |
| Humaniseur : les formules creuses (« il est important de noter que », « force est de constater », « joue un rôle clé ») sont refusées.                  | `tic-ia`          |
| Humaniseur : un connecteur de remplissage (« en effet », « par ailleurs ») au-delà de son nombre permis par cours donne un avertissement.               | `tic-ia-frequent` |
| Humaniseur : « de plus en plus », « en somme de deux termes » ne sont pas des connecteurs creux.                                                        | —                 |
| Humaniseur : un texte de professeur, rythmé et concret, ne déclenche rien.                                                                              | —                 |
| Humaniseur : un tic écrit dans une formule, du code, l'adresse d'un lien ou une citation « … » n'est pas compté.                                        | —                 |
| Humaniseur : échauffements (« Plongeons dans »), récapitulatifs (« En conclusion, ») et mots de robot conversationnel sont refusés.                     | `tic-ia`          |
| Humaniseur : un bloc « ::: facile » (texte facile à lire, MDPH) ajouté ou repris ne change pas l'empreinte des invariants du cours.                     | —                 |

# 1 sexies. Dépôt Cours : les outils de l'agent texte français (32)

`tests/test_french_text.py` : profils standard et accessible (MDPH), typographie, usage, sigles, texte facile à lire, outil `tools/check_french.py`. Tests unitaires, sans simulation (un dossier temporaire pour l'outil en ligne de commande).

| Test                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Texte français : un texte professionnel (typographie, sigle expliqué, titre d'œuvre en italique, code, lien) ne déclenche rien.                                |
| Texte français : deux profils, « standard » (lecteur B2 du CECRL) et « accessible » (A2 du CECRL, degré 3 de l'ANLCI), chacun avec ses sources.                |
| Texte français : un profil inconnu est refusé avec un message clair.                                                                                           |
| Texte français : chaque règle d'orthographe, d'usage ou de registre cite le dictionnaire ou l'ouvrage qui la fonde.                                            |
| Texte français : une espace avant « : ; ! ? », sauf dans le code, les formules, les adresses et les titres d'œuvres en italique.                               |
| Texte français : les guillemets droits sont refusés dans le texte, les chevrons « » sont attendus avec leurs espaces.                                          |
| Texte français : les capitales gardent leur accent (« État », « À partir », « Équation »), sans toucher aux mots anglais.                                      |
| Texte français : « œ » est écrit en ligature (cœur, œuvre, nœud, œil, manœuvre).                                                                               |
| Texte français : trois points sont un signe unique, les points de suspension « … » (avertissement).                                                            |
| Texte français : les fautes courantes (« quelque soit », « malgré que », « pallier à », « parmis », « language », « au jour d'aujourd'hui ») sont des erreurs. |
| Texte français : anglicismes (« impacter », « deadline ») et mots familiers (« truc », « super », « maths ») sont signalés (avertissement).                    |
| Texte français : les formes correctes voisines (« quel que soit », « pallier ce défaut », « langage ») ne sont pas signalées.                                  |
| Texte français : les lignes imposées par une autre règle du vérificateur (lien de fin vers l'annuaire de ressources) ne sont pas relues.                       |
| Texte français : un sigle employé sans être développé à sa première apparition est signalé (avertissement).                                                    |
| Texte français : « bureau des méthodes (BM) » et « BM (bureau des méthodes) » expliquent le sigle pour tout le cours.                                          |
| Texte français : les sigles d'usage courant de la liste (PDF, ISO…) et les chiffres romains (XIX, IV) passent sans explication.                                |
| Texte accessible : des phrases courtes, actives et affirmatives ne déclenchent rien.                                                                           |
| Texte accessible : une phrase de plus de 15 mots est une erreur (une idée par phrase).                                                                         |
| Texte accessible : négation, voix passive et subjonctif sont signalés (avertissement), avec la tournure à préférer.                                            |
| Texte accessible : l'italique est refusé (lecteurs dyslexiques) ; le gras reste permis pour l'important.                                                       |
| Texte accessible : tout sigle, même courant, est expliqué dans le texte facile lui-même (erreur sinon).                                                        |
| Texte accessible : les nombres s'écrivent en chiffres (« 3 flèches », pas « trois flèches ») ; « un » et « une » restent des mots.                             |
| Texte accessible : point-virgule et parenthèses longues sont signalés : une phrase par idée.                                                                   |
| Texte accessible : un passage d'au moins 20 mots à la lisibilité de Kandel et Moles sous 70 est signalé (avertissement).                                       |
| Texte français : l'outil liste les remarques d'un cours avec leur ligne et rend 1 s'il y a une erreur.                                                         |
| Texte français : un cours sans faute rend 0 et le dit.                                                                                                         |
| Texte français : sans argument, l'outil affiche son mode d'emploi et rend 2.                                                                                   |
| Texte facile : chaque bloc « ::: facile … ::: » est trouvé, avec ses lignes et leurs numéros.                                                                  |
| Texte facile : un bloc écrit au niveau A2 ne déclenche rien.                                                                                                   |
| Texte facile : le bloc est relu au profil accessible (phrase longue, italique, sigle non expliqué).                                                            |
| Texte facile : un bloc jamais refermé, ou vide, est une erreur « facile-bloc ».                                                                                |
| Texte français : la relecture standard du cours laisse les blocs facile à lire au profil accessible (pas de double remarque).                                  |

# 1 septies. Dépôt Cours : la bibliothèque des prompts (17)

`tests/test_prompt_library.py` : paquet `tools/prompt_library/` (conception par le domaine) et fichier `prompts.md`, registre interne des prompts (il n'est plus publié sur le site). Tests unitaires sur des textes écrits dans le test, puis le vérificateur sur un dossier temporaire et sur le vrai dépôt.

| Test                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------ |
| Prompts : Les groupes sont lus dans l'ordre du fichier, avec leur description et leurs prompts.                    |
| Prompts : « en-tête : garder » garde l'en-tête du fichier (agents de Claude Code) ; sinon il est retiré.           |
| Prompts : Ligne de liste sans « clé : valeur » : signalée.                                                         |
| Prompts : Clé inconnue : signalée, avec les clés possibles.                                                        |
| Prompts : « en-tête » ne vaut que « garder » ou « retirer ».                                                       |
| Prompts : Ligne « prompt » sans lien Markdown : signalée.                                                          |
| Prompts : Groupe sans description : signalé.                                                                       |
| Prompts : Groupe sans aucun prompt : signalé.                                                                      |
| Prompts : Deux groupes du même nom : signalé.                                                                      |
| Prompts : Bibliothèque complète : aucune remarque.                                                                 |
| Prompts : Prompt listé dont le fichier n'existe pas : signalé.                                                     |
| Prompts : Prompt du dépôt absent de prompts.md (nouvel agent par exemple) : signalé.                               |
| Prompts : Le même fichier listé deux fois : signalé.                                                               |
| Prompts : Agents, prompts et gabarits des parcours, dossier prompt et guides : attendus ; index.md et cours : non. |
| Prompts : Les mots du fichier et les motifs viennent de format-rules.json, section « prompts ».                    |
| Prompts : check_format signale un agent de .claude/agents absent de prompts.md.                                    |
| Prompts : Le vrai prompts.md du dépôt liste tous les prompts, et seulement des fichiers qui existent.              |

# 1 octies. Dépôt Cours : la garde des consignes cachées (10)

`tests/test_prompt_guard.py` : un cours déposé dans `a-valider/` est relu avant que Claude ne le lise (`agents-new-course.yml`) ; une consigne cachée (ordre donné à une IA, commentaire HTML, caractères invisibles, long bloc encodé) bloque la chaîne et un rapport est posté sur la PR. Code en DDD : le domaine ne lit aucun fichier.

- garde des consignes cachées : un cours ordinaire ne signale rien.
- garde des consignes cachées : ordres donnés à une IA, en français et en anglais, signalés avec leur ligne.
- garde des consignes cachées : un commentaire HTML qui parle à l'agent est signalé, même sur plusieurs lignes.
- garde des consignes cachées : caractères invisibles (espace de largeur nulle, sens d'écriture, étiquettes Unicode) signalés.
- garde des consignes cachées : la marque d'ordre des octets en tout début de fichier est permise.
- garde des consignes cachées : un long bloc encodé (base64) est signalé ; une adresse ou une formule ordinaire ne l'est pas.
- garde des consignes cachées : le texte d'un dessin SVG déposé est lu aussi.
- la commande sort en erreur et écrit un rapport en français quand un fichier déposé contient une consigne cachée.
- la commande ne lit pas les images binaires (PNG, JPEG).
- le domaine de la garde ne lit aucun fichier (DDD, règle de Timmy).

# 1 decies. Dépôt Cours : le document sur l'ordre et la structure d'un cours (14)

`tests/test_course_structure.py` : paquet `tools/course_structure/` (conception par le domaine : le domaine ne lit aucun fichier) et commande `tools/course_structure_guide.py`. Elle vérifie que `guide-redaction/ordonnancement-structure-cours-pour-affichage-web.md` cite chaque élément des règles de `format-rules.json` (section `course_structure`), les sections d'un cours dans leur ordre et chaque code du vérificateur sur la structure entre accents graves ; `--copy-to` en écrit une copie. Tests sur des textes écrits dans le test, puis sur un dossier temporaire et sur le vrai dépôt.

- un chemin donne un texte, une liste, les valeurs d'un dictionnaire (sans « $comment ») ou un champ de chaque élément d'une liste (« [] »).
- un chemin qui n'existe plus dans les règles est signalé (le réglage doit suivre les règles).
- seules les chaînes égales à un code « exact » ou qui commencent par un préfixe sont des codes ; « demonstrations » (une clé) n'en est pas un.
- un document qui cite tout, dans l'ordre, ne donne aucun constat.
- un élément des règles absent du document est signalé, avec le chemin de sa règle.
- les sections citées dans un autre ordre que celui des règles sont signalées.
- un code du vérificateur doit être cité entre accents graves ; écrit sans eux, il est signalé absent.
- un nouveau code du vérificateur (préfixe connu) absent du document est signalé.
- un code « exact » du réglage que le vérificateur n'émet plus est signalé (réglage à nettoyer).
- le domaine ne lit aucun fichier (DDD, règle de Timmy).
- la commande passe sur un document à jour et en écrit la copie (--copy-to).
- la commande échoue sur un document qui ne cite plus un élément, en disant lequel.
- la commande échoue si le document n'existe pas.
- le document guide-redaction/ordonnancement-structure-cours-pour-affichage-web.md cite tous les éléments des règles, dans l'ordre, et tous les codes du vérificateur sur la structure.

# 2. Dépôt site-cours : les tests du site (1262)

Tous écrits avec **Vitest**. Le titre de chaque test est en anglais, comme le code ; il décrit un comportement visible.

## Application entière

### `src/__tests__/App.spec.ts` (16)

**Vérifie** : L'ossature de l'appli : en-tête (cube, recherche, Réviser, thème, Aa), en-tête qui se cache en descendant, tiroir du menu sur smartphone, lien d'évitement.

**Simule** : faux `matchMedia` (largeur d'écran, animation réduite) ; espion sur `HTMLElement.prototype.offsetHeight` ; routeur en mémoire ; composant monté dans jsdom (@vue/test-utils) ; lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- shows the name of the site, the entries, the settings, then the current page
- moves the entries to a bar at the bottom of small screens, out of the header
- has the menu of the courses on their pages only
- carries the number of exercises to do today on « Réviser »
- keeps the header at the top while the page scrolls, and shares its height
- tucks the header away on small screens when scrolling down, and brings it back when scrolling up
- keeps the header shown when its height changes and shifts the page
- starts with a link that skips straight to the content
- opens and closes the catalog menu with its button on small screens
- closes the catalog menu once a course is chosen on small screens
- closes the drawer on small screens with a tap beside it or the Escape key
- locks the page behind the open drawer on small screens, so the course cannot scroll
- never locks the page on wide screens, where the side bar sits beside it
- opens the drawer across the whole width of a smartphone
- slides the drawer in from the left on small screens, under the header
- hides and shows the side bar with its button on wide screens, and leaves it as chosen

</details>

### `src/__tests__/accessibility.spec.ts` (4)

**Vérifie** : Audit d'accessibilité automatique (axe-core) de l'accueil, de la recherche et d'une page de cours.

**Simule** : routeur en mémoire ; composant monté dans jsdom (@vue/test-utils) ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- finds no problem on the page of the courses
- finds no problem on the page of a subject
- finds no problem on the search page with results
- finds no problem on a course page

</details>

## Fonctions de l'appli (affichage, erreurs, icône, en-tête, hors ligne, impression, progression, Python, styles)

### `src/app/display/__tests__/DisplaySettings.spec.ts` (4)

**Vérifie** : L'interrupteur de thème et le menu « Aa » des tailles de texte.

**Simule** : composant monté dans jsdom (@vue/test-utils).

<details><summary>Les tests</summary>

- switches between the dark and the light theme with a switch, and remembers it
- offers the three text sizes in a menu opened by the « Aa » button
- closes the text size menu when a click lands elsewhere
- starts from the choice saved at the previous visit

</details>

### `src/app/display/__tests__/displayPreferences.spec.ts` (6)

**Vérifie** : La mémoire du thème et de la taille du texte dans le navigateur, y compris quand le stockage est refusé ou abîmé.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- starts with the dark theme and the normal text size
- reads the choice saved in the browser
- keeps the default for a value it does not know or a damaged save
- works when the browser refuses access to its storage
- saves the choice so that the next visit finds it
- sets the theme and the text size on the page root, for the style sheet

</details>

### `src/app/display/__tests__/themeSwitchGeometry.spec.ts` (1)

**Vérifie** : Le rond de l'interrupteur de thème reste centré dans son ovale (le bug des 2 px).

**Simule** : lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- keeps the knob centred in the oval, as far from each edge it touches

</details>

### `src/app/errors/__tests__/ErrorNotice.spec.ts` (10)

**Vérifie** : Les pages d'erreur (introuvable, réseau, site mis à jour) et leur rosace de couleur.

**Simule** : composant monté dans jsdom (@vue/test-utils) ; lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- says the page cannot be found, with the address asked, and names the tab
- leads back to every course and to the search when nothing is found
- offers to try again after a network error
- offers to reload the page once the site was updated
- writes its title at the level asked
- paints the rosette in the colours of the kind of error
- is a decoration screen readers skip, with two rosettes of 4 petals
- keeps ids of its own, so two rosettes can share a page
- takes every colour from the palette of the site
- shows a single still rosette when the visitor asked for less motion

</details>

### `src/app/errors/__tests__/goldenSpiral.spec.ts` (6)

**Vérifie** : La géométrie de la spirale d'or : carrés de Fibonacci sans chevauchement, quarts de cercle qui s'enchaînent.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- lays squares whose sides follow the Fibonacci sequence
- tiles a golden rectangle of 21 by 34 without overlap
- draws one quarter circle per square, each starting where the last one ended
- turns always the same way, so the curve is one spiral
- writes the whole curve as one SVG path
- finds the eye of the spiral inside its two smallest squares

</details>

### `src/app/favicon/__tests__/animateFavicon.spec.ts` (4)

**Vérifie** : L'animation de l'icône d'onglet : changement d'image, pause quand l'onglet est caché.

**Simule** : faux `matchMedia` (largeur d'écran, animation réduite) ; horloge simulée (vi.useFakeTimers).

<details><summary>Les tests</summary>

- shows in the tab each image of the change, from the site folder
- changes the icon only when the image changes
- rests while the tab is in the background
- keeps the still cube when the visitor asked for less motion

</details>

### `src/app/favicon/__tests__/faviconMorph.spec.ts` (7)

**Vérifie** : Le dessin cube → sphère de l'icône d'onglet, image par image.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- holds the cube, turns it into a sphere, holds the sphere, then turns back
- eases in and out of each change
- draws the cube as a hexagon and the sphere as a circle
- never draws over the top face of the cube while it turns into a sphere
- names one image per step of the change, from the cube to the sphere
- can hold each shape longer, as the header logo does (45 s, then a short change)
- gives the shapes on their own, so that a page can draw them inline

</details>

### `src/app/header/__tests__/SiteLogo.spec.ts` (4)

**Vérifie** : Le cube du logo : rythme de Fibonacci, forme inverse au survol.

**Simule** : faux `matchMedia` (largeur d'écran, animation réduite) ; horloge simulée (vi.useFakeTimers) ; composant monté dans jsdom (@vue/test-utils).

<details><summary>Les tests</summary>

- draws the cube of the tab icon, as a decoration screen readers skip
- changes shape after 1, 1, 2 then 3 seconds, as in the Fibonacci sequence
- shows the other shape while hovered, then takes its cycle back
- keeps the still cube when the visitor asked for less motion, and swaps on hover

</details>

### `src/app/header/__tests__/headerTucking.spec.ts` (5)

**Vérifie** : La règle qui cache l'en-tête en descendant et le ramène en remontant.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- tucks the header away when the reader scrolls down past it
- brings it back as soon as the reader scrolls up
- keeps it while the top of the page is still under it
- ignores tiny moves, so a trembling finger does not make it blink
- never tucks it on a wide screen

</details>

### `src/app/header/__tests__/logoRhythm.spec.ts` (4)

**Vérifie** : La suite 1, 1, 2, 3… 144 s du logo, qui recommence au cube.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- follows the Fibonacci sequence in seconds, from 1 to 144
- holds each shape for the next number of the sequence, then changes
- starts the sequence again once it reaches the end, on the cube
- moves a value toward its target by a step, without going past it

</details>

### `src/app/infrastructure/build/__tests__/firstPaint.spec.ts` (1)

**Vérifie** : Le premier affichage attend le thème choisi : pas d'éclair sombre avant une page claire.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- waits for the script, which knows the theme chosen: no dark flash before a light page

</details>

### `src/app/infrastructure/build/__tests__/securityPolicy.spec.ts` (6)

**Vérifie** : La politique de sécurité (CSP, referrer) écrite dans les pages publiées.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- lets the page load only what the site itself serves
- runs no script but the site’s own files, and allows no plugin or foreign base
- starts workers from the site or from a blob made by the page, which keeps this policy
- tells no other site which page of the course was being read
- keeps every asset as a file of the site, since the policy refuses data: addresses
- writes both policies at the top of the built page, and leaves the dev server alone

</details>

### `src/app/layout/__tests__/screenLayout.spec.ts` (11)

**Vérifie** : La place de l'en-tête, du menu des cours et du contenu sur l'écran, du smartphone au grand écran (utilisée par `npm run screens`).

**Simule** : positions des éléments (getBoundingClientRect).

<details><summary>Les tests</summary>

- finds nothing wrong on a phone: header across, menu tucked away, content below
- finds nothing wrong on a wide screen: menu beside the content
- says when the header does not cross the whole screen
- says when the header is not at the top of the screen
- says when the content starts under the header, where it cannot be read
- says when the content leaves the screen sideways
- says when the drawer of a small screen shows before anyone opens it
- says when the menu column of a wide screen covers the content
- says when the menu column of a wide screen is missing
- says when a part of the page is missing altogether
- asks for the menu on the pages of the courses only

</details>

### `src/app/layout/__tests__/pageFade.spec.ts` (6)

**Vérifie** : Le changement de page en douceur : ni éclair, ni page remplacée d'un coup (utilisé par `npm run fades`).

**Simule** : la clarté des images filmées.

<details><summary>Les tests</summary>

- accepts a page that fades into the next one
- finds the dark flash between two light pages
- finds the empty light page shown between two darker ones
- finds a page replaced at once
- sees the change even when both pages are as bright as each other
- refuses a film where nothing changes: the page was not left

</details>

### `src/app/layout/__tests__/sidewaysOverflow.spec.ts` (8)

**Vérifie** : La recherche des éléments qui dépassent le bord de l'écran et font glisser la page sur le côté (utilisée aussi par `npm run screens`).

**Simule** : positions des éléments (getBoundingClientRect).

<details><summary>Les tests</summary>

- finds nothing on a page that fits the screen
- names an element that goes past the right edge, which lets the page slide sideways
- also finds one that goes past the left edge
- names only the outermost element, not each of its pieces
- leaves out what scrolls inside its own frame, like a wide table or code block
- leaves out the menu drawer waiting off screen, and what it holds
- leaves out what is not shown
- keeps the start of a long text only

</details>

### `src/app/legal/__tests__/LegalPage.spec.ts` (5)

**Vérifie** : La page « Mentions légales ».

**Simule** : composant monté dans jsdom (@vue/test-utils) ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- names the publisher, the contact, the host, the licence and what is done with data
- reserves the text and data mining of the courses and explains the limit of the copies
- credits each voice and each part of the speech engine with its licence
- credits no voice when the site is published with reading aloud off
- still reads well when the catalog cannot be loaded

</details>

### `src/app/offline/__tests__/cachePolicy.spec.ts` (5)

**Vérifie** : Les règles du cache hors ligne : réseau d'abord pour le contenu, copie d'abord pour les fichiers fixes.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- asks the network first for the pages and the content, to show the last publication
- asks the network first for the images of the courses, which can be corrected
- uses the copy kept first for files that never change under one address
- leaves alone other sites and anything but reading
- keeps one copy per page, whatever the anchor or the search words

</details>

### `src/app/offline/__tests__/offline.spec.ts` (8)

**Vérifie** : Le téléchargement de tous les cours pour la lecture hors ligne et le service worker.

**Simule** : espion sur `globalThis.fetch` ; réponses `Response` fabriquées ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- lists the content and the images of every course, once each
- keeps them all by fetching them, and tells how many were kept
- starts the service worker of the site, then fetches again what the page loaded
- asks for the files of a first visit only once the worker takes the page over
- asks again for a file still on its way when the worker takes the page over
- does without where the browser refuses it
- describes the installed application, which opens on Timmy's home page
- names the application after the site, with a name that fits under its icon

</details>

### `src/app/print/__tests__/printCredits.spec.ts` (6)

**Vérifie** : Le pied de page des pages imprimées ou en PDF.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- escapes quotes, backslashes and line breaks
- puts the title on the left, the credits and page number on the right
- says who made the site in the middle, in the pixel font
- leaves out what is unknown
- says what a Creative Commons licence allows
- says nothing about an unknown licence

</details>

### `src/app/printing/__tests__/printingLock.spec.ts` (8)

**Vérifie** : —

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- marks the page so that its print style shows nothing but a notice
- marks a page only once
- leaves a file without an html tag as it is
- allows printing unless the published page says otherwise
- recognises Ctrl + P and ⌘ + P, in capitals too
- ignores the letter alone and other shortcuts
- stops the print shortcut when printing is off
- does nothing when printing is allowed

</details>

### `src/app/progress/__tests__/readingProgress.spec.ts` (8)

**Vérifie** : La progression de lecture : point le plus loin, section en cours, cours lus.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- keeps the furthest point reached and the section being read
- counts a course read once its end is reached, and keeps it read
- marks a course read by hand, or takes it back
- offers to take up the last course visited that is not read, among those published
- reads back what it saved
- starts empty from nothing, a damaged save or another version, and drops bad entries
- survives a storage that refuses everything
- forgets everything on demand

</details>

### `src/app/python/__tests__/runPython.spec.ts` (4)

**Vérifie** : L'exécution des blocs Python dans le navigateur (Pyodide) : sortie, erreurs, programme trop long.

**Simule** : horloge simulée (vi.useFakeTimers).

<details><summary>Les tests</summary>

- sends the code, the course and the copy of Python in the site, and gives what it printed
- gives the traceback of an error after what was printed
- stops a program that runs too long, and starts a new Python for the next one
- says when Python could not be loaded

</details>

### `src/app/review/__tests__/ReviewPage.spec.ts` (3)

**Vérifie** : La page « Réviser » : cours à reprendre, progression par matière, oubli après confirmation.

**Simule** : composant monté dans jsdom (@vue/test-utils) ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- invites to open a course while nothing is read
- shows the course to take up, the progress of each subject, the courses started and read
- forgets the progress after a second confirmation

</details>

### `src/app/shareImage/__tests__/shareImage.spec.ts` (5)

**Vérifie** : Les deux images de partage (réseaux sociaux) dessinées à la publication : celle du site et celle de Projet industriel.

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- counts the courses of the catalog
- names « Projet industriel » on its band, with a chevron per phase
- carries the cube of the logo, the name of the site, its font and its colours
- escapes the name of the site
- draws a chevron per phase of the project, under its title

</details>

### `src/app/styles/__tests__/base.spec.ts` (15)

**Vérifie** : Les contrastes de couleurs (WCAG) sur les deux thèmes, et les styles de base.

**Simule** : lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- keeps text, muted text and links readable on every background (dark theme)
- keeps text, muted text and links readable on every background (light theme)
- keeps the six palette colours readable on every background (dark theme)
- keeps the six palette colours readable on every background (light theme)
- keeps the text readable on the glow at the top of the page (dark theme)
- keeps the text readable on the glow at the top of the page (light theme)
- reads the text in Inter and the code in JetBrains Mono, served with the site
- stops a section reached by its anchor below the fixed header
- shows where the keyboard focus is, in the accent colour
- paints the light theme in cream, not pure white, to rest the eyes
- lets a wide table scroll sideways in its own frame, not the whole page
- draw a thumb that stands out from the page (dark theme)
- draw a thumb that stands out from the page (light theme)
- paint the thumb in the gradient of the name, from the theme colours
- give Firefox the accent, without hiding the gradient from Chromium

</details>

### `src/app/styles/__tests__/print.spec.ts` (3)

**Vérifie** : La feuille de style d'impression : seul le cours sur le papier, liens écrits en clair.

**Simule** : lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- is loaded with the rest of the style
- keeps only the course on paper
- writes out the links leaving the site, and wraps the code

</details>

### `src/app/styles/__tests__/syntax.spec.ts` (29)

**Vérifie** : Chaque type de mot du code coloré a sa couleur.

**Simule** : lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- gives the scope keyword a colour token
- gives the scope built_in a colour token
- gives the scope type a colour token
- gives the scope literal a colour token
- gives the scope number a colour token
- gives the scope string a colour token
- gives the scope subst a colour token
- gives the scope regexp a colour token
- gives the scope comment a colour token
- gives the scope doctag a colour token
- gives the scope meta a colour token
- gives the scope title a colour token
- gives the scope params a colour token
- gives the scope variable a colour token
- gives the scope attr a colour token
- gives the scope attribute a colour token
- gives the scope property a colour token
- gives the scope symbol a colour token
- gives the scope tag a colour token
- gives the scope name a colour token
- gives the scope selector-tag a colour token
- gives the scope section a colour token
- gives the scope bullet a colour token
- defines every colour token in the dark theme
- defines every colour token in the light theme
- colours the code with the palette of the site (dark theme)
- colours the code with the palette of the site (light theme)
- keeps every colour readable on the code background (dark theme)
- keeps every colour readable on the code background (light theme)

</details>

### `src/app/python/domain/__tests__/pythonSandbox.spec.ts` (3)

**Vérifie** : Les modules que le Python d'un cours ne peut pas importer, lus dans `config/python-sandbox.json`, et le code Python qui installe ce garde-fou.

**Simule** : aucune : réglages écrits dans le test.

<details><summary>Les tests</summary>

- reads the modules that the Python of a course may not import
- refuses a name that is not a module name, an empty list and unknown keys
- is Python that gives the course its own builtins, with an import that refuses the blocked modules

</details>

### `src/app/python/domain/__tests__/networkGuard.spec.ts` (4)

**Vérifie** : Le travailleur Python ne joint que le site lui-même : autres sites, sockets, événements serveur et autres travailleurs refusés.

**Simule** : faux `fetch` et faux `importScripts` (vi.fn).

<details><summary>Les tests</summary>

- accepts the addresses of the site itself, relative ones included
- refuses any other site, scheme or port
- lets the worker reach its own site only
- refuses requests to another site, sockets, server events and other workers

</details>

### `src/app/python/infrastructure/__tests__/pythonWorkerStart.spec.ts` (2)

**Vérifie** : Le travailleur Python démarré depuis une adresse blob, pour garder la politique de sécurité de la page.

**Simule** : faux `Worker` et faux `URL.createObjectURL` / `revokeObjectURL` (vi.stubGlobal).

<details><summary>Les tests</summary>

- is a module that imports the built worker by its full address
- starts a module worker from a blob address, so that it keeps the policy of the page

</details>

### `src/app/python/__tests__/pythonSandbox.pyodide.spec.ts` (11)

**Vérifie** : Dans un vrai Pyodide : le Python des cours importe encore ses modules, et les modules interdits sont refusés.

**Simule** : aucune : vrai Pyodide chargé dans le test.

<details><summary>Les tests</summary>

- still imports and uses the modules of the courses
- refuses « import js »
- refuses « from js import fetch »
- refuses « import pyodide.http »
- refuses « from pyodide.ffi import to_js »
- refuses « import micropip »
- refuses « import sys »
- refuses « import importlib »
- refuses « import builtins »
- refuses « **import**("js") »
- refuses « exec("import js") »

</details>

### `src/app/review/__tests__/savedData.spec.ts` (2)

**Vérifie** : Ce que « Mes données » affiche de la progression, des notes, des favoris et de la classe.

**Simule** : rien.

<details><summary>Les tests</summary>

- counts the courses, the marked exercises and the favorites, and names the year
- says when nothing is kept yet

</details>

### `src/app/header/__tests__/SiteName.spec.ts` (4)

**Vérifie** : Le nom du site dans l'en-tête, qui mène à l'accueil de Timmy.

**Simule** : le routeur.

<details><summary>Les tests</summary>

- writes the name of the site from config/site.json, not the author of the courses
- writes the first name light and the rest bold
- leads to Timmy's home page, out of the course site
- writes a single-word name all bold

</details>

## Règles du catalogue (domaine)

### `src/catalog/domain/__tests__/catalog.spec.ts` (9)

**Vérifie** : L'assemblage matière → chapitre → cours et leur tri.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- builds subject, chapter and course from one course
- derives a missing folder name from the folder, with a warning
- sorts subjects, chapters and courses by order, then name
- leaves drafts out of the catalog, silently
- places a course with matiere and chapitre, and names the folders it lands in
- leaves out a course at the root and passes on location warnings with the file
- series › groups the courses of a chapter with the same series, by level then order
- series › keeps a series used in two chapters as two series, with a warning
- gives a duplicate course id a -2 suffix, with a warning

</details>

### `src/catalog/domain/__tests__/course.spec.ts` (15)

**Vérifie** : La lecture de l'en-tête d'un cours (titre, niveau, tags, ordre, résumé…).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads every field of the contract
- keeps the school year of the course as written, for the reading levels
- keeps the tracks of a course shared by several tracks (filiere), in order
- reads the stable reference of a course (id) and keeps the id of its address
- has no tracks when the field is absent
- is a course with only a title
- is not a course without a title, and says so for the report
- marks a draft
- accepts a single tag written as text and removes repeated tags
- ignores wrong values with a warning on their line, and keeps the course
- warns about an unknown field, on its line
- reports level warnings on the line of the level and returns the extended scale
- passes on the front matter warnings
- counts lines the same way with Windows line endings
- keeps the careers a course declares itself (metiers), without a warning

</details>

### `src/catalog/domain/__tests__/courseReference.spec.ts` (5)

**Vérifie** : La recherche d'un cours par son ID, en entier ou en partie.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- finds one course by its whole reference, without minding case or spaces around
- finds the courses that share the parts asked, joined by dashes or spaces
- accepts an unfinished last part, so that typing narrows the list
- takes a single part only when one course alone has it
- finds nothing when the parts do not follow one another, or nothing is asked

</details>

### `src/catalog/domain/__tests__/credits.spec.ts` (3)

**Vérifie** : L'auteur et la licence lus dans index.md.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads the author and the licence of the courses
- reads nothing, without warning, when the fields are absent
- ignores a list given as author or licence, with a warning

</details>

### `src/catalog/domain/__tests__/displayName.spec.ts` (5)

**Vérifie** : Le nom affiché d'un dossier sans index.md (tirets → espaces, majuscule).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- capitalises a single word
- turns hyphens into spaces and capitalises only the first letter
- keeps digits and collapses repeated separators
- ignores leading and trailing separators
- returns an empty name for an empty slug

</details>

### `src/catalog/domain/__tests__/folderMetadata.spec.ts` (9)

**Vérifie** : Le index.md d'une matière ou d'un chapitre (nom, ordre, description).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads name, order and description
- returns empty metadata without warning when the folder has no index.md fields
- keeps a name written as a number as text
- ignores an order that is not a whole number, with a warning
- ignores a list where a text is expected, with a warning
- warns about an unknown field without refusing the rest
- accepts the levels field only in the root index.md
- accepts the school years field only in the root index.md
- accepts the author and licence fields only in the root index.md

</details>

### `src/catalog/domain/__tests__/frontMatter.spec.ts` (12)

**Vérifie** : L'analyse de l'en-tête YAML (texte, nombres, listes).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- returns no fields and the whole text as body when there is no front matter
- reads text, integer and flat list values
- keeps a value that only looks partly numeric as text
- reads an empty list and drops empty list items
- removes matching quotes around a value or a list item
- ignores comments and blank lines
- accepts CRLF line endings and a byte order mark
- warns about a line that is not "key: value" and skips it
- warns about an empty value and skips the key
- keeps the first value of a duplicated key and warns
- warns about an unclosed list and reads it as text
- treats an unclosed front matter as body and warns

</details>

### `src/catalog/domain/__tests__/levels.spec.ts` (13)

**Vérifie** : L'échelle des niveaux (débutant, intermédiaire…).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- keeps the declared order and gives each level an id and a rank
- returns an empty scale without warning when no levels are declared
- accepts a single level written as text
- ignores a number with a warning
- refuses a level name that is not a single word, since a dash separates a range
- refuses a level that repeats another one once accents and case are ignored
- finds a single level written in short form
- finds a level written with accents and capitals
- reads a range
- puts a reversed range back in order with a warning
- adds an unknown level at the end of the scale, never as an error
- returns no level without warning when the field is absent
- ignores a value it cannot read, with a warning

</details>

### `src/catalog/domain/__tests__/licenceUrl.spec.ts` (3)

**Vérifie** : Le lien vers le texte de la licence Creative Commons.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- links a Creative Commons licence to its French deed
- links CC0 to the public domain dedication
- gives no link for any other licence

</details>

### `src/catalog/domain/__tests__/location.spec.ts` (7)

**Vérifie** : La matière et le chapitre déduits du chemin du fichier.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- takes the subject and the chapter from the two folders of the path
- accepts Windows separators
- lets matiere and chapitre replace the folders, as slugs
- puts a course with one folder in a chapter named like its subject, with a warning
- keeps the first two folders of a deeper course, with a warning
- never places a course at the root of the content directory: an error
- does not warn about depth when matiere and chapitre place the course

</details>

### `src/catalog/domain/__tests__/ordering.spec.ts` (5)

**Vérifie** : Le tri par ordre puis par nom, à la française.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- sorts by ascending order first
- puts items without order after the ordered ones
- sorts by name, in French alphabetical order, when orders are equal or missing
- ignores case and compares numbers in names by value
- falls back on the id so that the result never depends on the input order

</details>

### `src/catalog/domain/__tests__/pageKind.spec.ts` (4)

**Vérifie** : Quelles pages sont des cours : pas les pages de parcours (mode d'emploi, progressions, ressources) ni les fiches Tips, qui n'ont pas « $ Les mots du cours ».

**Simule** : rien.

<details><summary>Les tests</summary>

- counts a page of a chapter of courses as a course
- does not count the pages of a path, like its directory of resources
- does not count the tip sheets
- keeps the subjects with a path page or with courses, not those with tips only

</details>

### `src/catalog/domain/__tests__/readingTime.spec.ts` (3)

**Vérifie** : Le temps de lecture (200 mots par minute, code deux fois plus lent).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads 200 words of text a minute
- reads code at half that pace, across every section
- never says less than one minute

</details>

### `src/catalog/domain/__tests__/solutionFold.spec.ts` (10)

**Vérifie** : La solution d'un exercice : quel paragraphe l'ouvre (`**Solution**`) et ce que dit le repli fermé (« 14 lignes repliées »).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- knows the two ways a course writes the label
- ignores the spaces around the label
- refuses any other text
- counts the written lines, not the blank ones
- gives zero for an empty solution
- says how many lines are folded
- writes one line in the singular
- reads hidden when no solution is open
- reads shown when every solution is open
- reads mixed when only some are open

</details>

### `src/catalog/domain/__tests__/structureGuide.spec.ts` (3)

**Vérifie** : Le document sur l'ordre et la structure d'un cours (dépôt Cours) cite chaque élément que le rendu connaît.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- is the document that describes the order and structure of a course
- finds nothing missing when the guide cites every element
- lists each element the guide no longer cites, once and in order

</details>

### `src/catalog/domain/__tests__/slug.spec.ts` (3)

**Vérifie** : Les adresses (minuscules, sans accents, tirets).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- lowercases and removes accents
- joins words with a single dash and trims dashes
- returns an empty text when nothing is left

</details>

### `src/catalog/domain/__tests__/coursePlan.spec.ts` (3)

**Vérifie** : Le plan coloré de la page « Cours » : la place de chaque matière selon son nombre de cours.

**Simule** : rien.

<details><summary>Les tests</summary>

- gives each subject an area proportional to its courses
- leaves every name enough room
- leaves out a subject without course, and draws nothing without any

</details>

### `src/catalog/domain/__tests__/tocLayout.spec.ts` (2)

**Vérifie** : La place du sommaire d'un cours, à côté du texte ou dedans, selon la largeur de la page.

**Simule** : rien.

<details><summary>Les tests</summary>

- on a screen of %i px with the menu open: %s
- takes the room of the menu once closed

</details>

## Cas d'utilisation du catalogue

### `src/catalog/application/__tests__/browseCatalog.spec.ts` (2)

**Vérifie** : La lecture du catalogue et le refus d'un catalogue d'une autre version.

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- gives the catalog
- answers unsupported-format for a catalog of another schema version

</details>

### `src/catalog/application/__tests__/buildContent.spec.ts` (19)

**Vérifie** : La construction du contenu publié (catalog.json et un fichier par cours) à partir du dépôt Cours.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- writes catalog.json and one file per course, named after the course id
- dates each course by the last change of its file, when the source knows it
- gives every warning its file, from reading, assembling and rendering
- writes the search index of the published courses, in catalog order, without drafts
- ignores readme.md and files that are not Markdown
- copies each image once to the media folder of its chapter and rewrites it
- reports two different images published under the same name, and keeps the first
- rewrites links to other courses with their id, and reports links to unknown files
- uses the id given by the catalog when two courses share a name
- checks a draft but neither writes it nor copies its images nor links to it
- leaves a course at the root out of the site and does not render it
- writes the publication: the commit of the site and each course with its date
- writes the reading guide: years, prerequisites of each course and glossary
- writes the career guide from metiers.md, and reports a link to no course
- adds a new course to the careers of its header, and lists the tips and memos
- never publishes prompts.md, the register of the prompts of the courses repository
- gives the renderer the official texts of the registry, to link them
- links no official text when the content directory has no registry
- shows each published course to the other indexes, then writes their file

</details>

### `src/catalog/application/__tests__/buildReport.spec.ts` (4)

**Vérifie** : Le rapport en français des erreurs et avertissements de la construction.

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- counts courses, errors and warnings, and sorts problems by file then line
- groups the problems by file, in French, with the total
- says so when everything is clean, with French singular for 0 and 1
- leaves out the parentheses when a problem has no detail

</details>

### `src/catalog/application/__tests__/contentDocuments.spec.ts` (9)

**Vérifie** : Les fichiers JSON écrits pour le site (catalogue, auteur, licence, nom du site).

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- writes the catalog without bodies, with null for what is absent
- writes the school years, and the one of each course when it is one of them
- writes the author and the licence of the courses
- writes the name and the description of the site
- survives a JSON round trip unchanged
- holds the rendered page of one course
- has no date when the history of the file is unknown
- is relative to the content root, under courses/
- holds the text of every section of the published courses, by course id

</details>

### `src/catalog/application/__tests__/contentPaths.spec.ts` (13)

**Vérifie** : Le chemin des images des cours (../, espaces %20, images externes).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- maps an image next to the course to the media folder of its chapter
- follows ../ and decodes spaces written as %20
- leaves external, absolute and data images alone
- places a course of another location in its own chapter folder
- turns a relative link to another course into the route of that course
- keeps the anchor
- reports a link to a course that does not exist
- ignores external links, anchors and links to other files
- gives the id of the course a relative link leads to, without its anchor
- gives nothing for an absolute link, an image or an unknown course
- leads to the list of the courses of a subject
- leads to the chapter, on the page of its subject
- uses the same anchor as the title of the chapter on that page

</details>

### `src/catalog/application/__tests__/sidebarSections.spec.ts` (10)

**Vérifie** : Ce que montre le menu : le niveau à un endroit du catalogue, l'endroit de la page lue, les fiches tips.

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- gathers the tip sheets of every subject that has some, in subject order
- is empty when no subject has tip sheets
- counts every sheet
- is the list of the subjects at the top
- is the chapters of a subject, then the courses of a chapter with the chapter after it
- has no chapter after the last one
- goes up one level when the catalog no longer has the place
- is the chapter of the course being read
- is the subject on the page of a subject
- is none on a page outside the subjects or for an unknown course

</details>

### `src/catalog/application/__tests__/filterCatalog.spec.ts` (7)

**Vérifie** : Le filtre du menu : titre, étiquettes, chapitre, matière, sans accents, ou ID du cours.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- counts the courses of a subject, all chapters together
- keeps everything when the filter is empty or blank
- keeps the courses whose title matches, without minding case or accents
- keeps a whole chapter or subject when its name matches
- finds a course by one of its tags
- finds a course by its reference, in full or in part
- needs every word of the filter, in any order

</details>

### `src/catalog/application/__tests__/gradeCourses.spec.ts` (6)

**Vérifie** : Les cours d'une classe : classes proposées, cours gardés, classe de l'adresse ou du visiteur.

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- offers the years that have courses, easiest first, with their number
- offers nothing with a catalog built before the years
- keeps the courses of the year, without the chapters and subjects left empty
- follows the address before the choice of the visitor
- shows every course for an unknown year, or a year without course
- names the list of a year

</details>

### `src/catalog/application/__tests__/neighbours.spec.ts` (3)

**Vérifie** : Les liens « cours précédent / suivant ».

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- gives the previous and next courses of the chapter, then the others in chapter order
- has no previous course for the first one and no next course for the last one
- has nothing for the only course of a chapter

</details>

### `src/catalog/application/__tests__/openCourse.spec.ts` (8)

**Vérifie** : L'ouverture d'un cours : recherche dans le catalogue, chargement, noms des niveaux.

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- finds the course in the catalog, then loads its content from its contentPath
- names the levels of the course from the level scale of the catalog
- keeps the id of a level missing from the scale, rather than hiding it
- offers the versions of the course, each with its level names
- answers not-found for an id missing from the catalog, without loading anything
- answers unsupported-format when the catalog has another schema version
- answers unsupported-format when the course file has another schema version
- lets a loading failure through, for the page to show an error

</details>

### `src/catalog/application/__tests__/pageMetadata.spec.ts` (24)

**Vérifie** : Les titres et descriptions des pages pour les moteurs de recherche et le partage.

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- describes the courses of a school year
- describes a course by its title and summary
- describes a subject by its name and description
- leaves out the description of a subject that has none
- names the home page after the site
- describes the home page by the description of the site
- presents « Projet industriel » with its own words and its own image
- shares the words written for the preview, and describes the page to search engines
- keeps the search page and the error page out of search engines
- titles the legal notice, kept out of search engines
- titles the « Réviser » page, kept out of search engines
- describes « S'entraîner », listed by search engines
- writes the title, description, canonical address and Open Graph tags
- asks search engines not to index a page kept out
- reserves every page from text and data mining, also without the address of the site
- writes no address without the address of the site
- escapes the text written from the courses
- replaces the title of the page with the tags
- fails on a page without a title, rather than publishing it bare
- reads the name of the site from the title of the page
- reads the language of the page
- leaves a short description as it is
- keeps the first whole sentences that fit
- cuts between two words when no sentence ends in time

</details>

### `src/catalog/application/__tests__/searchCourses.spec.ts` (14)

**Vérifie** : La recherche : un résultat par cours, extrait autour du mot, filtres.

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- indexes every section with the title and tags of its course
- gives one result per course, at its best section, with an excerpt around the word
- takes the excerpt from the text, never from the code
- takes the summary of the course as excerpt when the section has only code
- starts the excerpt at the beginning of the section when no matched word is found in it
- puts the course asked by its reference first, as a whole, then the courses of the text
- answers nothing for an empty query, without loading the index
- loads the index once for every search
- answers unsupported-format for an index written in another format
- keeps the courses found within the filters chosen
- keeps the courses whose level range holds the level chosen
- lists every course of the filters, with its summary, when no words are asked
- offers the subjects, the chapters, the tags in alphabetical order and the levels
- offers the school years that have courses

</details>

### `src/catalog/application/__tests__/readableBody.spec.ts` (11)

**Vérifie** : Le texte et les liens écrits dans chaque page pour les moteurs de recherche.

**Simule** : catalogue fabriqué, données écrites dans le test.

<details><summary>Les tests</summary>

- writes the title, the headings and the text of a course
- links a course to its subject, the courses it cites and its chapter
- lists every course of a subject under its chapter
- lists the courses of a school year only
- lists the paths of each subject that has some
- says what a page made outside the catalog is about
- lists the subjects on the home page
- leaves the pages kept out of search engines empty
- names each linked course once, without its anchor
- fills the element the application mounts on
- refuses a page without that element

</details>

### `src/catalog/application/__tests__/sitemap.spec.ts` (4)

**Vérifie** : Le plan du site pour Google (sitemap.xml).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- lists the address of every indexed page
- leaves out the pages kept out of search engines
- dates the pages whose last change is known, and no other
- escapes the characters XML reserves

</details>

### `src/catalog/application/__tests__/staticPages.spec.ts` (8)

**Vérifie** : Les pages pré-générées (une par cours, par matière, recherche).

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- gives one page per course, named after its address
- gives one page per subject, even without a course
- gives the search page, opened by a shared search address
- says which course or subject each page shows
- gives the home page and the page shown for an unknown address
- gives one page per school year that has courses
- gives no « Métiers » page when the admin switched it off
- gives only the pages of the site itself for an empty catalog

</details>

### `src/catalog/application/__tests__/structuredData.spec.ts` (10)

**Vérifie** : Les données structurées JSON-LD (ressource pédagogique) pour Google.

**Simule** : catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- gives the breadcrumb of the courses of a school year
- describes a course as a learning resource, with its place in the site
- leaves out what a course does not say
- leaves out the author and the licence the site does not give
- places a subject in the site
- describes the site on the home page
- gives nothing for the search page and the error page
- writes the data in one JSON-LD block
- writes nothing without data
- cannot be closed early by a text of the courses

</details>

### `src/catalog/application/__tests__/versions.spec.ts` (5)

**Vérifie** : Les versions d'un même cours à plusieurs niveaux.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- gives the courses of the chapter in the same series, easiest level first
- keeps the chapter order between versions of the same level, and puts unknown levels last
- gives nothing for a course outside any series
- gives nothing for the only course of its series
- gives nothing for a course missing from the chapter

</details>

## Rendu Markdown, réseau et moteur de recherche

### `src/catalog/infrastructure/build/__tests__/markdownItEasyRead.spec.ts` (7)

**Vérifie** : Les blocs « ::: facile » (texte facile à lire, une phrase par ligne).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- turns a ::: facile block into a closed details element in French
- keeps one sentence per line, as the easy-to-read guides ask
- leaves the line breaks of the rest of the course as they are
- renders the formulas and lists written inside the block
- keeps the easy text in the search index
- leaves an unclosed block as plain text
- does not change the step-by-step demonstrations

</details>

### `src/catalog/infrastructure/build/__tests__/markdownItMath.spec.ts` (8)

**Vérifie** : Les formules KaTeX ($…$ et $$…$$), sommes d'argent laissées en texte.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- renders $…$ as a formula in the text, with MathML for screen readers
- leaves amounts of money and escaped dollars as text
- renders $$ … $$ on its own lines as a formula block that keeps its source
- accepts $$ … $$ on one line and a ```math fence
- writes no style attribute, which the security policy of the site would block
- shows a formula KaTeX cannot read as its source, with a warning on its line
- searches the source of a formula block like code
- moves every style attribute to data-style

</details>

### `src/catalog/infrastructure/build/__tests__/renderedElements.spec.ts` (1)

**Vérifie** : La liste des éléments d'un cours que le rendu lit (blocs, marqueurs, champs d'en-tête), contrôlée contre le document de structure du dépôt Cours.

**Simule** : aucune : constantes du rendu.

<details><summary>Les tests</summary>

- names every block, fence, marker and field the renderer reads

</details>

### `src/catalog/infrastructure/build/__tests__/markdownItCalculation.spec.ts` (10)

**Vérifie** : Le détail des calculs (`:::: calcul` … `::::`) : une étape par puce, marquée de son niveau `[1]` à `[4]`.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- turns a :::: calcul block into a group of steps marked with their detail level
- takes the level out of the text of the step
- renders the formulas of the steps
- leaves no empty paragraph when a step is only a formula
- names the group « Calcul » when the block has no title
- escapes the title
- marks only the steps, not the items of a list inside a step
- can sit inside a demonstration, which ends after it
- leaves an unclosed block as plain text
- keeps the words of every step in the search index

</details>

### `src/catalog/infrastructure/build/__tests__/markdownItDemonstration.spec.ts` (7)

**Vérifie** : Les démonstrations pas à pas repliables (`::: demonstration` … `:::`).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- turns a ::: demonstration block into a closed details element
- uses the words written after the keyword as the summary
- escapes the summary
- renders the formulas written inside the block
- keeps the text of the block in the search index
- leaves an unclosed block as plain text
- ignores another keyword

</details>

### `src/catalog/infrastructure/build/__tests__/markdownItSolution.spec.ts` (12)

**Vérifie** : Les solutions des exercices repliées comme du code dans un éditeur (`**Solution**` jusqu'au titre suivant).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- folds the solution of an exercise, up to the next heading
- accepts the label written with a full stop
- says in the summary how many lines are folded
- keeps a demonstration and the formulas inside the solution
- ends with the block that holds it
- starts a new fold at the next solution
- leaves a label with nothing after it as it is
- leaves the word inside a sentence alone
- keeps the words of the solution in the search index
- puts one « solutions : masquées / visibles » choice under the section of the exercises
- puts the choice under the heading of a solution without exercise heading
- adds no choice to a course without solution

</details>

### `src/catalog/infrastructure/build/__tests__/diagramLinkFiles.spec.ts` (1)

**Vérifie** : Les liens des cases de schéma écrits dans les pages publiées, à la place de leur marque.

**Simule** : dossier temporaire sur le disque.

<details><summary>Les tests</summary>

- fills the pages that hold a mark, in every folder, and leaves the others untouched

</details>

### `src/catalog/infrastructure/build/__tests__/diagramLinkLayer.spec.ts` (5)

**Vérifie** : Les cases cliquables d'un schéma Mermaid : lignes `click`, calque de liens posé sur l'image.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads the « click » lines of a diagram: which box leads where
- draws the diagram without its « click » lines
- lays one link over each box, in the units of the drawing, named after the box
- skips a link whose box is not in the drawing, and escapes the texts
- puts each layer in place of its mark in a written page, and drops the marks left over

</details>

### `src/catalog/infrastructure/build/__tests__/markdownItMermaid.spec.ts` (5)

**Vérifie** : Les schémas Mermaid dessinés à la publication, une image par thème.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- turns a ```mermaid block into a figure with one image per theme and its source
- makes the boxes of a diagram clickable: links resolved like the text, a mark where they go
- keeps the same files for the same diagram
- reads out the title and the description written in the diagram, else « Schéma »
- draws in the colours of each theme, with labels an image can show

</details>

### `src/catalog/infrastructure/build/__tests__/markdownItRenderer.spec.ts` (21)

**Vérifie** : Le rendu Markdown → HTML (titres décalés, HTML brut échappé, tableaux, code).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- renders plain Markdown to HTML
- escapes raw HTML instead of rendering it
- shifts headings one level down, so the course title stays the only h1
- numbers the headings and puts the number in the heading and in the table of contents
- builds readable anchors without accents or punctuation
- makes anchors unique within the page
- never reuses an anchor, even when a heading looks like a numbered duplicate
- uses the plain text of a heading that contains inline code
- warns about a skipped heading level and renders it one level below its parent
- wraps tables so that they can scroll horizontally on small screens
- code blocks › highlights a known language at build time, with the language as a class
- code blocks › escapes and keeps a language unknown to the highlighter without colouring it
- code blocks › marks a "run" block as runnable, for the future in-browser execution
- code blocks › renders a block without language as plain text
- images and links › rewrites a local image and lists it with its line
- images and links › leaves an external image as it is and does not list it
- images and links › warns about an image without alternative text
- images and links › rewrites a link to another course and warns about a link to a missing one
- images and links › lists no images and changes no links without a context
- gives the plain text of each section apart from its code, for the search index
- gives no section before the first heading when the course starts with one

</details>

### `src/catalog/infrastructure/http/__tests__/httpContentRepository.spec.ts` (9)

**Vérifie** : Le chargement du contenu sur le réseau (cache: no-cache, catalogue chargé une fois).

**Simule** : faux `fetch` (réponses HTTP fabriquées) ; réponses `Response` fabriquées.

<details><summary>Les tests</summary>

- asks the server whether the content changed at each page load, not the browser cache
- reads catalog.json under the content URL of the site
- loads the catalog only once
- reads a course from its contentPath, relative to catalog.json
- fails with the URL and the HTTP status when a file is missing
- tries the catalog again after a failure
- reads the search index next to the catalog, once
- reads the reading guide next to the catalog, once, and again after a failure
- loads the career guide once, and again after a failure

</details>

### `src/catalog/infrastructure/search/__tests__/miniSearchTextSearch.spec.ts` (8)

**Vérifie** : Le moteur MiniSearch : accents, début de mot, petite faute de frappe.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- finds a section by a word of its text, ignoring accents and case
- finds a word from its first letters
- forgives a small typo
- finds a section by a tag of its course
- ranks a match in the course title above a match in the text
- finds every word asked, not any of them
- finds a section by a word of its code, below a match in the text
- finds nothing for an empty query

</details>

## Pages et composants affichés

### `src/catalog/ui/__tests__/CatalogSidebar.spec.ts` (16)

**Vérifie** : Le menu de gauche, un niveau à la fois : matières, chapitres, cours ; filtre, tips, favoris, reprise au dernier endroit choisi.

**Simule** : routeur en mémoire ; composant monté dans jsdom (@vue/test-utils) ; lit les vrais fichiers sources ou CSS ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- shows only the subjects at first, with their number of courses
- goes down one level at a time: subject, chapter, courses
- goes back to the subjects, the focus on the one it leaves
- opens on the chapter of the course being read, this course marked
- opens on the chapters of a subject on its page, its name marked
- lists the other chapters under the name of the current one
- leads to the next chapter, none after the last
- opens again on the last place chosen, unless a course is being read
- shows a title up to its « : », the whole one in the tooltip and for screen readers
- filters the courses of every subject as the visitor types
- says when the catalog cannot be loaded, and tries again on demand
- asks to reload when the site was updated
- ends with the other pages of the site
- shows the tip sheets of every subject together, folded until opened
- leaves out the tip sheets when there are none
- marks each course read or started, in words for screen readers

</details>

### `src/catalog/ui/__tests__/CoursePage.spec.ts` (50)

**Vérifie** : La page de cours : chargement, sommaire, temps de lecture, barre « $ réviser », erreurs.

**Simule** : faux `matchMedia` (largeur d'écran, animation réduite) ; faux `scrollTo` (vi.stubGlobal) ; espion sur `HTMLElement.prototype.clientWidth` ; espion sur `HTMLElement.prototype.scrollWidth` ; espion sur `article.getBoundingClientRect` ; espion sur `window.print` ; routeur en mémoire ; composant monté dans jsdom (@vue/test-utils) ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- says the course is loading, until it arrives
- shows the place, the title, the summary, the table of contents and the course
- follows the size of the course once it has arrived, to fit its formulas when the window narrows
- shows the reading time and the date of the last change, when the build gave them
- shows the reference of the course, when it has one
- shows neither for a course built before them
- is folded under « Sommaire »
- stays above the text of a course that names no « Programme officiel »
- goes in the text under the « Programme officiel », once, whatever course comes next
- shows the levels and the tags of the course under its title
- links each tag to the courses that have it (V18)
- names a single level once
- says who made the site in the head of the course
- shows no level and no tags for a course that has none
- highlights in the table of contents the section being read
- places the reading line below the fixed header
- lets the visitor switch to another version of the course
- offers no version choice for a course outside any series
- names the browser tab after the course, and gives the name back on leaving
- loads the images from the content folder of the site
- opens a linked course inside the site, without reloading it
- lets the keyboard scroll a code block too wide for the page
- lands on the section named in the address
- lets the browser open a linked course in a new tab when asked
- ends with links to the neighbouring courses of the chapter
- has no such section when the course is alone in its chapter
- says when the course does not exist
- shows the golden rosette of the page not found, with the way back
- asks to reload when the content has a newer format
- says when the course could not be loaded, and tries again on demand
- loads the new course when the id changes
- offers a button to go back to the top while the reader scrolls up, a screen down
- marks the course read by hand, or takes it back, and keeps it in the browser
- prints the course, or saves it as PDF, from the sheet of the course
- has no print button when the site is published with printing off
- offers to listen to the course and to each easy-to-read box
- offers nothing to listen to when the site is published with reading aloud off
- records how far down the text the reader is
- reads the course at its own level until the visitor picks a year
- offers to check the bases only for a course that says what to read before it
- ends the course with the cloud of its words defined by a standard
- keeps the cloud for real courses: none on a page of a path, like its resources
- offers no reading level for a course without an easier year
- for an earlier year: explains the new words, folds the deep sections, shows the path
- times the course and its path at the pace of the chosen year, time to think included
- offers no list for a course without calculation
- shows the detailed calculations until the visitor chooses
- sets every calculation from the list, and keeps the choice in the browser
- gives each calculation its « − détail » and « + détail » buttons
- names the list apart from the reading level

</details>

### `src/catalog/ui/__tests__/CoursePage.style.spec.ts` (9)

**Vérifie** : Le style de la page de cours (« $ cd », « ## » violet, largeur sans menu).

**Simule** : lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- writes the path like a terminal, in the colour of the subject, « ~/ » kept from screen readers
- takes the 17rem of a hidden side bar for its text
- keeps the back-to-top button in view at the bottom right of the text column
- breaks a long address or bit of code in the text rather than widen the page
- shows the table of contents without underlined links, on every screen
- writes the tags as #tags, in cyan
- lifts the code blocks off the page with rounded corners and a glow
- wraps long lines inside the code blocks instead of letting them run out of the frame
- packs the buttons of a block at the right end of a row of their own, never over the content

</details>

### `src/catalog/ui/__tests__/SubjectPath.spec.ts` (3)

**Vérifie** : La liste des cours d'une matière dans l'ordre, sous ses pages Parcours : chapitres, classes, sans parcours ni tips.

**Simule** : faux guide de lecture ; composant monté dans jsdom (@vue/test-utils).

<details><summary>Les tests</summary>

- lists every course in reading order, chapter after chapter, without paths nor tips
- shows the school year of a course when it is known
- shows nothing for a subject without course

</details>

### `src/catalog/ui/__tests__/CourseTools.spec.ts` (5)

**Vérifie** : La ligne d'outils sous la phrase d'introduction d'un cours et la fiche ouverte par « ⋯ ».

**Simule** : composant monté dans jsdom (@vue/test-utils).

<details><summary>Les tests</summary>

- says on one line the year, the reading time and how far the course is read
- names its buttons, written as signs, for screen readers
- unfolds the sheet of the course with « ⋯ », and folds it back
- leaves out what the course does not have
- folds the sheet on screen only: a printed course keeps its date and reference

</details>

### `src/catalog/ui/__tests__/visitorGrade.spec.ts` (3)

**Vérifie** : La classe du visiteur gardée dans le navigateur, à part de « Lire au niveau ».

**Simule** : stockage du navigateur en mémoire.

<details><summary>Les tests</summary>

- keeps the year chosen, apart from the year of « Lire au niveau »
- forgets it when the visitor goes back to every year
- does without a storage that refuses

</details>

### `src/catalog/ui/__tests__/SearchPage.spec.ts` (11)

**Vérifie** : La page de recherche : mots et filtres dans l'adresse, résultats.

**Simule** : routeur en mémoire ; composant monté dans jsdom (@vue/test-utils) ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- searches the words of the address and lists each course found at its section
- links to the top of the course when the text found is before its first section
- puts the words searched in the address
- says when no course matches
- shows neither results nor message before any search
- puts the cursor in the field when the page opens before any search
- leaves the cursor alone when the page opens on a search, to read the results
- says when the search cannot be loaded, and tries again on demand
- offers the filters of the catalog, set from the address
- puts the filter chosen in the address at once
- forgets the chapter of another subject when the subject changes

</details>

### `src/catalog/ui/__tests__/SiteAuthor.spec.ts` (5)

**Vérifie** : Le nom de l'auteur au milieu de l'en-tête.

**Simule** : routeur en mémoire ; composant monté dans jsdom (@vue/test-utils) ; lit les vrais fichiers sources ou CSS ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- writes the author of the courses, the first name light and the rest bold
- leads to Timmy's home page, out of the course site
- writes a single-word name all bold
- shows nothing when the courses name no author
- shows on wide screens only, in spaced capitals with the aurora gradient

</details>

### `src/catalog/ui/__tests__/SiteFooter.spec.ts` (7)

**Vérifie** : Le pied de page « Plan du site », auteur et licence.

**Simule** : routeur en mémoire ; composant monté dans jsdom (@vue/test-utils) ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- lists the subjects with their number of courses, every page of the site and the sources
- credits the author, then the licence and the year of the publication
- names only the licence when no author is given
- gives no licence link for a licence it does not know
- leaves out the credits without author nor licence, even from a catalog written before them
- still offers the pages and the sources when the catalog cannot be loaded
- says who made the site, even without the catalog

</details>

### `src/catalog/ui/__tests__/demonstrations.spec.ts` (1)

**Vérifie** : Les démonstrations pas à pas s'ouvrent toutes avant l'impression.

**Simule** : une page (DOM de test).

<details><summary>Les tests</summary>

- opens every step-by-step demonstration, so paper shows them all

</details>

### `src/catalog/ui/__tests__/solutions.spec.ts` (4)

**Vérifie** : Les solutions des exercices s'ouvrent toutes avant l'impression, et le choix « solutions : masquées / visibles » les replie ou les ouvre toutes.

**Simule** : une page (DOM de test).

<details><summary>Les tests</summary>

- opens every folded solution, for printing
- opens every solution with « visibles », and folds them with « masquées »
- presses neither button when only some solutions are open
- binds a page only once

</details>

### `src/catalog/ui/__tests__/tocPlace.spec.ts` (3)

**Vérifie** : La place du sommaire dans le texte, sous l'encadré « Programme officiel ».

**Simule** : page fabriquée dans jsdom.

<details><summary>Les tests</summary>

- is just under the box of the « Programme officiel »
- is made once, however often the page is laid out again
- does not exist for a course that names no official programme in its opening

</details>

### `src/catalog/ui/__tests__/copyableCode.spec.ts` (4)

**Vérifie** : Le bouton « Copier » des blocs de code.

**Simule** : horloge simulée (vi.useFakeTimers).

<details><summary>Les tests</summary>

- adds a « Copier » button in the frame of each code block, named after its place
- adds the buttons only once, however often it is called
- copies the text of its block, says so, then shows « Copier » again
- says when the copy failed

</details>

### `src/catalog/ui/__tests__/courseHtml.spec.ts` (6)

**Vérifie** : Les liens et images du HTML d'un cours réécrits pour le site.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- points the images of the course to the content folder of the site
- leaves external and absolute images alone
- puts the base of the site in front of links to other courses
- leaves other links alone
- gives the route of a link to a course, without the base of the site
- answers undefined for any other link

</details>

### `src/catalog/ui/__tests__/currentSection.spec.ts` (4)

**Vérifie** : La section en cours de lecture (surlignée dans le sommaire).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- is the last section whose heading has gone past the reading line
- is the next section as soon as its heading reaches the reading line
- is the first section before any heading reaches the reading line
- is nothing for a course without sections

</details>

### `src/catalog/ui/__tests__/diagramCards.spec.ts` (6)

**Vérifie** : Les cartes des schémas Mermaid : « Agrandir », « Code ».

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- adds « ◇ schéma », « Agrandir » and « Code » once
- shows and hides the source, with its « Copier » button
- shows the diagram large in a dialog, gone once closed
- shows the source when the image is missing
- adds « Agrandir » to the drawings of a course, not to diagrams or links
- opens a drawing with a tap on it, laid along the height when it is wide

</details>

### `src/catalog/ui/__tests__/diagramTaps.spec.ts` (5)

**Vérifie** : Sur écran tactile, une case de schéma ouvre son cours sur un appui court, pas quand le doigt fait défiler la page.

**Simule** : événements de pointeur créés dans jsdom.

<details><summary>Les tests</summary>

- opens the course on a short tap
- opens nothing when the finger was put on a box to scroll the page
- opens nothing when the finger stays long on a box
- opens nothing when the browser takes the touch over for a scroll
- leaves the mouse alone: a click opens the course

</details>

### `src/catalog/ui/__tests__/gradeEntry.spec.ts` (4)

**Vérifie** : L'entrée par classe (C1 à C5) : la page Cours et la recherche suivent la classe choisie.

**Simule** : routeur en mémoire ; composant monté dans jsdom (@vue/test-utils) ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- starts a search from the year of the visitor
- offers every year when nothing is found in one
- stays on every year once asked, even with no word left
- follows a shared search as it is, without the year of the visitor

</details>

### `src/catalog/ui/__tests__/headingLinks.spec.ts` (6)

**Vérifie** : Le maillon de copie du lien d'une section, collé au dernier mot.

**Simule** : horloge simulée (vi.useFakeTimers).

<details><summary>Les tests</summary>

- is the page being read, with the anchor of the section
- adds a chain-link button after the text of each h2 and h3 that has an anchor
- keeps the button with the last word of the title, so it never goes alone to the next line
- adds the buttons only once, however often it is called
- copies the address of its section, says so, then goes back to the chain
- says when the copy failed

</details>

### `src/catalog/ui/__tests__/mathBlocks.spec.ts` (8)

**Vérifie** : Les blocs de formules et leur bouton « Copier LaTeX » ; les formules du texte trop larges pour leur ligne, qui défilent dans leur propre cadre sur smartphone.

**Simule** : horloge simulée (vi.useFakeTimers), largeurs mesurées (getBoundingClientRect), arrivée des polices (EventTarget).

<details><summary>Les tests</summary>

- gives each box the size the build wrote in data-style
- adds one « Copier LaTeX » button per formula block, only once
- copies the LaTeX source of its block, says so, then reads « Copier LaTeX » again
- lets a formula of the text wider than its line scroll in its own frame, so the page stays still
- leaves in the line a formula that fits, even one that was too wide before
- leaves the formula blocks alone: their frame scrolls already
- measures the formulas again once the maths fonts have arrived, which widens them
- does nothing in a browser without font events

</details>

### `src/catalog/ui/__tests__/pageTitle.spec.ts` (2)

**Vérifie** : Le titre de l'onglet.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- follows the page title with the name of the site
- reads the name of the site from a pre-generated page, whose title is already the page’s

</details>

### `src/catalog/ui/__tests__/pages.style.spec.ts` (5)

**Vérifie** : Le style commun des pages (titre en dégradé lisible, verre dépoli).

**Simule** : lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- gives each subject its own colour, on which the background colour reads well
- keeps the code font for code and for the path of a course, out of the small labels
- leaves room for the entries at the bottom of small screens only
- floats the cards on frosted glass, with an accent glow under the pointer
- lights the search field up when it has the focus, and shows each result as a card

</details>

### `src/catalog/ui/__tests__/runnableCode.spec.ts` (3)

**Vérifie** : Le bouton « Exécuter » des blocs Python.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- adds « Exécuter » to the Python blocks marked to run only, once
- runs the code of the block and shows what it printed under it
- shows an error, a stopped program or a missing Python in the colour of errors

</details>

### `src/catalog/ui/__tests__/scrollableCode.spec.ts` (3)

**Vérifie** : Les blocs de code et tableaux trop larges atteignables au clavier.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- lets the keyboard reach a code block wider than its box, so its arrows scroll it
- leaves out of the tab order a code block that fits, even one that used to overflow
- lets the keyboard reach a table wider than the screen, and only that one

</details>

### `src/catalog/ui/__tests__/searchAddress.spec.ts` (4)

**Vérifie** : Les mots et filtres de recherche écrits dans l'adresse.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- writes the words and the filters chosen in the address, in French
- leaves out the empty words and the filters not chosen
- reads the words and the filters of the address
- ignores the parameters given twice or empty

</details>

## Niveaux de lecture (classe, glossaire, chemin, approfondissements)

### `src/reading/application/__tests__/readingGuide.spec.ts` (10)

**Vérifie** : Le fichier reading.json du niveau de lecture : classes, cours avec classe, prérequis et durée, glossaire.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- gives the years, each course with the rank of its year, and the glossary
- reports a course whose year is not in the scale, and keeps it without year
- times every course at the pace of the reader, with the time to think
- keeps the time of each course at its own year when the reader has none
- offers easier years only for a course with a year after the first one
- lists the year of the course and the two years before it, easiest first
- keeps a year chosen among them
- reads at the easiest year offered for a reader of an easier year
- reads at the year of the course for a reader of a later year
- offers nothing for a course without a year

</details>

### `src/reading/domain/__tests__/calculationDetail.spec.ts` (6)

**Vérifie** : Les 4 niveaux de détail des calculs, du résultat seul à toutes les étapes, et l'étape montrée ou cachée.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- goes from the result alone to every step, in that order
- shows the detailed calculations until the reader chooses
- shows a step whose level is at most the chosen one
- always shows a step without level
- adds or removes one level, within the scale
- reads a level written in a page or kept in the browser, known levels only

</details>

### `src/reading/domain/__tests__/glossary.spec.ts` (8)

**Vérifie** : La lecture du glossaire commun (glossaire.md) : formes, classe où le mot est appris, définition par classe, erreurs signalées.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads each entry: its words, its year and its definitions by year
- keeps only a secure web address as the link to the standard
- keeps definitions in the order of the years, whatever the order written
- skips an entry without year or without definition, with a warning on its line
- warns about an unknown year, an unknown line and a term written twice
- explains a notion only to a reader in a year before the one where it is learned
- gives the definition written for the latest year the reader has reached
- falls back on the simplest definition for a reader before all of them

</details>

### `src/reading/domain/__tests__/grades.spec.ts` (11)

**Vérifie** : L'échelle des classes (3ème → BAC+3) lue dans index.md, sans doublon, comparée sans accents ; les classes proposées pour lire un cours (sa classe et les deux d'avant).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads the declared school years in order, easiest first
- gives an empty scale when nothing is declared
- warns about a number and about a duplicate year
- finds a year whatever its accents and capitals
- finds nothing for an unknown year
- offers the year of the course and the two years before it, no later one
- stops at the first year of the scale
- offers nothing for a course outside the scale
- keeps a year of the range
- reads an easier year at the easiest year offered
- reads a later year, or no year, at the year of the course

</details>

### `src/reading/domain/__tests__/prerequisites.spec.ts` (3)

**Vérifie** : Les cours prérequis lus dans la ligne « Vient de » d'un cours.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads the links after « Vient de », up to the next bold label
- reads a list that ends the line, and links with a section anchor
- finds nothing in a course without « Vient de »

</details>

### `src/reading/domain/__tests__/readingPath.spec.ts` (4)

**Vérifie** : Le chemin de prérequis entre la classe du lecteur et celle du cours, avec sa durée.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- lists every earlier course from the year of the reader, easiest first, with the time
- starts at the year of the reader: a course of an earlier year is known
- is empty for a reader at the year of the course or above, or a course without year
- never loops on prerequisites that lead back to the course

</details>

### `src/reading/domain/__tests__/readingSpeed.spec.ts` (4)

**Vérifie** : Le temps de lecture à une classe : vitesse de la classe, marge de réflexion.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads at the pace written for the school year, whatever its spelling
- reads at the default pace without a year, or for a year without a pace
- adds the time to think to the time to read
- never says less than one minute

</details>

### `src/reading/domain/__tests__/wordCloud.spec.ts` (6)

**Vérifie** : —

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- goes from the smallest size for the rarest word to the largest for the most frequent
- places every word once, the most frequent in the middle and the largest
- never lets two words overlap
- keeps the words inside the width and the height it gives
- draws the same cloud each time
- gives an empty cloud for no word

</details>

### `src/reading/ui/__tests__/ReadingLevel.spec.ts` (5)

**Vérifie** : Le menu « Lire au niveau » d'un cours ne propose que sa classe et les deux classes d'avant.

**Simule** : composant monté dans jsdom (@vue/test-utils), lien du routeur remplacé par un bouchon.

<details><summary>Les tests</summary>

- lists only the year of the course and the two years before it
- sets the year of the course apart in the open list, its name alone in the closed one
- stops at the first year of the scale
- shows the easiest year offered to a reader of an easier year
- shows the year of the course to a reader of a later year

</details>

### `src/reading/ui/__tests__/WordCloud.spec.ts` (3)

**Vérifie** : —

**Simule** : composant monté dans jsdom (@vue/test-utils).

<details><summary>Les tests</summary>

- draws every word of the course in the cloud, the most used the largest
- opens the definition of a word at a click or a key, with its source and its count
- switches to the lexicon, in alphabetical order, each word with its definition

</details>

### `src/reading/ui/__tests__/deepSections.spec.ts` (4)

**Vérifie** : Les sections « Approfondissement » repliées pour une classe plus simple, et leur bouton pour les ouvrir.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- folds the text of a deep section, up to the next title of its level, keeping its title
- recognises a numbered title, as the courses render them
- opens a folded section when the reader asks, and only that one
- shows everything when the reader is at the year of the course, and folds once only

</details>

### `src/reading/ui/__tests__/explainTerms.spec.ts` (12)

**Vérifie** : Les mots du glossaire colorés dans le texte, une fois par section, avec leur définition au survol ou au toucher.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- marks every notion of the glossary once per section and counts each use
- shows the definition written for the reader, with its level and its source
- links the source to the page of the standard, opened in a new tab
- flags a notion the reader has not learned yet
- read at the level of the course, gives the definition of its year and flags nothing
- without a year at all, gives the most advanced definition
- leaves alone titles, links, code and formulas, and does not count them
- never marks part of a word
- starts again from the plain text when the year changes
- opens the explanation of the term touched and closes the others
- leaves the explanation open when the reader touches inside it, to follow the source link
- gives each counted notion with the definition shown in the text

</details>

### `src/reading/domain/__tests__/levelText.spec.ts` (7)

**Vérifie** : Le choix de la variante d'un passage écrit pour plusieurs classes (« ::: niveau »), selon la classe du lecteur.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- shows the variant written for the reader year when there is one
- shows the latest variant written for a year up to the reader one
- shows the easiest variant to a reader younger than every variant
- never shows a variant written for an unknown year while another fits
- shows the first variant when no year is known
- recognises the hidden marker that names a zone for the writers
- leaves alone any other line, even a comment

</details>

### `src/reading/ui/__tests__/levelText.spec.ts` (4)

**Vérifie** : Le texte de la page qui change dès que le lecteur choisit sa classe : une variante par passage, les passages adaptés marqués.

**Simule** : un article construit dans **jsdom**.

<details><summary>Les tests</summary>

- shows one variant of each passage, the one of the reader year
- changes the text as soon as the reader picks another year
- marks the passages that have several variants
- leaves a page without variants untouched

</details>

### `src/catalog/infrastructure/build/__tests__/markdownItLevelText.spec.ts` (6)

**Vérifie** : Les blocs « ::: niveau <classe> » rendus en divisions qui nomment leur classe.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- turns a ::: niveau block into a division that names its year
- keeps the variants of a passage next to each other
- escapes the year written in the course
- renders the formulas written inside a variant
- hides the marker that names a zone, from the page and from the search
- still shows any other comment written in the text, as text

</details>

### `src/reading/ui/__tests__/calculationDetail.spec.ts` (10)

**Vérifie** : La liste « Détail des calculs » gardée dans le navigateur, et les boutons « − détail » / « + détail » de chaque calcul.

**Simule** : **faux stockage** (`localStorage` en mémoire) et un article construit dans **jsdom**.

<details><summary>Les tests</summary>

- keeps the level chosen by the visitor
- falls back to the detailed calculations for an unknown or missing level
- reads the default when the storage refuses
- shows in every calculation the steps up to the chosen level
- says next to each calculation the level it is shown at
- gives more or less detail to one calculation only
- disables the buttons at the ends of the scale
- names the buttons for screen readers
- puts every calculation back at the chosen level when the list changes
- adds the buttons only once

</details>

### `src/reading/ui/__tests__/readerGrade.spec.ts` (3)

**Vérifie** : La classe de lecture choisie par le visiteur, gardée dans son navigateur.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- keeps the year chosen by the visitor in the browser
- forgets it when the visitor goes back to the level of the course
- reads nothing when the storage refuses

</details>

### `src/reading/ui/__tests__/readingChoice.spec.ts` (7)

**Vérifie** : Les listes « Lire au niveau » et « Détail des calculs » en petites pastilles : chargées pour tout le site, faciles à toucher, chaque libellé sur une ligne avec sa liste, rien qui déborde sur un écran étroit.

**Simule** : lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- is loaded for the whole site
- is the only style of the list of src/reading/ui/ReadingLevel.vue
- is the only style of the list of src/reading/ui/CalculationDetail.vue
- is a pill as small as a line of the facts, still easy to touch
- keeps each label on one line with its list
- shrinks the list rather than pushing the page sideways on a narrow screen
- leaves room before the credit written under the lists

</details>

## Partage d'une page (icône de partage)

### `src/sharing/domain/__tests__/sharedPage.spec.ts` (3)

**Vérifie** : L'adresse partagée et les liens vers LinkedIn, WhatsApp et l'e-mail.

**Simule** : rien : règles pures.

<details><summary>Les tests</summary>

- shares what the page shows, without the place where it is read
- leads to LinkedIn, WhatsApp and the e-mails with the page written in full
- writes the spaces of an e-mail as every mail program reads them

</details>

### `src/sharing/ui/__tests__/ShareButton.spec.ts` (7)

**Vérifie** : L'icône : fenêtre de partage du téléphone, quatre icônes sur ordinateur, lien copié ou refusé.

**Simule** : un appareil avec ou sans fenêtre de partage.

<details><summary>Les tests</summary>

- is an icon without text, named for a screen reader and a mouse
- opens the share sheet of a phone with the page
- shows its own choices when the share sheet fails
- shows four choices on a computer, and closes with Escape or a press elsewhere
- copies the address and confirms it
- says when the address could not be copied
- opens the other sites in a new tab, without telling them where the visitor was

</details>

### `src/sharing/ui/__tests__/everyPageShares.spec.ts` (10)

**Vérifie** : Chaque page du site a son icône de partage.

**Simule** : lit les vrais fichiers sources.

<details><summary>Les tests</summary>

- src/app/courses/CoursesPage.vue has one share button
- src/app/legal/LegalPage.vue has one share button
- src/app/review/ReviewPage.vue has one share button
- src/app/subject/SubjectPage.vue has one share button
- src/app/training/TrainingPage.vue has one share button
- src/careers/ui/CareersPage.vue has one share button
- src/catalog/ui/CourseTools.vue has one share button
- src/catalog/ui/PathsPage.vue has one share button
- src/catalog/ui/SearchPage.vue has one share button
- src/projectMap/ui/ProjectMapPage.vue has one share button

</details>

## Fiche « Nouveautés » de l'appli installée

La fiche vient du composant [nouveautes](https://github.com/TimmyWeatherhead/nouveautes), testé dans son dépôt. Ici, seulement ce que le site lui donne.

### `src/updates/application/__tests__/olderPublication.spec.ts` (2)

**Vérifie** : La « dernière visite » gardée avant le composant est relue.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- keeps the last visit of someone who used the site before
- refuses anything else

</details>

### `src/updates/domain/__tests__/sitePublication.spec.ts` (2)

**Vérifie** : La publication du site, telle que le composant la compare.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- lists the courses and the paths, in a form the component reads
- grows with each build, and changes nothing by itself

</details>

### `src/updates/infrastructure/build/__tests__/shownVersionTag.spec.ts` (3)

**Vérifie** : La version écrite dans la page, pour savoir si une mise à jour a réussi.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- writes in the page the version the application reads back
- writes nothing without content, and refuses a broken file
- knows a page without a version

</details>

### `src/updates/ui/__tests__/SiteUpdates.spec.ts` (2)

**Vérifie** : Le composant branché sur le site : ses mots, ses liens, la dernière visite.

**Simule** : faux réseau et fausse appli installée ; composant monté dans jsdom.

<details><summary>Les tests</summary>

- tells a visitor of before the component what changed, and opens a course in the site
- announces a newer publication with the words of the site

</details>

## Favoris (cours mis en favori)

### `src/favorites/domain/__tests__/favoriteCourses.spec.ts` (12)

**Vérifie** : Les favoris du visiteur : ajouter, retirer, ordre (dernier ajouté en premier), cours retirés du site, lecture d'une sauvegarde abîmée.

**Simule** : aucune : fonctions pures, données écrites dans le test.

<details><summary>Les tests</summary>

- starts with no favorite
- adds a course, then takes it back on the second toggle
- lists the last course added first
- leaves out a favorite course that is no longer published, without forgetting it
- never changes the favorites it was given
- reads back what it wrote
- writes the version of its format
- reads nothing saved as no favorite
- reads damaged text as no favorite
- reads another version as no favorite
- reads no list as no favorite
- drops damaged entries and repeated courses, keeps the others

</details>

### `src/favorites/infrastructure/__tests__/browserFavoriteStore.spec.ts` (2)

**Vérifie** : Les favoris gardés dans le navigateur, sous leur propre clé, et un navigateur qui refuse le stockage.

**Simule** : `localStorage` remplacé par un objet en mémoire, ou par un stockage qui refuse tout.

<details><summary>Les tests</summary>

- keeps them under their own key, apart from the reading progress
- gives no favorite and keeps working when the browser refuses its storage

</details>

### `src/favorites/application/__tests__/favoriteCourseList.spec.ts` (2)

**Vérifie** : La liste des favoris affichée : titre et matière de chaque cours, parmi les cours publiés.

**Simule** : aucune : catalogue écrit dans le test.

<details><summary>Les tests</summary>

- gives the title and subject of each favorite, in the order of the favorites
- asks for the favorites among the published courses only

</details>

### `src/favorites/ui/__tests__/FavoriteButton.spec.ts` (4)

**Vérifie** : Le bouton étoile d'un cours : « ☆ Favori » / « ★ En favori » dans la barre `$ réviser`, étoile seule et nommée sur une carte, même état partout.

**Simule** : composant monté dans jsdom (@vue/test-utils) ; stockage des favoris en mémoire.

<details><summary>Les tests</summary>

- stars the course in the bar of the course, and says so
- on a card, shows only the star and names the course for screen readers
- takes the star back on a second click
- every button of the same course shows the same state

</details>

### `src/favorites/ui/__tests__/FavoriteList.spec.ts` (5)

**Vérifie** : La carte « Favoris » de la page « Réviser » et la liste des favoris en tête du menu.

**Simule** : composant monté dans jsdom (@vue/test-utils) ; RouterLink simulé ; stockage des favoris en mémoire.

<details><summary>Les tests</summary>

- tells how to star a course while there is none
- lists the favorites, last starred first, with a link and their subject
- takes a course out of the favorites from its star
- shows nothing while there is no favorite
- lists the favorites above the subjects

</details>

## Profils métier (onglet Métiers)

### `src/careers/application/__tests__/careerGuide.spec.ts` (6)

**Vérifie** : Le guide des métiers careers.json : liens résolus en cours, fonctions par famille, feuille de route d'un choix.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- splits a family into its sub-domains, in the order of the file
- resolves the course links, groups the functions by family and keeps the courses
- builds the roadmap of a sector, a function and a post chosen by id
- stops at the year of the post
- works without sector, and gives nothing for an unknown function or post
- puts the course in the roadmap of its careers, and reports an unknown one

</details>

### `src/careers/domain/__tests__/careerMembership.spec.ts` (3)

**Vérifie** : Les métiers qu'un cours déclare dans son en-tête : ajout sans doublon, métier inconnu signalé.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- adds a course to every career it declares: sector, function or post
- never repeats a course that metiers.md already names
- reports a career that metiers.md does not have, and changes nothing

</details>

### `src/careers/domain/__tests__/careerProfiles.spec.ts` (7)

**Vérifie** : La lecture de metiers.md : secteurs, fonctions par famille, postes et leurs cours ; lignes fautives signalées.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads the sectors, functions and posts with their courses as written
- reads the sub-domain of a function inside its family
- skips a title of an unknown kind and its lines
- skips a function without family
- warns about a key of another kind, a line without key, a course without link
- ignores a target year that is not in the scale, with a warning
- keeps the first of two entries with the same name

</details>

### `src/careers/domain/__tests__/careerRoadmap.spec.ts` (6)

**Vérifie** : Les cours d'un métier : cours essentiels, cours à lire avant, classe visée du poste, ordre de lecture, boucles de prérequis.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- lists the essential courses and the courses to read before, easiest first
- joins the courses of the sector, the function and the post, without repeating one
- replaces an essential course above the year of the post by its prerequisites
- goes down as many years as needed
- ignores a course that is not published
- survives a loop of prerequisites

</details>

### `src/careers/domain/__tests__/careerSheets.spec.ts` (3)

**Vérifie** : Les fiches d'un métier : tips des matières et classes de la feuille de route, fiches mémo de ses cours.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- keeps the tips of the subjects and school years of the roadmap, easiest first
- keeps the memo of each course of the roadmap, in the order of the courses
- never takes the memo of a course of another subject

</details>

### `src/careers/ui/__tests__/CareersPage.spec.ts` (7)

**Vérifie** : L'onglet Métiers : feuille de route par classe, titres courts du graphe, choix gardés dans l'adresse, erreur de chargement.

**Simule** : faux `matchMedia` (largeur d'écran, animation réduite) ; routeur en mémoire ; composant monté dans jsdom (@vue/test-utils).

<details><summary>Les tests</summary>

- shows the roadmap of the first function and post, by school year, easiest first
- groups the functions by domain and sub-domain in the menu
- names each course of the graph by the words before the colon
- writes a new choice in the address
- offers to try again when the guide cannot be loaded
- lists the tips and the memos of the career under its roadmap
- shows no sheet section when the career has none

</details>

### `src/careers/ui/__tests__/careerAddress.spec.ts` (3)

**Vérifie** : Les choix secteur / fonction / poste écrits dans l'adresse, pour partager une feuille de route.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads the choices of the address
- takes the first function and post, and no sector, for a missing or unknown choice
- writes the choices in the address, without an empty sector

</details>

### `src/careers/ui/__tests__/layeredGraph.spec.ts` (3)

**Vérifie** : La place de chaque cours sur le graphe en couches : une bande par classe, la plus simple en bas.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- puts each school year on its own row, the easiest at the bottom, the job on top
- wraps a crowded year on several rows and puts the courses without year on top
- keeps room on the left for the names of the years

</details>

## Séance d'exercices (« S'entraîner »)

### `src/exercises/domain/__tests__/exerciseText.spec.ts` (7)

**Vérifie** : Un exercice dans son cours : énoncé, difficulté, solution, et l'énoncé qui dépend du reste du cours.

**Simule** : rien (HTML de cours écrit dans le test).

<details><summary>Les tests</summary>

- knows the title of an exercise from the one of their section
- names an exercise by the words after its number
- separates the statement, the difficulty and the folded solution
- reads a solution written after its label, up to the next title
- finds nothing without a solution, nor for a title the course no longer has
- sees that a statement leans on the rest of the course: %s
- keeps a statement that can be done alone: %s

</details>

### `src/exercises/domain/__tests__/trainingSession.spec.ts` (7)

**Vérifie** : Le tirage, le déroulement d'une séance et les notes « Réussi » ou « À revoir ».

**Simule** : le hasard, remplacé par une valeur fixe.

<details><summary>Les tests</summary>

- draws five exercises without repeating one (%s)
- takes them all when there are fewer than five
- goes from one exercise to the next, marked or passed over, then ends
- leaves out an exercise taken out of the courses, with its outcome
- stays with its exercise, and is forgotten at the next one
- is not kept once the session is over
- lists those to do again, oldest first, until they are passed

</details>

### `src/exercises/application/__tests__/exerciseIndex.spec.ts` (3)

**Vérifie** : La liste des exercices écrite à la publication, et ceux qui répondent au choix du visiteur.

**Simule** : catalogue et cours fabriqués pour le test.

<details><summary>Les tests</summary>

- is written by the build without the exercises that lean on another
- shows only the exercises of the courses still published
- follows the choice; an exercise without difficulty comes only with any

</details>

### `src/exercises/infrastructure/__tests__/browserTrainingStore.spec.ts` (5)

**Vérifie** : Les notes et la séance gardées dans le navigateur, et le chargement de la liste.

**Simule** : stockage du navigateur en mémoire, refusé ou abîmé ; réponses HTTP fabriquées.

<details><summary>Les tests</summary>

- keeps the marks for the next visit and the session for the tab, then forgets both
- keeps them until the page closes when the browser refuses
- keeps the reminders, without one that is damaged
- ignores a damaged save, and a mark it does not know
- is loaded once, and asked again after a failure

</details>

### `src/app/training/__tests__/training.spec.ts` (13)

**Vérifie** : Les cas E1 à E6 et les rappels (R1 à R6), de la page « S'entraîner » à la page Réviser et au bouton de l'en-tête.

**Simule** : routeur en mémoire ; composants montés dans jsdom (@vue/test-utils) ; cours, liste et stockage fabriqués pour le test.

<details><summary>Les tests</summary>

- E1: proposes the usual year, tells how many exercises match, then draws five
- E1: takes them all under five, and widens the difficulty when there is none
- E2: shows the statement alone, the solution once asked, then the next exercise
- E2: keeps what the visitor writes beside the solution, then forgets it
- E3: leads to the exercise in its course, and goes on where it was
- E4: sums up the session, then does again what is to do again
- E5: « Réviser » keeps those to do again, without one taken out of the courses
- E6: says the network is needed, then goes on once it is back
- R1: tells how many to do today, or the day of the next one
- R2: counts them for the header, without those taken out of the courses
- R2: counts them all when the list of the exercises cannot be read
- R3, R5: does the five most overdue, says when they come back, then goes on
- R6: stops reminding of an exercise

</details>

### `src/exercises/domain/__tests__/reminders.spec.ts` (8)

**Vérifie** : Le jour où un exercice revient (1, 3, 7 puis 21 jours), et les notes données avant les rappels.

**Simule** : les dates, écrites dans le test.

<details><summary>Les tests</summary>

- counts in days of the visitor's calendar, across months and changes of hour
- brings an exercise back after 1, 3, 7 then 21 days, then never
- counts the next days from the day it was done, when it was late
- keeps the day of an exercise passed before it, but no longer « À revoir »
- goes back to the first day once « À revoir » again, even learned
- never brings back an exercise passed at once
- reminds of the marks given before the reminders existed, from their date
- puts the most overdue first, and forgets the one no longer wanted

</details>

### `src/app/training/__tests__/reminderText.spec.ts` (2)

**Vérifie** : Le jour d'un rappel, écrit en mots.

**Simule** : la date du jour, écrite dans le test.

<details><summary>Les tests</summary>

- says %s as « %s » on 26 December
- tells an exercise is learned

</details>

### `src/exercises/domain/__tests__/basesTest.spec.ts` (8)

**Vérifie** : « Ai-je les bases ? » : le choix des exercices dans les cours à lire avant, et les cours à relire.

**Simule** : le hasard, fixé dans le test.

<details><summary>Les tests</summary>

- takes one easy exercise of each course to read before
- completes to three when there are fewer courses, and stops at five
- takes what there is, the easiest first and those without difficulty last
- draws among exercises equally easy
- takes other exercises the next time, unless they are much harder
- is ready only when every exercise is passed
- names each course to read again once, and no other
- still belongs to its course once an exercise is withdrawn

</details>

### `src/app/training/__tests__/bases.spec.ts` (8)

**Vérifie** : Les cas B1 à B6 de « Ai-je les bases ? », de l'adresse donnée par un cours jusqu'au bilan.

**Simule** : catalogue, cours, exercices et guide de lecture en mémoire ; mémoire du navigateur en mémoire ; composant monté dans jsdom (@vue/test-utils).

<details><summary>Les tests</summary>

- B1: announces the exercises and the courses they come from
- B1: has nothing to ask without a course to read before, and ignores an unknown course
- B2: stops at any time, back to the course
- B3: says the visitor is ready, and leads to the course
- B4 and B6: names only the course to read again, never blocks, and keeps the reminder
- B5: finds the result again, then takes other exercises
- leaves the result aside for a visitor who comes to train
- takes the place of a session under way, once started

</details>

## Projet industriel (carte des documents)

### `src/projectMap/application/__tests__/draftingBrief.spec.ts` (2)

**Vérifie** : La consigne à copier pour une IA : document, personnes, documents d'entrée, méthode et règles.

**Simule** : aucune : fonction pure, petite carte écrite pour les tests.

<details><summary>Les tests</summary>

- gives the document, its people, its method and its rules
- names only the documents of this project, and what to watch for

</details>

### `src/projectMap/application/__tests__/projectComparison.spec.ts` (2)

**Vérifie** : Ce qu'un type de projet ajoute à la carte générale et ce qu'il en retire.

**Simule** : aucune : fonction pure, petite carte écrite pour les tests.

<details><summary>Les tests</summary>

- says what a kind of project adds to the general map and takes away
- compares every kind, domain by domain

</details>

### `src/projectMap/application/__tests__/projectCourses.spec.ts` (2)

**Vérifie** : Les cours publiés, à la première phase où chacun sert, avec les documents de ce projet.

**Simule** : aucune : fonction pure, petite carte écrite pour les tests.

<details><summary>Les tests</summary>

- puts a published course at the first phase where it helps
- counts only the documents of this project

</details>

### `src/projectMap/application/__tests__/projectView.spec.ts` (8)

**Vérifie** : La carte vue par le visiteur : documents de son type de projet, numéros, filtres, fiche d'un document, tableau « qui écrit quoi ».

**Simule** : aucune : fonction pure, petite carte écrite pour les tests.

<details><summary>Les tests</summary>

- shows the general map without a type, numbered as on the whole map
- adapts the documents and the words of the phases to the kind of project
- takes the traits chosen one by one before those of the kind of project
- filters by actor, decisive document and words, and keeps the numbers
- links a document to the ones of this project only
- puts each document in the row of its author, and its number where it is approved
- shows as a helper only an actor with few documents of their own
- leaves out the teams and the actors with nothing shown

</details>

### `src/projectMap/domain/__tests__/documentMap.spec.ts` (8)

**Vérifie** : Les règles de la carte : quand un document est utile, rôle de chacun, mots des phases ; une carte fausse est refusée.

**Simule** : aucune : fonction pure, petite carte écrite pour les tests.

<details><summary>Les tests</summary>

- needs a document without condition in every project
- needs a conditional document only with all its traits, one of its choices and its size
- gives every role of an actor, the author first
- finds a project type by its id, and nothing for an unknown one
- finds the domain of a project type
- changes the words of a phase when the project lacks the trait
- refuses a map that breaks a rule
- refuses a decision that waits for a document written later

</details>

### `src/projectMap/domain/__tests__/projectProgress.spec.ts` (4)

**Vérifie** : Les documents cochés, à part pour chaque type de projet, et leur sauvegarde relue.

**Simule** : aucune : fonction pure.

<details><summary>Les tests</summary>

- ticks a document of one kind of project, and takes the tick back
- forgets one project and keeps the others
- reads back what it wrote
- reads nothing, a damaged save or another version as empty

</details>

### `src/projectMap/infrastructure/__tests__/browserProjectProgressStore.spec.ts` (2)

**Vérifie** : Les coches gardées dans le navigateur, et un navigateur qui refuse de garder.

**Simule** : faux stockage en mémoire.

<details><summary>Les tests</summary>

- keeps the ticks between two visits
- works without storage: nothing is kept, nothing breaks

</details>

### `src/projectMap/infrastructure/__tests__/projectMapFile.spec.ts` (4)

**Vérifie** : La vraie carte (`projectMap.json`) : besoin, spécification et budget dans tous les types de projet, aucune phase vide.

**Simule** : rien : le fichier du site est lu.

<details><summary>Les tests</summary>

- starts every kind of project with the need and its specification
- gives every kind of project a budget
- leaves no phase empty
- names courses by their id, as the address of a course does

</details>

### `src/projectMap/application/__tests__/projectSummaries.spec.ts` (2)

**Vérifie** : Le résumé de chaque type de projet, publié pour la page d'accueil de Timmy.

**Simule** : aucune : fonction pure.

<details><summary>Les tests</summary>

- count the documents of each phase, for the general project and each kind
- name the decisive documents and what to watch

</details>

### `src/projectMap/ui/__tests__/ProjectMapPage.spec.ts` (19)

**Vérifie** : La page Projet industriel : étapes en chevrons et leurs documents, liste par métier, carte adaptée à la largeur, type gardé dans l'adresse, coches, recherche, fiches d'un document et d'un jalon, accessibilité (axe).

**Simule** : faux `matchMedia` et `showModal` ; carte, catalogue et stockage en mémoire ; routeur en mémoire ; composant monté dans jsdom (@vue/test-utils).

<details><summary>Les tests</summary>

- leads back to all the courses
- lists every actor, folded, with what they write and approve
- opens on the first phase to do; a chevron shows the documents of another
- stays on the phase when its last document is ticked
- writes the kind of project in the address and shows its documents
- ticks a document, keeps it, and asks before clearing
- finds a document in any phase, and says when nothing fits
- opens a document with its published courses only; « back » closes it
- opens the document of a shared address, and closes it on the same page
- draws the map: documents by actor and phase, bright only where the filters look
- puts the phases one above the other to unfold, where eight columns do not fit
- unfolds the phase of the open document on a small screen
- shows the exchanges of a document on the map, and closes it on a second click
- opens a gate with its question and its evidence
- adds one thing to the project from the filters
- copies the instruction for an AI
- ends by saying that it comes from courses and binds nobody
- offers to try again when the map cannot be loaded
- has no accessibility fault, sheet open or closed

</details>

### `src/projectMap/ui/__tests__/projectAddress.spec.ts` (2)

**Vérifie** : Les choix de la page écrits dans l'adresse, pour partager une carte.

**Simule** : aucune : fonction pure.

<details><summary>Les tests</summary>

- reads back the choices it wrote
- leaves out what it does not know

</details>

### `src/projectMap/ui/__tests__/wires.spec.ts` (5)

**Vérifie** : Le tracé des traits entre deux documents de la carte.

**Simule** : aucune : fonction pure.

<details><summary>Les tests</summary>

- leaves by the right and arrives on the left of a later document
- goes straight down to the document just below
- goes round by the left when the document is further down the same column
- sets apart the lines that arrive side by side
- keeps finite numbers when the two documents are level

</details>

## Décor des marges (grands écrans)

### `src/decor/application/__tests__/decorSettings.spec.ts` (3)

**Vérifie** : Les réglages du décor (spirale de Fibonacci, dents des engrenages).

**Simule** : rien.

<details><summary>Les tests</summary>

- grows the spiral by the golden ratio squared over one turn (Fibonacci spiral)
- gives the gears a number of teeth taken from the Fibonacci sequence
- turns the gears at least one full turn over a long page

</details>

### `src/decor/domain/__tests__/decorConfig.spec.ts` (6)

**Vérifie** : Le fichier config/decor.json : nombres positifs, dents de la suite de Fibonacci, course d'un tour au moins, réglage inconnu signalé.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads the settings of the margin decoration
- asks for a number of teeth taken from the Fibonacci sequence
- refuses sizes that are not positive numbers
- asks for a start within the first turn and at least one full turn
- asks for the screens to scroll for one turn
- names an unknown or missing setting

</details>

### `src/decor/domain/__tests__/fibonacciGears.spec.ts` (12)

**Vérifie** : Les engrenages en spirale de Fibonacci : courbes primitives, entraxe, roulement sans glissement, tours complets, dents.

**Simule** : rien.

<details><summary>Les tests</summary>

- grows the pitch curve by the golden ratio squared over one turn
- sets the two axles apart by the smallest plus the largest radius
- refuses settings that cannot draw a gear
- keeps the two pitch curves touching on the line of the axles
- rolls without slipping: both curves travel the same length
- turns the two gears in opposite directions
- turns both gears one full turn for each unit of progress
- passes the straight edges without a jump
- draws one closed SVG path
- stays within a tooth of the pitch curve
- flattens the teeth at the straight edge, so that they pass each other without crossing
- offsets the teeth of the driven gear by half a tooth, so that they fit in the gaps

</details>

### `src/decor/domain/__tests__/marginDecor.spec.ts` (9)

**Vérifie** : La place du décor dans les marges libres et sa progression avec le défilement de la page.

**Simule** : rien.

<details><summary>Les tests</summary>

- goes from 0 at the top of the page to 1 at the bottom
- stays at 0 on a page shorter than the window
- stays between 0 and 1 when the page bounces past its ends
- goes through the chosen number of turns from the top to the bottom of a long page
- turns less on a short page, at the pace of one turn for four screens
- stays still on a page that does not scroll
- opens both margins when the column leaves room on each side
- starts the left margin after the side bar, and drops it when too narrow
- opens no margin on a narrow screen

</details>

### `src/decor/ui/__tests__/MarginDecor.spec.ts` (5)

**Vérifie** : Le décor des marges affiché : nom de l'auteur à gauche, engrenages à droite, rien sur smartphone, mouvement réduit respecté.

**Simule** : mise en page de la page (vi.mock de pageLayout.ts), requêtes média (matchMedia).

<details><summary>Les tests</summary>

- writes the author name on the left and draws the gears on the right of a wide page
- leaves the left margin to the open side bar
- draws nothing on a smartphone
- turns the gears when the page scrolls
- keeps the gears still when the visitor asks for less motion

</details>

### `src/decor/ui/__tests__/margins.style.spec.ts` (3)

**Vérifie** : Les styles du décor des marges et de la colonne d'accueil élargie.

**Simule** : rien.

<details><summary>Les tests</summary>

- places the margin decoration in the frame of the site, behind the page
- fades the name into the background, in the gradient of the author name
- fades the gears as much as the name

</details>

## Réglages globaux du site

### `src/config/__tests__/siteConfig.spec.ts` (14)

**Vérifie** : Le fichier des réglages globaux config/site.json (maintenance, impression, vitesses de lecture, identité et dépôts GitHub, « Nouveautés ») : valeurs lues, erreurs signalées, liens construits.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads the maintenance switch, and ignores the comment
- keeps the default value of a missing setting
- refuses a setting of the wrong type rather than guess
- reads the reading aloud switch, reading aloud allowed by default
- reads the printing switch, printing allowed by default
- reads the careers switch, the « Métiers » page published by default
- names an unknown setting, a typing mistake for instance
- reads the paces of reading by school year and the time to think
- refuses a pace that is not a number of words, or a margin out of bounds
- tells when the file is not JSON or not an object
- reads who made the site and where its repositories are
- refuses a name that GitHub would not accept, an empty maker or a wrong address
- reads the settings of « Nouveautés », whole numbers from 1
- leads to the repository of the site, never to the one of the courses

</details>

### `src/config/application/__tests__/siteSettings.spec.ts` (2)

**Vérifie** : Les réglages lus par le navigateur sont ceux de config/site.json, qui est valide.

**Simule** : lit le vrai fichier config/site.json.

<details><summary>Les tests</summary>

- are the settings of config/site.json, which is valid
- name Marklhor as the maker of the site, as asked by Timmy

</details>

### `src/config/application/__tests__/configFolder.spec.ts` (7)

**Vérifie** : Le dossier config/ : chaque fichier a sa vérification, un fichier inconnu est refusé, un secret écrit dans un réglage est refusé.

**Simule** : lit les vrais fichiers de config/ ; faux jetons construits dans le test.

<details><summary>Les tests</summary>

- accepts the settings of the repository
- knows every file of the folder: none is left without a check
- refuses a file of the folder that has no check
- names the file of each problem
- tells when a JSON file cannot be read
- refuses a secret written in a settings file
- cannot work without the rules of the secrets

</details>

### `src/config/domain/__tests__/secretScan.spec.ts` (11)

**Vérifie** : Le contrôle des secrets : jetons connus refusés partout, réglages nommés comme un secret refusés dans config/, empreintes et révisions acceptées ; lecture des règles.

**Simule** : aucune : faux jetons coupés en deux pour que le fichier de test n'en contienne pas.

<details><summary>Les tests</summary>

- finds a known token anywhere in a file, with its line
- finds every kind of token of the rules
- lets a workflow name a secret of GitHub, which holds no value
- refuses, in a settings file, a key named like a secret that has a value
- does not judge key names outside the settings folder
- accepts an empty value: there is nothing secret in it
- keeps hashes and commit numbers, which are not secrets
- reads the rules of the file
- refuses a rule whose pattern is not a valid regular expression
- refuses a file without any pattern: the check would find nothing
- names an unknown setting

</details>

### `src/config/domain/__tests__/codeOwners.spec.ts` (8)

**Vérifie** : Les fichiers réservés à l'admin (CODEOWNERS) : propriétaires d'un fichier, refus d'une modification par un autre compte.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- reads each rule, without comments and blank lines
- gives the owners of a file inside a reserved folder
- gives no owner to a free file, nor to a folder of the same start
- lets the last matching rule win, like GitHub
- accepts a pull request of the owner that changes the settings
- accepts anybody when no reserved file changes
- names each reserved file changed by someone else
- compares the accounts without case, like GitHub

</details>

### `tools/__tests__/check-config.spec.ts` (5)

**Vérifie** : Les outils check-config.ts et check-owners.ts : réglages valides, secret trouvé dans un fichier suivi par Git, réglage invalide, modification réservée refusée, propriétaires lus sur la branche de base.

**Simule** : un dépôt Git temporaire avec une copie de config/.

<details><summary>Les tests</summary>

- accepts valid settings and a repository without secret
- refuses a token in any file of the repository, and says where
- refuses an invalid setting
- refuses a change of the settings by another account than the owner
- reads the owners on the base branch, so that a pull request cannot change them

</details>

### `src/config/domain/__tests__/pageSwitch.spec.ts` (5)

**Vérifie** : Les interrupteurs de l'admin écrits dans la page publiée : une marque sur la balise html par réglage coupé (lecture à voix haute, impression…), lue au chargement.

**Simule** : aucune : texte HTML écrit dans le test et document jsdom.

<details><summary>Les tests</summary>

- marks the html tag of the page with the switch turned off
- marks a page only once
- keeps the marks of other switches
- leaves a file without an html tag as it is
- is on unless the published page says otherwise

</details>

## Page de maintenance

### `src/maintenance/application/__tests__/maintenancePages.spec.ts` (1)

**Vérifie** : Les pages du site remplacées par la page de maintenance.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- replaces every page of the built site, at any depth, by the maintenance page

</details>

### `src/maintenance/application/__tests__/musicPlayer.spec.ts` (5)

**Vérifie** : La musique jouée par le navigateur (Web Audio) : notes à leur heure et à leur durée, programmées un peu en avance, morceau suivant après un silence, arrêt.

**Simule** : une fausse carte son (AudioContext) dont l'horloge est réglée par le test.

<details><summary>Les tests</summary>

- plays each note of the score at its time, with its octave above
- tells which notes were heard, and how long ago
- starts the next score when one ends, after a short silence, and goes silent when stopped
- schedules the notes a little ahead only, not the whole score at once
- holds a long note longer than a short one

</details>

### `src/maintenance/application/__tests__/silentNotes.spec.ts` (3)

**Vérifie** : La spirale qui suit la partition sans son avant « Écouter ».

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- follows the score without sound, the notes struck in the last seconds with their age
- loops over the score and keeps the notes of the previous round
- draws nothing for an empty score

</details>

### `src/maintenance/domain/__tests__/pitchSpiral.spec.ts` (7)

**Vérifie** : La spirale d'or de la musique : note plus aiguë plus loin du centre, distance multipliée par φ à chaque quart de tour, rotation de toute la spirale, notes hors des octaves dessinées ramenées par octaves.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- puts the highest note at the given radius, at the top
- moves a higher note further from the centre
- multiplies the distance to the centre by φ at each quarter turn, like the Fibonacci snail
- turns clockwise on screen as the note goes up
- turns the whole spiral by the given angle
- folds a note below the spiral up by octaves
- folds a note above the spiral down by octaves

</details>

### `src/maintenance/domain/__tests__/playlist.spec.ts` (5)

**Vérifie** : Le choix de la musique : rotation Bach, Satie, Debussy, morceau choisi rejoué, menu groupé par compositeur.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- starts the rotation with its first piece
- goes round the rotation, piece after piece, and starts again
- goes back to the rotation start after a piece chosen out of it
- plays a chosen piece again and again
- groups the pieces by composer, without the date, in the order of the scores

</details>

### `src/maintenance/domain/__tests__/score.spec.ts` (4)

**Vérifie** : Les notes d'une partition datées en secondes avec leur durée, la longueur de l'extrait et la fréquence de chaque note.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- dates each note in seconds from its step, with its length
- gives the length of the excerpt in seconds, rests at the end included
- gives the reference note its frequency and doubles it at each octave
- places middle C at about 261.6 Hz in equal temperament

</details>

### `src/maintenance/domain/__tests__/scores.spec.ts` (4)

**Vérifie** : Les 15 partitions de scores.json : identifiants uniques, source Mutopia avec graveur et licence, rotation dans l'ordre, notes dans l'étendue du piano.

**Simule** : aucune : lit scores.json.

<details><summary>Les tests</summary>

- offers the 15 pieces of the public domain, each once
- names the source of each score: its Mutopia page, its typesetter and its licence
- plays by default a piece of Bach, then of Satie, then of Debussy
- keeps every note on a piano keyboard, in time order, inside its excerpt

</details>

### `src/maintenance/ui/__tests__/MaintenancePage.spec.ts` (4)

**Vérifie** : La page de maintenance : texte, menu des musiques (rotation puis 15 œuvres par compositeur), musique seulement à la demande, morceau choisi joué tout de suite, lien vers la partition.

**Simule** : composant monté dans jsdom (@vue/test-utils), fausse carte son.

<details><summary>Les tests</summary>

- says the site comes back soon and names the music it can play
- plays the music only when asked, and stops it on a second press
- offers the rotation first, then the 15 pieces grouped by composer
- plays the chosen piece, at once when the music is on

</details>

### `src/maintenance/ui/__tests__/aurora.spec.ts` (3)

**Vérifie** : L'aurore du fond : bandes dans la page, mouvement lent, bandes l'une sous l'autre.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- keeps every band of the aurora inside the page, whatever the time
- moves slowly: the crest shifts by less than 2 % of the height in a second
- draws the bands one under the other

</details>

### `src/maintenance/ui/__tests__/maintenanceScene.spec.ts` (5)

**Vérifie** : La scène animée : couleurs du thème, place de la spirale sur ordinateur et smartphone, rotation lente de la spirale (immobile si moins d'animations).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- takes the colours of the current theme from the CSS variables
- draws the spiral beside the text on a wide screen, inside the page
- draws it above the text on a smartphone
- turns the spiral once in the set time, slowly
- keeps it still when the visitor asks for reduced motion

</details>

## Outils de développement

### `src/dev/__tests__/devicePreview.spec.ts` (4)

**Vérifie** : L'aperçu smartphone et tablette du serveur de développement (apercu-mobile.html).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- shrinks a device to the height available, never enlarges it
- opens a page of the site from what is typed, with or without the first slash
- stays on the site: another site typed opens the home page
- shows two smartphones and a tablet, in CSS pixels

</details>

### `src/app/layout/__tests__/screenCheckShard.spec.ts` (6)

**Vérifie** : Le partage des pages entre les 8 contrôles d'affichage lancés côte à côte en CI (« part/nombre ») : chaque page contrôlée une seule fois.

**Simule** : aucune : fonction pure, adresses écrites dans le test.

<details><summary>Les tests</summary>

- reads « part/count », as the CI matrix writes it
- refuses a part outside the count, a count of zero and any other text
- checks every route once, whatever the number of shards
- deals the routes in turn, so that long courses are shared out
- keeps every route in a single shard
- numbers the shards from 1

</details>

## Adresses et navigation

### `src/router/__tests__/router.spec.ts` (5)

**Vérifie** : Les adresses du site (/, /cours/…, /matiere/…).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- shows the home page at the root of the site
- gives the whole path after /cours/ to the course page as its id
- gives the subject of /matiere/<subject> to the list of its courses
- has the « Métiers » page only when the admin publishes it (config/site.json)
- sends any other address to the page not found, with the address asked

</details>

### `src/router/__tests__/softPageChange.spec.ts` (6)

**Vérifie** : Le fondu d'une page à l'autre, plus doux pour les yeux.

**Simule** : le fondu du navigateur (startViewTransition, pagereveal).

<details><summary>Les tests</summary>

- fade from one page to the next, once the next one has its text
- leave a choice kept in the address of the same page without a fade
- change the page as before in a browser without fades
- go on without the text of a page that takes too long
- keep the page left on Timmy’s home page in sight until this one has its text
- see a page as ready once it shows something else than its loading line

</details>

### `src/router/__tests__/savedScroll.spec.ts` (3)

**Vérifie** : Le retour à la même hauteur de page après « Réviser ».

**Simule** : horloge simulée (vi.useFakeTimers).

<details><summary>Les tests</summary>

- resolves at once when the page already reaches the saved position
- waits for the text to load, then resolves
- gives up after a short wait when the page stays short

</details>

### `src/navigation/domain/__tests__/menuPlace.spec.ts` (3)

**Vérifie** : L'endroit où se trouve le visiteur dans le menu et sa sauvegarde entre deux visites.

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- is the list of the subjects, a subject, or a chapter of a subject
- comes back as it was saved
- goes back to the top when nothing readable was saved, or in the older format

</details>

### `src/navigation/infrastructure/__tests__/browserMenuPlaceStore.spec.ts` (2)

**Vérifie** : Le dernier endroit choisi dans le menu, gardé dans le navigateur.

**Simule** : le stockage du navigateur.

<details><summary>Les tests</summary>

- keeps the last place chosen under its own key
- reads nothing and saves nothing when the browser refuses its storage

</details>

### `src/catalog/domain/__tests__/menuTitles.spec.ts` (7)

**Vérifie** : Les titres courts du menu, coupés avant leur « : ».

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- cuts a title before its « : » and keeps the rest
- reads the « : » after a non-breaking space too, not the one of an hour or a ratio
- keeps whole two titles of a list that would read the same
- leave out « Fil » before the number
- announce the next chapter as a « Fil » only when it is one
- takes the number of the thread apart from its name
- leaves a chapter without a number as it is

</details>

### `src/navigation/domain/__tests__/menuSections.spec.ts` (3)

**Vérifie** : Les liens du menu : les quatre entrées et la liste « Plus » mènent à toutes les pages du site.

**Simule** : lit les routes du vrai routeur.

<details><summary>Les tests</summary>

- reach every page of the site that needs no value
- leave Métiers out when the admin switched the page off
- lead to the industrial project from the subjects that help to run one

</details>

### `src/navigation/ui/__tests__/MoreMenu.spec.ts` (4)

**Vérifie** : La liste « Plus » du menu : les matières et les autres pages, sa fermeture, l'accessibilité (axe).

**Simule** : catalogue et routeur en mémoire ; composant monté dans jsdom (@vue/test-utils).

<details><summary>Les tests</summary>

- leads to the subjects and to the other pages
- closes when a page is chosen
- closes on a press elsewhere, and with Escape, which gives the focus back
- still shows the pages without the catalog

</details>

### `src/navigation/domain/__tests__/mainNav.spec.ts` (2)

**Vérifie** : Les quatre entrées du site et celle à laquelle chaque page appartient.

**Simule** : rien.

<details><summary>Les tests</summary>

- are always the same, in the same order
- the page %s belongs to %s

</details>

## Outils de publication

### `tools/__tests__/apply-site-config.spec.ts` (6)

**Vérifie** : L'outil qui applique les réglages du site à la publication : maintenance à toutes les adresses, réglage invalide refusé.

**Simule** : faux dépôt dans un dossier temporaire.

<details><summary>Les tests</summary>

- leaves the site as built when maintenance is off
- shows the maintenance page at every address when maintenance is on
- marks every page so that it cannot be printed when printing is off
- marks every page so that it offers no reading aloud when reading aloud is off
- marks a page for both switches when printing and reading aloud are off
- stops the publication on an invalid setting, and says why

</details>

### `tools/__tests__/build-content.spec.ts` (8)

**Vérifie** : L'outil de construction : lecture des fichiers, date du dernier commit.

**Simule** : faux dépôt dans un dossier temporaire ; catalogue de cours fabriqué pour le test.

<details><summary>Les tests</summary>

- lists files with / separators and skips hidden folders
- tells whether a file exists
- dates a file by its last commit, and gives no date outside a git repository
- runs with Node alone and writes the catalog, the courses, the images and the publication
- prints the report in French and writes build-report.json in the current directory
- exits with 0 despite warnings, and with 1 when --strict is given
- empties the output directory first, so a removed course disappears
- refuses an output directory that contains the course directory

</details>

### `tools/__tests__/check-commits.spec.mjs` (4)

**Vérifie** : Le contrôle des commits d'une PR, dans un vrai dépôt Git temporaire.

**Simule** : faux dépôt dans un dossier temporaire.

<details><summary>Les tests</summary>

- passes when every commit after the base follows the rules
- fails when one commit has a co-author
- fails when one commit header is not conventional
- ignores the commits already in the base

</details>

### `tools/__tests__/clean-markdown.spec.mjs` (29)

**Vérifie** : Le nettoyeur de Markdown (sommaires écrits à la main, lignes ::: parasites).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- removes a hand-written table of contents
- removes a table of contents introduced by its own heading
- removes stray ::: lines
- unescapes Pandoc escapes in prose but not in code
- normalizes code fences
- handles Pandoc attribute fences and keeps the run flag
- keeps a long fence when it contains a nested fence
- does not treat comments inside code as headings
- removes manual numbers and attributes from headings
- keeps headings that merely start with a number
- demotes a second level-1 heading and its children
- preserves front matter and adds a final newline
- converts Windows line endings
- is idempotent
- accepts a clean document
- reports a missing title unless the front matter has one
- reports several level-1 headings
- reports skipped heading levels
- reports unclosed fences and fences without language
- reports poor image alternative text
- reports leftovers from an AI assistant
- numbers lines starting at 1, front matter included
- lists relative images only
- keeps several level-1 headings as chapters
- does not report several level-1 headings or a missing title
- strips a byte order mark so that the front matter is recognized
- accepts Markdown files whatever their case
- ignores other files
- ignores README.md and the reserved index.md

</details>

### `tools/__tests__/commit-message.spec.mjs` (8)

**Vérifie** : Les règles des messages de commit : en-tête conventionnel, aucun coauteur (Marklhor seul auteur).

**Simule** : aucune : fonction pure, données écrites dans le test.

<details><summary>Les tests</summary>

- accepts a Conventional Commits header
- accepts merge, revert and fixup headers as Git writes them
- rejects a header without a type
- rejects a description longer than 72 characters
- rejects a co-author trailer: the owner is the only author
- rejects a co-author trailer whatever its case
- rejects a session link trailer
- reports every problem of a message

</details>

### `tools/__tests__/favicon.spec.ts` (2)

**Vérifie** : Les images de l'icône d'onglet sont à jour avec leur dessin.

**Simule** : lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- are up to date with the drawing (npm run favicon writes them)
- show the still cube in the tab before the site starts

</details>

### `tools/__tests__/workflows.spec.ts` (16)

**Vérifie** : Les workflows GitHub : actions épinglées par commit, jeton jamais laissé dans les dossiers, messages des commits relus en CI, fichiers réservés à l'admin, dépôt des cours lu dans config/site.json, outils formatés.

**Simule** : lit les vrais fichiers sources ou CSS.

<details><summary>Les tests</summary>

- pins every action to the exact commit of a release, named in a comment
- keeps the GitHub token out of every checked-out folder
- lets only the admin change the reserved files in a pull request
- reads the course repository in config/site.json, never by hand
- reads a private course repository with its own key, handed to the checks
- checks the message of every commit of a pull request
- publishes nothing unless every check is green
- films the pages while they change
- applies the site settings (maintenance) to the site it publishes
- publishes only voices whose licences were read again, with their digests checked
- checks the voices on each pull request, genders measured
- reserves the site settings to the admin
- formats the whole repository, pages and documents as well as the code
- leaves the Google Search Console file exactly as Google gave it
- checks every page on every screen in the shards of tools/screens.json, side by side

</details>

## Protection des cours (copie limitée, refus des robots d'IA)

### `src/protection/domain/__tests__/copyLimit.spec.ts` (8)

**Vérifie** : Une copie garde les premiers mots de la sélection, puis la source du cours (titre, auteur, adresse, licence).

**Simule** : rien.

<details><summary>Les tests</summary>

- keeps a short selection whole
- keeps the first words of a long selection, then an ellipsis
- keeps the line breaks of the words it keeps
- trims the spaces around the selection
- counts a selection of exactly the limit as whole
- names the page, the author, the address and the licence
- leaves out what is unknown
- puts the source on its own line after the excerpt

</details>

### `src/protection/domain/__tests__/protectionSettings.spec.ts` (7)

**Vérifie** : Le fichier `config/protection.json` (nombre de mots copiables, robots d'IA refusés), moteurs de recherche interdits dans la liste.

**Simule** : rien (le vrai fichier du dépôt est lu).

<details><summary>Les tests</summary>

- reads the limit of the copies and the AI crawlers
- accepts the file of the repository
- refuses a limit that is not a whole number in its bounds
- refuses an empty list of crawlers and a name that is not a user agent
- refuses a robot of a search engine, which would take the site out of the results
- reports an unknown key and keeps the note
- refuses what is not an object

</details>

### `src/protection/domain/__tests__/aiOptOut.spec.ts` (5)

**Vérifie** : Les balises `robots` (noai, noimageai) et `tdm-reservation` de chaque page, et le fichier robots.txt.

**Simule** : rien.

<details><summary>Les tests</summary>

- asks every page not to be used by artificial intelligences
- keeps a page out of the search results when it is not indexed
- reserves the text and data mining with the TDMRep tag of the W3C
- refuses the whole site to each AI crawler and leaves it open to the others
- writes no sitemap line without its address

</details>

### `src/protection/ui/__tests__/copyGuard.spec.ts` (4)

**Vérifie** : La copie dans le navigateur : premiers mots et source, blocs de code et champs laissés au navigateur.

**Simule** : page et sélection dans jsdom ; événement « copy » avec un faux presse-papiers.

<details><summary>Les tests</summary>

- copies the first words of a long selection, then the source
- copies a short selection whole, with the source
- leaves the code blocks, the fields and an empty selection to the browser
- stops guarding when asked

</details>

### `src/protection/ui/__tests__/startCopyProtection.spec.ts` (1)

**Vérifie** : L'adresse citée dans un texte copié est celle de la page lue, même après être passé d'un cours à l'autre.

- cites the address of the page being read, not of the first page opened

## Sources officielles (icône après chaque programme cité)

### `src/sources/domain/__tests__/officialSources.spec.ts` (9)

**Vérifie** : Le domaine des sources officielles : lecture du registre `tools/official-sources.json` de Cours (adresse https sur un domaine de l'autorité seulement) et repérage des citations dans la ligne « Programme officiel ».

**Simule** : aucune : registre JSON écrit dans le test.

<details><summary>Les tests</summary>

- reads the citation, the address and the state of each text
- gives a warning and no source for a file that is not a registry
- leaves out a text whose address is not https
- leaves out a text whose address is not on a site of its authority
- leaves out a text without citation or of an unknown authority
- finds where each cited text ends in the line
- finds several texts, in the order of the line
- prefers the longest citation when one contains another
- finds nothing in a line that cites no known text

</details>

### `src/catalog/infrastructure/build/__tests__/markdownItOfficialSources.spec.ts` (5)

**Vérifie** : L'icône-lien (maillon) écrite au build juste après chaque citation de la ligne « > **Programme officiel** », avec son nom pour les lecteurs d'écran et l'ouverture dans un nouvel onglet.

**Simule** : aucune : vrai moteur markdown-it, registre écrit dans le test.

<details><summary>Les tests</summary>

- puts a link icon to the official text right after its citation
- links each cited text of the line
- warns about a « Programme officiel » line that cites no known text
- leaves alone a citation outside the « Programme officiel » line
- links nothing without the registry

</details>

## Lecture à voix haute (voix libres vérifiées)

### `src/speech/domain/__tests__/licence.spec.ts` (15)

**Vérifie** : Les licences des voix : lecture de la fiche (MODEL_CARD) de chaque voix Piper, identifiant SPDX, refus d'une licence non libre, changée, illisible, ou d'une voix affinée à partir d'une autre.

**Simule** : fiches écrites dans le test.

<details><summary>Les tests</summary>

- reads the licence, the dataset and how the voice was trained
- names the voice a fine-tuned voice comes from
- leaves out what the card does not say
- turns the wording of a card into an SPDX identifier
- reads a Creative Commons address
- keeps an SPDX identifier as it is
- does not guess an unknown wording
- accepts a free voice trained from scratch whose licence is the declared one
- refuses a card without licence
- refuses a wording it cannot read
- refuses a licence that is not free for this site
- refuses a licence other than the declared one (the card changed)
- refuses a voice fine-tuned from another one, whose own licence is not proven
- refuses a card that does not say how the voice was trained
- writes every message in French, with the name of the voice

</details>

### `src/speech/domain/__tests__/voice.spec.ts` (12)

**Vérifie** : Le registre des voix `config/voices.json` : révision figée, licences acceptées, genres, vitesses, mots des formules, modèles exclus ; le vrai registre est valide.

**Simule** : registres écrits dans le test, et le vrai fichier.

<details><summary>Les tests</summary>

- reads a valid registry
- accepts the registry of the site
- gives the address of a file of the pinned revision
- refuses a revision that is not a full commit (a branch can move)
- refuses a voice whose model is not in the registry
- refuses a model whose declared licence is not allowed
- refuses an unknown gender and two voices with the same id
- needs the natural pace among the speeds, and a positive length of sentence
- needs a credited engine
- reads the timbre of a deeper voice, within what still sounds natural
- refuses a model also listed as excluded
- groups the voices for the menu: women, men, then the others

</details>

### `src/speech/domain/__tests__/pitch.spec.ts` (6)

**Vérifie** : La hauteur d'une voix (autocorrélation) et le genre qu'on en déduit (homme, femme, autre).

**Simule** : sons purs (sinusoïdes) calculés dans le test.

<details><summary>Les tests</summary>

- finds the pitch of a low voice
- finds the pitch of a high voice
- finds nothing in silence
- calls a low voice a man, a high voice a woman, and anything between another voice
- finds a pure tone clearer than the same tone with breath in it
- finds nothing in silence

</details>

### `src/speech/domain/__tests__/phonemes.spec.ts` (4)

**Vérifie** : Les phonèmes d'une phrase changés en numéros de la voix (début, remplissage, fin).

**Simule** : table de phonèmes écrite dans le test.

<details><summary>Les tests</summary>

- frames the phonemes as Piper expects: start, pad after each, end
- leaves out a phoneme the voice does not know
- keeps the spaces between words
- needs the start, end and pad symbols of the voice

</details>

### `src/speech/domain/__tests__/speechText.spec.ts` (6)

**Vérifie** : Le découpage du texte en phrases lues une à une (nombres décimaux, abréviations, phrases trop longues).

**Simule** : aucune.

<details><summary>Les tests</summary>

- cuts a text after each end of sentence
- keeps decimal numbers and abbreviations of one letter whole
- cuts a sentence that is too long between words
- gathers the spaces and drops what is empty
- says where each piece sits in the flattened text
- keeps the places of the parts of a sentence cut between words

</details>

### `src/speech/domain/__tests__/codeSpeech.spec.ts` (3)

**Vérifie** : Le code écrit dans le texte dit comme par un professeur : « chat point se déplacer », méthodes spéciales sans leurs underscores, nom privé avec « underscore » ou « double underscore ».

**Simule** : aucune (vrais mots de config/reading-aloud.json).

<details><summary>Les tests</summary>

- says a call on an object as a teacher says it
- says a special method without its underscores, a private name with its underscore
- says an assignment, a call with its arguments and starred parameters

</details>

### `src/speech/domain/__tests__/plainSpeech.spec.ts` (10)

**Vérifie** : Le texte courant dit comme par une personne : unités en mots (au singulier sous 2), grands nombres d'un seul tenant, indices et exposants écrits (M_t, 10⁸, R₁), lettres grecques et signes collés nommés, étoiles et icônes tues.

**Simule** : aucune (vrais mots de config/reading-aloud.json).

<details><summary>Les tests</summary>

- says a unit after a number in full words, singular below 2
- says a unit standing alone after « en » or in brackets
- says a unit standing alone after « de », « à » or « par »
- says an index written with an underscore as people say it (M_t is « M t »)
- says a Greek letter or an integral sign stuck to other signs by its name
- says the small raised and lowered figures written in a drawing (10⁸, e⁴, R₁)
- leaves out the stars written before a word (*args, **kwargs)
- keeps a big number whole, and a decimal one as it is
- says the symbols standing alone and leaves out the icons
- leaves a letter that is not a unit alone

</details>

### `src/speech/domain/__tests__/mathSpeech.spec.ts` (14)

**Vérifie** : Les formules lues comme par un professeur, écrites avec KaTeX comme dans les cours : puissances, « le tout », fonctions, fractions, racines, sommes, intégrales, limites, vecteurs, matrices.

**Simule** : aucune (vrai KaTeX).

<details><summary>Les tests</summary>

- reads powers, sums and equalities
- reads a group in brackets raised to a power with « le tout »
- reads a function applied to a value: f(x), f′(x), cos(2x), ln x
- reads a short fraction « a sur b », a long one with its pauses
- reads roots
- reads sums, integrals and limits as a teacher says them
- reads vectors, bars, hats, Greek letters, and indices as people say them (« M t », « tau max »)
- reads an absolute value and a matrix
- reads a decimal number as it is written, and leaves out the TeX source
- reads degrees after a number, singular below 2 as French wants
- pauses between two formulas written side by side
- reads a bracket taken between two bounds, and the functions u, v of a course
- reads the coordinates of a point with a pause, not « point-virgule »
- reads an unknown symbol as it is

</details>

### `src/speech/domain/__tests__/playback.spec.ts` (8)

**Vérifie** : L'état de la lecture : démarrer, pause, passage suivant ou précédent, barre de progression déplacée, fin du cours.

**Simule** : aucune.

<details><summary>Les tests</summary>

- starts at the first block, or at the one asked
- does not start on a course with nothing to read
- goes to the next block when one ends, and stops after the last
- pauses and resumes at the same block
- moves back and forth without leaving the course
- jumps to the block chosen on the bar, keeping a pause, without leaving the course
- stops from any state
- ignores what makes no sense in the current state

</details>

### `src/speech/application/__tests__/readAloud.spec.ts` (16)

**Vérifie** : La lecture d'un cours phrase par phrase : ordre, téléchargement de la voix, pause, saut, barre déplacée pendant une pause, autre voix ou vitesse, arrêt, erreur, phrase entendue, aparté « Facile à lire » puis reprise, timbre d'une voix.

**Simule** : faux moteur de voix et fausse sortie audio (`vi.fn`).

<details><summary>Les tests</summary>

- reads the blocks one sentence at a time, in order, then stops
- loads the voice before reading, and says how far the download is
- pauses and resumes the sound being played
- jumps to the next block at once, without playing the rest of the current one
- moves to the block chosen on the bar and reads from there
- stays paused after moving on the bar, and reads from there when resumed
- reads the current block again with another voice or speed
- stops the sound and forgets the course
- stops and reports an error when the voice cannot be loaded
- says which sentence of which block is heard, by its place in the text
- reads an aside (an easy-to-read box), then takes the course back at the sentence it left
- leaves a paused course paused after an aside, ready to go on from the same sentence
- reads an aside alone when no course is being read, then stops
- gives a voice its timbre: computed faster, played lower, so it lasts as long
- stops everything, the course left for an aside included
- leaves a silence between two sentences and a longer one after a block

</details>

### `src/speech/application/__tests__/listeningPreferences.spec.ts` (4)

**Vérifie** : La voix et la vitesse choisies, gardées dans le navigateur.

**Simule** : faux `localStorage`.

<details><summary>Les tests</summary>

- starts with the first voice at the natural pace
- gives back the voice and speed saved
- falls back on the defaults for a voice or speed no longer offered, or a damaged save
- has nothing to offer without voices

</details>

### `src/speech/infrastructure/__tests__/piperSynthesizer.spec.ts` (9)

**Vérifie** : Une voix Piper : configuration, phonèmes d'eSpeak NG, entrées du modèle (vitesse, lecteur), silence.

**Simule** : faux ONNX Runtime et faux eSpeak NG.

<details><summary>Les tests</summary>

- reads what the voice needs to speak
- refuses a configuration without phoneme table
- returns the phonemes printed by eSpeak NG for one text
- loads eSpeak NG again when a run breaks it (it wears out after about a hundred texts)
- loads eSpeak NG again after the number of texts asked, before it wears out
- gives up when a freshly loaded eSpeak NG breaks too
- feeds the phoneme ids, the speed and the reader to the model
- refuses a reader the model does not have
- gives silence for a text without any sound

</details>

### `src/speech/infrastructure/__tests__/workerSpeechEngine.spec.ts` (4)

**Vérifie** : Le moteur de la page : adresses du modèle (révision figée) et du moteur servis par le site, progression, son d'une phrase, échec.

**Simule** : faux worker.

<details><summary>Les tests</summary>

- asks for the model and its configuration at the pinned revision, and the engine, all served by the site
- passes on how far the download is
- returns the sound of a sentence, read by the reader of the voice
- rejects when the worker fails

</details>

### `src/speech/infrastructure/build/__tests__/nodeSpeech.spec.ts` (2)

**Vérifie** : Le vrai moteur (ONNX Runtime Web et eSpeak NG) dans Node, avec un modèle minuscule (fixtures/tiny-piper.onnx) qui renvoie ce qu'il reçoit.

**Simule** : modèle ONNX de 288 octets à la place d'une vraie voix.

<details><summary>Les tests</summary>

- phonemizes French with eSpeak NG and runs the model with the reader asked
- reads twice as fast when asked

</details>

### `src/speech/infrastructure/build/__tests__/voiceTasks.spec.ts` (10)

**Vérifie** : Les contrôles de `tools/voices.ts` : fiches à la révision figée, index des voix, téléchargement avec empreinte MD5, genre mesuré.

**Simule** : faux `fetch`, disque en mémoire, sons purs.

<details><summary>Les tests</summary>

- reads the card of each model at the pinned revision
- reports a card that changed
- accepts models and readers present at the revision
- reports a missing model and a missing reader
- downloads the model and its configuration under the names served by the site
- keeps a file already there with the right digest
- refuses a file whose digest is not the one of the index
- reports a voice declared as a man that sounds like a woman
- measures a voice with its timbre, as the visitor hears it
- measures every reader of a model for a survey, after the voices of the site

</details>

### `src/speech/ui/__tests__/speakableBlocks.spec.ts` (17)

**Vérifie** : Les morceaux d'un cours lus à voix haute : ordre, formules en mots, dessins, schémas et tableaux décrits, mots du glossaire, blocs « Facile à lire » à part, place de la phrase lue dans la page.

**Simule** : page en jsdom.

<details><summary>Les tests</summary>

- reads headings, paragraphs and items in the order of the page, each ending with a stop
- reads an item once, without the list nested in it
- reads an item made of paragraphs paragraph by paragraph
- does not read the table of contents placed in the text
- does not read code, buttons, nor a closed part
- reads a formula in words, not its TeX source nor its drawing
- describes a diagram by its boxes and arrows, from its source
- describes a drawing by its text
- explains a table line by line, with the words of its columns
- reads a formula on its own line
- leaves out the parts asked, such as the boxes « Facile à lire »
- reads a word of the glossary, not its definition
- leaves out the headers of a course and the numbers of the sections
- says units, code and symbols of the running text as a person does
- waits longer after a heading than after a paragraph or an item
- finds in the page the sentence heard, formulas included
- keeps the element of each piece, to show which one is heard

</details>

### `src/speech/ui/__tests__/voiceLabels.spec.ts` (2)

**Vérifie** : Les licences et vitesses écrites à la française.

**Simule** : aucune.

<details><summary>Les tests</summary>

- writes a licence as people write it
- writes a speed the French way

</details>

### `src/speech/domain/__tests__/diagramSpeech.spec.ts` (7)

**Vérifie** : Un schéma Mermaid décrit à partir de sa source : cases, sens, flèches et leurs étiquettes, classes, messages.

**Simule** : aucune.

<details><summary>Les tests</summary>

- describes a flowchart: its boxes, its direction and where each arrow goes
- says the label of an arrow, the dotted links, and joins boxes written with &
- does not say the title a diagram gets when its author wrote none
- starts with the title written for the diagram
- says who inherits from whom in a class diagram
- says who sends what to whom in a sequence diagram
- describes any other diagram by the text of its image

</details>

### `src/speech/domain/__tests__/spokenWords.spec.ts` (3)

**Vérifie** : Les mots dits à la place de ce qui se voit (config/reading-aloud.json) : formules, tableaux, dessins, hauteur de la phrase lue.

**Simule** : aucune.

<details><summary>Les tests</summary>

- accepts the words of the site
- reports each missing word, and a height outside the screen
- puts the values in the template

</details>

### `src/speech/domain/__tests__/tableSpeech.spec.ts` (3)

**Vérifie** : Un tableau expliqué, pas lu case par case : taille, légende, colonnes, puis chaque ligne en phrase.

**Simule** : aucune.

<details><summary>Les tests</summary>

- says the size, the caption and the columns before the lines
- says an empty cell, and a table of one line
- lists the values of a table without heading line

</details>

### `src/speech/ui/__tests__/easyReadButtons.spec.ts` (2)

**Vérifie** : Le petit bouton de lecture de chaque bloc « Facile à lire ».

**Simule** : page en jsdom.

<details><summary>Les tests</summary>

- puts a play button in the title of each box « Facile à lire », and only there
- opens the box and reads it, without the press closing it again

</details>

### `src/speech/ui/__tests__/followReading.spec.ts` (5)

**Vérifie** : La phrase lue gardée aux trois quarts de la hauteur de l'écran, et la pause quand on fait défiler la page à la main.

**Simule** : événements de la souris, du doigt et du clavier (jsdom).

<details><summary>Les tests</summary>

- brings the sentence heard to three quarters of the screen, counted from the bottom
- leaves the page still while the sentence is close to its place
- knows the keys that scroll the page
- leaves out typing in a field, and space on a button
- pauses on the wheel, a finger or a scrolling key, and stops listening when asked

</details>

### `src/speech/application/__tests__/readingAloudSwitch.spec.ts` (2)

**Vérifie** : La lecture à voix haute coupée par l'admin (`config/site.json`) : la page publiée le dit, et le site ne propose alors aucun bouton de lecture.

**Simule** : document jsdom.

<details><summary>Les tests</summary>

- marks the page so that it offers no reading aloud
- allows reading aloud unless the published page says otherwise

</details>

### `src/speech/ui/__tests__/easyReadPlayGeometry.spec.ts` (3)

**Vérifie** : Le triangle ▶ des boutons de lecture du texte facile à lire : dessiné sans caractère de police, centré dans son cercle, centre de gravité au centre.

**Simule** : lit le vrai fichier CSS ; bouton ajouté dans jsdom.

<details><summary>Les tests</summary>

- draws no text glyph, so the font cannot move the triangle
- centres the box of the triangle in the circle
- puts the centre of gravity of the triangle on the centre of the circle

</details>

# 3. Contrôles sans tests écrits

- **Construction stricte** (`build-content --strict --check-diagrams`) : relit tous les cours comme pour la publication ; échoue sur un en-tête invalide, une image manquante, un titre mal hiérarchisé ou un schéma Mermaid qui ne se dessine pas ou n'est pas centré.
- **Types** (`vue-tsc`) et **style** (`eslint`, `oxlint`) du code du site.
