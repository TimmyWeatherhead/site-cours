/** The instruction to give an AI assistant for one document, as plain text to copy. */
import type { AssistantTask, DocumentMap } from '../domain/documentMap.ts'
import type { DocumentSheet, ProjectView } from './projectView.ts'

const TASKS: Readonly<Record<AssistantTask, string>> = {
  draft: 'Rédige une première version complète à partir des documents joints.',
  prepare:
    'Prépare la trame et la liste des questions à poser sur le terrain. N’écris aucun résultat de mesure, d’essai ou de visite : laisse un champ vide.',
  check:
    'Le document joint vient d’une autre entreprise. Compare-le aux documents d’entrée, exigence par exigence, et liste les écarts. Ne le réécris pas.',
}

const RULES = [
  'Règles :',
  '- Utilise seulement les faits des documents joints. Une information absente s’écrit « À CONFIRMER », avec la personne à interroger.',
  '- Donne à chaque exigence une valeur, une unité et un moyen de la vérifier.',
  '- Après chaque chiffre, indique le document d’où il vient.',
  '- Termine par trois listes : points À CONFIRMER, contradictions trouvées, décisions à prendre par la personne qui valide.',
]

export function draftingBrief(
  map: DocumentMap,
  view: ProjectView,
  sheet: DocumentSheet,
  courseTitles: ReadonlyMap<string, string>,
): string {
  const { document } = sheet.line
  const names = (ids: readonly string[]) =>
    ids.map((id) => map.actors.find((actor) => actor.id === id)?.name ?? id).join(', ') ||
    'personne'
  const gates = view.phases.filter((phase) => phase.gate.evidence.includes(sheet.line))
  const courses = map.courses.filter(
    ({ id }) => document.courses.includes(id) && courseTitles.has(id),
  )
  const paragraphs = [
    [
      `Document : ${document.title}`,
      `But : ${document.purpose}`,
      ...(view.type
        ? [`Type de projet : ${view.type.name}. À surveiller : ${view.type.watch}`]
        : []),
    ],
    [`Ta tâche : ${TASKS[document.assistant]}`],
    [
      `Rédige : ${names([document.author])}. Contribue : ${names(document.contributors)}. Valide : ${names([document.approver])}. Reçoit : ${names(document.recipients)}.`,
      ...(document.deadline ? [`Délai : ${document.deadline}.`] : []),
    ],
    [
      'Documents d’entrée à joindre :',
      ...(sheet.inputs.length > 0
        ? sheet.inputs.map((line) => `- ${line.document.title} : ${line.document.purpose}`)
        : ['- aucun, ce document ouvre le projet']),
    ],
    [
      ...(sheet.uses.length > 0
        ? [`Il servira à : ${sheet.uses.map((line) => line.document.title).join(', ')}.`]
        : []),
      ...gates.map(({ gate }) => `Il est une preuve du jalon « ${gate.name} » : ${gate.question}`),
    ],
    courses.length > 0
      ? [
          'Méthode à suivre :',
          ...courses.map(({ id, why }) => `- « ${courseTitles.get(id)} ». ${why}`),
        ]
      : [],
    RULES,
  ]
  return paragraphs
    .filter((lines) => lines.length > 0)
    .map((lines) => lines.join('\n'))
    .join('\n\n')
}
