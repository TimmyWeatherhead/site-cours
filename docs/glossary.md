# Glossaire français ↔ anglais

Le code est en anglais, l'interface en français. Ce tableau fait foi.

## Acteurs

Deux acteurs seulement (cas d'utilisation validés le 1er décembre 2026).

| Français          | Anglais (code) | Définition                                                                               |
| ----------------- | -------------- | ---------------------------------------------------------------------------------------- |
| Visiteur          | Visitor        | Personne qui lit le site, anonyme, sans compte ; ses données restent dans son navigateur |
| Admin             | Admin          | L'auteur des cours ; il agit hors du site, par Git et la CI                              |
| Cas d'utilisation | Use case       | Ce qu'un acteur fait avec le site ou ses outils (V01 à V16, A01 à A09)                   |

## Domaine

| Français           | Anglais (code) | Définition                                                       |
| ------------------ | -------------- | ---------------------------------------------------------------- |
| Matière            | Subject        | Domaine regroupant des chapitres (ex. informatique)              |
| Chapitre           | Chapter        | Regroupement de cours dans une matière                           |
| Cours              | Course         | Un fichier Markdown, unité de lecture                            |
| ID du cours        | Reference      | Identifiant stable du catalogue, ex. Timmy-RDM-BAS-HMOD-001      |
| Tag                | Tag            | Mot-clé libre associé à un cours                                 |
| Série              | Series         | Versions d'un même cours dans un chapitre (ex. débutant, avancé) |
| Brouillon          | Draft          | Cours présent dans le dossier des cours mais non publié          |
| Rapport de contenu | Content report | Avertissements produits au build (fichier, ligne, code)          |
| Niveau             | Level          | Difficulté : débutant à expert                                   |
| Favori             | Favorite       | Cours marqué par le visiteur                                     |
| Annotation         | Annotation     | Note personnelle attachée à un passage                           |
| Surlignage         | Highlight      | Passage mis en évidence par le visiteur                          |
| Progression        | Progress       | Avancement du visiteur dans les cours                            |
| Exercice           | Exercise       | Question ou problème à résoudre                                  |
| Quiz               | Quiz           | Série de questions à choix                                       |
| Flashcard          | Flashcard      | Carte question / réponse de révision                             |
| Tentative          | Attempt        | Réponse d'un visiteur à un exercice                              |

## Niveaux de lecture

| Français            | Anglais (code)    | Définition                                                                                    |
| ------------------- | ----------------- | --------------------------------------------------------------------------------------------- |
| Classe              | Grade             | Année scolaire d'un cours ou du lecteur : 3ème, Seconde… BAC+3 (champ `classe`)               |
| Échelle des classes | Grade scale       | Les classes dans l'ordre, lues dans le champ `classes` de l'index.md racine                   |
| Classe de lecture   | Reader grade      | La classe choisie par le visiteur pour lire un cours, gardée dans son navigateur              |
| Glossaire           | Glossary          | Fichier `glossaire.md` : les mots expliqués, avec une définition par classe                   |
| Apprise en          | Learned at        | Classe où un mot est appris ; il est expliqué aux lecteurs des classes d'avant                |
| Chemin de lecture   | Reading path      | Les cours « Vient de » à lire d'abord, de la classe du lecteur à celle du cours               |
| Approfondissement   | Deep section      | Sous-partie « Approfondissement : … » repliée pour un lecteur d'une classe plus simple        |
| Guide de lecture    | Reading guide     | Le fichier `reading.json` écrit à la publication : classes, prérequis, durées, glossaire      |
| Vitesse de lecture  | Reading pace      | Mots lus par minute pour une classe (config/site.json)                                        |
| Marge de réflexion  | Reflection margin | Part du temps de lecture ajoutée pour réfléchir (0,5 = moitié en plus)                        |
| Mot défini          | Defined term      | Mot du glossaire coloré dans le texte de tout cours, avec sa définition et sa norme           |
| Norme (source)      | Source            | La norme qui définit un mot du glossaire (ligne `source`), montrée sous sa définition         |
| Nuage de mots       | Word cloud        | Fin de cours : les mots définis, à la taille du nombre de fois où le cours les emploie        |
| Lexique             | Lexicon           | Les mêmes mots par ordre alphabétique avec leur définition ; remplace le nuage à l'impression |

## Réglages et maintenance

| Français             | Anglais (code) | Définition                                                                          |
| -------------------- | -------------- | ----------------------------------------------------------------------------------- |
| Réglages du site     | Site config    | Fichier `config/site.json`, réservé à l'admin (CODEOWNERS), lu à chaque publication |
| Mode maintenance     | Maintenance    | `"maintenance": true` : toutes les adresses montrent la page de maintenance         |
| Spirale des hauteurs | Pitch spiral   | Une note = un point : angle = son nom, distance au centre doublée à chaque octave   |
| Partition            | Score          | Notes d'une œuvre du domaine public, jouées par le navigateur (Web Audio)           |
| Aperçu smartphone    | Device preview | `apercu-mobile.html` du serveur de développement : le site dans 3 écrans            |

## Accueil et métiers

| Terme              | Code             | Définition                                                                                    |
| ------------------ | ---------------- | --------------------------------------------------------------------------------------------- |
| Onglets d'accueil  | Home tabs        | ~/Cours (tous les cours), ~/Parcours (chapitres « parcours »), ~/Métiers ; l'en-tête suit     |
| Profils métier     | Career profiles  | Fichier `metiers.md` de Cours : secteurs, fonctions (par famille) et postes, avec leurs cours |
| Famille            | Family           | Grand domaine des fonctions dans le menu : Industrie, Numérique                               |
| Sous-famille       | Subfamily        | Sous-domaine d'une famille : Acquisition et Production dans Industrie                         |
| Classe visée       | Target grade     | Classe la plus haute d'un poste : un cours plus difficile est remplacé par ses prérequis      |
| Cours essentiel    | Essential step   | Cours nommé par le secteur, la fonction ou le poste, et non seulement lu avant                |
| Feuille de route   | Roadmap          | Les cours d'un métier dans l'ordre où les lire, par classe ; vue des smartphones et du papier |
| Graphe en couches  | Layered graph    | Une bande par classe, la plus simple en bas, les prérequis reliés, le métier en haut          |
| Métiers déclarés   | Declared careers | Champ `metiers` d'un cours : il rejoint seul ces métiers, sans toucher `metiers.md`           |
| Fiches du métier   | Career sheets    | Tips des matières et classes de la feuille de route, et fiches mémo de ses cours              |
| Cours dans l'ordre | Subject path     | Liste des cours d'une matière, fil par fil, écrite seule dans l'onglet ~/Parcours             |
| Guide des métiers  | Career guide     | Le fichier `careers.json` écrit à la publication, lu seul par l'onglet Métiers                |

## Projet industriel

| Terme               | Code              | Définition                                                                                                  |
| ------------------- | ----------------- | ----------------------------------------------------------------------------------------------------------- |
| Carte des documents | Document map      | Les documents d'un projet industriel, du besoin à la fin de la garantie : `projectMap.json`                 |
| Type de projet      | Project type      | Une sorte de projet (rétrofit, transfert…) : ses caractères, ses documents décisifs, son point à surveiller |
| Caractère           | Trait             | Ce que le projet comporte (chantier, robot, revente…) et qui rend un document utile                         |
| Phase               | Phase             | Une étape du projet, close par une décision                                                                 |
| Décision            | Gate              | Question à trancher pour passer à la phase suivante, avec celui qui décide et les documents qui le prouvent |
| Document décisif    | Decisive document | Document marqué ★ : s'il est raté, le projet l'est aussi                                                    |
| Document fait       | Document done     | Case cochée par le visiteur, gardée dans son navigateur, à part pour chaque type de projet                  |
| Fil principal       | Main thread       | Les documents qui mènent du besoin à la mise en service, chacun écrit à partir du précédent                 |
| Tâche de l'IA       | Assistant task    | Ce qu'une IA peut faire d'un document : le rédiger, en préparer la trame ou le contrôler                    |
| Consigne pour l'IA  | Drafting brief    | Texte à copier pour demander un document à une IA                                                           |

## Nouveautés de l'appli installée

| Terme                | Code          | Définition                                                                                        |
| -------------------- | ------------- | ------------------------------------------------------------------------------------------------- |
| Publication          | Site version  | Le fichier `content/version.json` écrit à la publication : commit du site et date de chaque cours |
| Nouveautés           | Release notes | Cours et parcours ajoutés ou mis à jour, et changement du code du site, entre deux publications   |
| Appli installée      | Installed app | Le site ouvert dans sa propre fenêtre (écran d'accueil, application de bureau)                    |
| Fiche « Nouveautés » | Update sheet  | Fiche qui monte du bas : « Mettre à jour » / « Plus tard », ou « Compris » après une visite       |
| Pastille             | Badge         | Nombre de nouveautés sur l'icône de l'appli, là où le système le permet                           |
