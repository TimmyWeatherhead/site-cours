/**
 * Report of a content build: what the admin reads in the console and in the
 * CI log, and `build-report.json` to keep or compare two builds.
 *
 * The warnings keep their stable English code; only this report turns each
 * code into a French sentence. An error leaves something out of the site
 * (a course at the root); a warning only points to something to fix.
 */
import type { BuildWarning, BuildWarningCode } from './buildContent.ts'
import type { CatalogDocument } from './contentDocuments.ts'

export const BUILD_REPORT_FILE = 'build-report.json'

export type Severity = 'error' | 'warning'

export interface BuildProblem extends BuildWarning {
  readonly severity: Severity
  /** The code as a French sentence, without the detail. */
  readonly message: string
}

export interface BuildReport {
  readonly generatedAt: string
  readonly publishedCourses: number
  readonly errorCount: number
  readonly warningCount: number
  /** Sorted by file, then by line, so that two reports compare line by line. */
  readonly problems: readonly BuildProblem[]
}

const ERRORS: readonly BuildWarningCode[] = ['course-at-root', 'secret-in-prompt']

const MESSAGES: Readonly<Record<BuildWarningCode, string>> = {
  'unclosed-front-matter': 'En-tête non fermé : il manque la ligne --- de fin',
  'invalid-line': "Ligne d'en-tête illisible",
  'empty-value': 'Champ sans valeur',
  'duplicate-key': 'Champ écrit deux fois',
  'unclosed-list': 'Liste non fermée : il manque ]',
  'invalid-levels': 'Le champ niveaux doit être une liste',
  'level-name-not-one-word': 'Un nom de niveau doit être un seul mot',
  'duplicate-level': 'Niveau déclaré deux fois',
  'invalid-level': 'Niveau illisible',
  'unknown-level': "Niveau absent du champ niveaux de l'index.md racine",
  'reversed-level-range': 'Plage de niveaux inversée',
  'not-a-course': "Fichier sans titre : ce n'est pas un cours, il n'est pas publié",
  'invalid-value': 'Valeur invalide',
  'unknown-field': 'Champ inconnu',
  'unexpected-depth': "Cours hors d'un dossier matière/chapitre",
  'course-at-root': "Cours à la racine du dossier des cours : il n'est pas publié",
  'derived-name': 'Nom déduit du dossier : ajoute nom dans son index.md',
  'duplicate-course-id': 'Identifiant déjà pris : un suffixe est ajouté',
  'series-across-chapters': 'Même série dans plusieurs chapitres',
  'heading-level-skip': 'Niveau de titre sauté',
  'empty-alt-text': 'Image sans texte alternatif',
  'invalid-math': 'Formule illisible',
  'unresolved-link': 'Lien vers un cours introuvable',
  'missing-image': 'Image introuvable',
  'duplicate-image-name': "Une autre image du chapitre porte ce nom : celle-ci n'est pas copiée",
  'invalid-grades': 'Le champ classes doit être une liste de classes',
  'duplicate-grade': 'Classe déclarée deux fois',
  'unknown-grade': "Classe absente du champ classes de l'index.md racine",
  'missing-learned-grade': 'Notion du glossaire sans « apprise en » : elle est ignorée',
  'missing-definition': 'Notion du glossaire sans définition : elle est ignorée',
  'invalid-glossary-line': 'Ligne du glossaire illisible : « - clé : texte » attendu',
  'duplicate-term': 'Notion déjà écrite dans le glossaire',
  'invalid-link': "Lien vers la norme qui n'est pas une adresse https",
  'unknown-career-kind': 'Profil métier : titre « ## Secteur|Fonction|Poste : nom » attendu',
  'unknown-career-key': 'Profil métier : clé inconnue pour ce genre de choix',
  'invalid-career-line': 'Profil métier : ligne illisible, « - clé : valeur » ou lien attendu',
  'missing-family': 'Fonction sans famille : elle est ignorée',
  'duplicate-career': 'Profil métier déjà écrit',
  'unknown-career-course': 'Profil métier : lien vers un cours introuvable',
  'unknown-prompt-key': 'Prompts : clé inconnue (description, en-tête ou prompt)',
  'invalid-prompt-line': 'Prompts : ligne de liste sans « clé : valeur »',
  'invalid-prompt-link': 'Prompts : la ligne « prompt » attend un lien [titre](chemin)',
  'empty-prompt-group': 'Prompts : groupe sans prompt, il n’est pas publié',
  'missing-prompt-file': 'Prompts : fichier introuvable, le prompt n’est pas publié',
  'secret-in-prompt': 'Prompts : secret trouvé, le prompt n’est pas publié',
  'unlinked-official-source':
    'Ligne « Programme officiel » sans texte du registre des sources : aucun lien',
  'invalid-official-sources': 'Registre des sources officielles illisible',
  'invalid-official-source': 'Texte officiel sans identifiant ni citation : il est ignoré',
  'invalid-official-source-url': "Texte officiel dont l'adresse n'est pas https : il est ignoré",
  'unofficial-source-site': "Texte officiel hors des sites de son autorité : il n'est pas lié",
}

const SEVERITY_LABELS: Readonly<Record<Severity, string>> = {
  error: 'erreur',
  warning: 'avertissement',
}

export function createBuildReport(
  catalog: CatalogDocument,
  warnings: readonly BuildWarning[],
): BuildReport {
  const problems = warnings
    .map((warning): BuildProblem => ({
      ...warning,
      severity: ERRORS.includes(warning.code) ? 'error' : 'warning',
      message: MESSAGES[warning.code],
    }))
    .sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line))
  const errorCount = problems.filter((problem) => problem.severity === 'error').length
  return {
    generatedAt: catalog.generatedAt,
    publishedCourses: catalog.subjects
      .flatMap((subject) => subject.chapters)
      .reduce((count, chapter) => count + chapter.courses.length, 0),
    errorCount,
    warningCount: problems.length - errorCount,
    problems,
  }
}

/** Console summary in French, grouped by file, with the total. */
export function formatBuildReport(report: BuildReport): string {
  const lines = [
    `Contenu construit : ${countOf(report.publishedCourses, 'cours publié', 'cours publiés')}.`,
    '',
  ]
  let currentFile: string | undefined
  for (const problem of report.problems) {
    if (problem.file !== currentFile) {
      currentFile = problem.file
      lines.push(problem.file)
    }
    const detail = problem.detail === '' ? '' : ` (${problem.detail})`
    lines.push(
      `  ligne ${problem.line}, ${SEVERITY_LABELS[problem.severity]} : ${problem.message}${detail}`,
    )
  }
  if (report.problems.length > 0) lines.push('')
  lines.push(
    `Total : ${countOf(report.errorCount, 'erreur', 'erreurs')}, ` +
      `${countOf(report.warningCount, 'avertissement', 'avertissements')}.`,
  )
  return lines.join('\n')
}

/** French puts 0 and 1 in the singular. */
function countOf(count: number, singular: string, plural: string): string {
  return `${count} ${count > 1 ? plural : singular}`
}
