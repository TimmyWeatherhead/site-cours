/**
 * What is said in place of what is seen (config/reading-aloud.json, reserved
 * to the admin): the words of the formulas, the explanation of a table, the
 * description of a drawing or of a diagram, and how the page follows the
 * voice. The sentences are templates: « {x} au carré » gets its {x} when it
 * is read. A missing word is reported, never guessed.
 */
export type Template = string

export interface MathWords {
  readonly operators: Readonly<Record<string, string>>
  /** Greek letters by their name. */
  readonly letters: Readonly<Record<string, string>>
  /** cos, ln… by their name; they are followed by « de ». */
  readonly functions: Readonly<Record<string, string>>
  /** Single letters read as a function when a bracket follows: f(x) is « f de x ». */
  readonly functionLetters: readonly string[]
  /** Mark above a letter (vector, bar, hat), by its symbol. */
  readonly accents: Readonly<Record<string, Template>>
  readonly squared: Template
  readonly cubed: Template
  readonly power: Template
  readonly prime: Template
  readonly second: Template
  readonly subscript: Template
  /** A group in brackets raised to a power: « x plus 1, le tout ». */
  readonly grouped: Template
  readonly fraction: Template
  /** A fraction whose top or bottom has several terms. */
  readonly longFraction: Template
  readonly squareRoot: Template
  readonly longSquareRoot: Template
  readonly root: Template
  readonly apply: Template
  readonly longApply: Template
  readonly absolute: Template
  readonly sum: Template
  readonly sumFrom: Template
  readonly integral: Template
  readonly integralFrom: Template
  readonly limit: Template
  readonly table: Template
  readonly tableRow: Template
  readonly tableRowJoin: string
  readonly matrix: Template
  /** Said when a formula cannot be read (no MathML beside it). */
  readonly formula: string
}

export interface TableWords {
  readonly intro: Template
  readonly introOneRow: Template
  readonly caption: Template
  readonly headers: Template
  readonly row: Template
  readonly rowWithoutHeaders: Template
  readonly pair: Template
  readonly empty: string
}

export interface DrawingWords {
  readonly image: Template
  readonly diagram: Template
  readonly flowchartIntro: Template
  readonly directions: Readonly<Record<string, string>>
  readonly leadsTo: Template
  readonly leadsToLabelled: Template
  readonly dotted: Template
  readonly target: Template
  readonly and: string
  readonly classIntro: Template
  readonly inherits: Template
  readonly composes: Template
  readonly aggregates: Template
  readonly uses: Template
  readonly message: Template
}

export interface FollowSettings {
  /** Height of the sentence heard, from the bottom of the screen (0.75: three quarters up). */
  readonly fromBottom: number
  /** How far (share of the height) the sentence may drift before the page moves. */
  readonly tolerance: number
  /** Keys that scroll the page: pressed while reading, they pause it. */
  readonly scrollKeys: readonly string[]
}

export interface SpokenWords {
  readonly math: MathWords
  readonly table: TableWords
  readonly drawing: DrawingWords
  readonly follow: FollowSettings
}

export interface SpokenWordsReading {
  readonly words: SpokenWords
  /** In French; empty when the file is valid. */
  readonly problems: readonly string[]
}

type Fields = Record<string, unknown>
const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const fieldsOf = (value: unknown): Fields => (isFields(value) ? value : {})
const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const dictionary = (value: unknown): Record<string, string> =>
  Object.fromEntries(
    Object.entries(fieldsOf(value))
      .filter(([key]) => !key.startsWith('$'))
      .map(([key, entry]) => [key, text(entry)]),
  )

/** Fills the {names} of a template; a name without value is left out. */
export function fill(
  template: Template,
  values: Readonly<Record<string, string | number>>,
): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => String(values[name] ?? ''))
}

const MATH_MAPS = ['operators', 'letters', 'functions', 'accents'] as const
const TABLE_KEYS = [
  'intro',
  'introOneRow',
  'caption',
  'headers',
  'row',
  'rowWithoutHeaders',
  'pair',
  'empty',
] as const
const DRAWING_KEYS = [
  'image',
  'diagram',
  'flowchartIntro',
  'leadsTo',
  'leadsToLabelled',
  'dotted',
  'target',
  'and',
  'classIntro',
  'inherits',
  'composes',
  'aggregates',
  'uses',
  'message',
] as const
const MATH_KEYS = [
  'squared',
  'cubed',
  'power',
  'prime',
  'second',
  'subscript',
  'grouped',
  'fraction',
  'longFraction',
  'squareRoot',
  'longSquareRoot',
  'root',
  'apply',
  'longApply',
  'absolute',
  'sum',
  'sumFrom',
  'integral',
  'integralFrom',
  'limit',
  'table',
  'tableRow',
  'tableRowJoin',
  'matrix',
  'formula',
] as const

function words<K extends string>(
  section: string,
  raw: Fields,
  keys: readonly K[],
  problems: string[],
): Record<K, string> {
  const found = {} as Record<K, string>
  for (const key of keys) {
    found[key] = text(raw[key])
    if (!found[key]) problems.push(`${section}.${key} : mot manquant.`)
  }
  return found
}

export function readSpokenWords(json: unknown): SpokenWordsReading {
  const problems: string[] = []
  const root = fieldsOf(json)
  const rawMath = fieldsOf(root.math)
  const maps = Object.fromEntries(
    MATH_MAPS.map((key) => [key, dictionary(rawMath[key])]),
  ) as Record<(typeof MATH_MAPS)[number], Record<string, string>>
  for (const key of MATH_MAPS)
    if (Object.keys(maps[key]).length === 0) problems.push(`math.${key} : liste vide.`)
  const functionLetters = Array.isArray(rawMath.functionLetters)
    ? rawMath.functionLetters.map(text).filter(Boolean)
    : []
  const math: MathWords = {
    ...maps,
    functionLetters,
    ...words('math', rawMath, MATH_KEYS, problems),
  }
  const rawDrawing = fieldsOf(root.drawing)
  const drawing: DrawingWords = {
    ...words('drawing', rawDrawing, DRAWING_KEYS, problems),
    directions: dictionary(rawDrawing.directions),
  }
  const rawFollow = fieldsOf(root.follow)
  const follow: FollowSettings = {
    fromBottom: typeof rawFollow.fromBottom === 'number' ? rawFollow.fromBottom : Number.NaN,
    tolerance: typeof rawFollow.tolerance === 'number' ? rawFollow.tolerance : Number.NaN,
    scrollKeys: Array.isArray(rawFollow.scrollKeys) ? rawFollow.scrollKeys.map(text) : [],
  }
  if (!(follow.fromBottom > 0 && follow.fromBottom < 1))
    problems.push('follow.fromBottom : une part de la hauteur de l’écran, entre 0 et 1.')
  if (!(follow.tolerance >= 0 && follow.tolerance < 1))
    problems.push('follow.tolerance : une part de la hauteur de l’écran, entre 0 et 1.')
  return {
    words: {
      math,
      table: words('table', fieldsOf(root.table), TABLE_KEYS, problems),
      drawing,
      follow,
    },
    problems,
  }
}
