/**
 * An exercise inside the text of its course, as the build renders it: a
 * title « Exercice 3 — … », a statement, then a solution the course either
 * folds (`**Solution**` alone on its line, markdownItSolution.ts) or writes
 * after the label in the same paragraph (`**Solution.** …`).
 *
 * The build reads the exercises to list them, the training session reads one
 * again to show it: both go through this file, so they agree.
 */

/** « Exercice 3 (×2) — Division entière »: the words after the dash name the exercise. */
const EXERCISE_TITLE = /^Exercice\s+\d+[^—–]*(?:[—–]\s*(.+))?$/

const FOLDED_SOLUTION = /<details class="solution">\s*<summary>[\s\S]*?<\/summary>/
const WRITTEN_SOLUTION = /<p><strong>Solution\s*\.?\s*<\/strong>/
/** « Difficulté : 3/5 », alone in its paragraph. */
const DIFFICULTY = /<p><strong>Difficulté\s*:\s*([1-5])\/5<\/strong><\/p>\s*/

/**
 * Words of a statement that sends to another exercise, or to the worked
 * example of the course: alone on the page, it could not be solved.
 */
const LEANS_ON_THE_COURSE: readonly RegExp[] = [
  /\bexercices?\s+(?:\d|précédent)/i,
  /\b(?:on|nous)\s+(?:reprend|reprenons)\b/i,
  /\bon garde (?:l['’]|les? |la )/i,
  /(?:^|[.:?!]\s+)(?:reprendre|reprenez|reprenons)\b/i,
  /\bl['’]exemple\b/i,
  /\b(?:ci-dessus|plus haut)\b/i,
  /\bdu cours\b/i,
  /\bla règle \d/,
]
/** « Reprendre le calcul avec 240 mm »: goes on from a question of the same exercise. */
const OWN_FOLLOW_UP =
  /\b(?:reprendre|reprenez|reprenons)\s+(?:le|la|les|ce|cette)\s+(?:\w+\s+){0,1}(?:calculs?|questions?|points?)\b/gi

export interface ExerciseText {
  /** HTML of the statement, without its title nor its difficulty. */
  readonly statement: string
  /** HTML of the solution, without its fold. */
  readonly solution: string
  /** From 1 to 5; null when the course gives none. */
  readonly difficulty: number | null
}

/** True for the title of an exercise, not for « Exercices corrigés ». */
export function isExerciseTitle(title: string): boolean {
  return EXERCISE_TITLE.test(title.trim())
}

/** « Exercice 2 — Tangente et variations » → « Tangente et variations ». */
export function exerciseName(title: string): string {
  return EXERCISE_TITLE.exec(title.trim())?.[1] ?? title.trim()
}

/** The exercise whose title has this anchor; undefined without title or solution. */
export function readExercise(courseHtml: string, anchor: string): ExerciseText | undefined {
  const text = sectionAfter(courseHtml, anchor)
  if (text === undefined) return undefined
  const folded = FOLDED_SOLUTION.exec(text)
  const written = WRITTEN_SOLUTION.exec(text)
  const start = folded ?? written
  if (start === null) return undefined
  const head = text.slice(0, start.index)
  const tail = text.slice(start.index + start[0].length)
  const difficulty = DIFFICULTY.exec(head)?.[1]
  return {
    statement: head.replace(DIFFICULTY, '').trim(),
    solution: (folded ? withoutLastFoldEnd(tail) : `<p>${tail.trimStart()}`).trim(),
    difficulty: difficulty === undefined ? null : Number(difficulty),
  }
}

/** True when the statement needs another exercise or the example of the course. */
export function leansOnTheCourse(statement: string): boolean {
  const words = plainText(statement).replace(OWN_FOLLOW_UP, '')
  return LEANS_ON_THE_COURSE.some((pattern) => pattern.test(words))
}

/** What follows the title `anchor`, up to the next title of the same rank or above. */
function sectionAfter(html: string, anchor: string): string | undefined {
  const title = html.indexOf(` id="${anchor}"`)
  const rank = /<h([1-6])$/.exec(html.slice(Math.max(0, title - 3), title))?.[1]
  if (title === -1 || rank === undefined) return undefined
  const start = html.indexOf(`</h${rank}>`, title)
  if (start === -1) return undefined
  const text = html.slice(start + `</h${rank}>`.length)
  const end = new RegExp(`<h[1-${rank}][ >]`).exec(text)
  return end === null ? text : text.slice(0, end.index)
}

function withoutLastFoldEnd(html: string): string {
  const end = html.lastIndexOf('</details>')
  return end === -1 ? html : html.slice(0, end) + html.slice(end + '</details>'.length)
}

function plainText(html: string): string {
  return html
    .replace(/<span class="katex-mathml">[\s\S]*?<\/span>/g, ' ')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&#39;|&rsquo;/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
}
