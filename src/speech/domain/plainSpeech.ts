/**
 * The running text said as a person says it (config/reading-aloud.json,
 * "plain"): a unit after a number in full words, singular below 2
 * (« 39,0 MPa » is « 39,0 mégapascals », « 1,2 m » « 1,2 mètre »), a big
 * number without its spaces (« 80 800 » is one number, not two), symbols
 * standing alone in words, icons left out.
 *
 * It does not change the text: it returns the replacements, each with its
 * place in the text, so the page can still light up the sentence heard.
 */
export interface PlainWords {
  /** Unit symbol → [singular, plural]. */
  readonly units: Readonly<Record<string, readonly [string, string]>>
  /** Units also said when they stand alone, after one of `unitsAloneAfter` (« en MPa »). */
  readonly unitsAlone: readonly string[]
  readonly unitsAloneAfter: readonly string[]
  /** Symbols said when they stand alone between spaces. */
  readonly words: Readonly<Record<string, string>>
  /** Greek letters standing alone (τ = G γ), by their name. */
  readonly letters: Readonly<Record<string, string>>
  /** Signs said wherever they are, even stuck to a letter (∫u dv); the Greek letters too. */
  readonly anywhere: Readonly<Record<string, string>>
  /** Said before a raised figure: 10⁸ is « 10 puissance 8 ». */
  readonly power: string
  /** ² and ³ after a letter. */
  readonly superscripts: Readonly<Record<string, string>>
  /** Characters never said (a regular expression class). */
  readonly icons: string
}

export interface Replacement {
  readonly start: number
  readonly end: number
  readonly said: string
}

/** Below this, a unit stays singular, as French wants (1,5 mètre, 2 mètres). */
const PLURAL_FROM = 2
/** The unit as said after this number: « 0,24 degré », « 30 degrés ». */
export function unitAfter(number: string, forms: readonly [string, string]): string {
  return Number(number.replace(',', '.')) >= PLURAL_FROM ? forms[1] : forms[0]
}

const RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'
const LOWERED = '₀₁₂₃₄₅₆₇₈₉'
const NUMBER = String.raw`\d(?:[\d   ]*\d)?(?:,\d+)?[${RAISED}]*`
/** ⁻¹² as « moins 12 », ₁ as « 1 ». */
const figures = (small: string, minus: string) =>
  [...small]
    .map((char) =>
      char === '⁻' ? ` ${minus} ` : String(Math.max(RAISED.indexOf(char), LOWERED.indexOf(char))),
    )
    .join('')
    .trim()

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
const longestFirst = (list: readonly string[]) =>
  [...list]
    .sort((a, b) => b.length - a.length)
    .map(escape)
    .join('|')
const digits = (number: string) => number.replace(/[   ]/g, '')

export function plainReplacements(text: string, words: PlainWords): Replacement[] {
  const found: Replacement[] = []
  const free = (start: number, end: number) =>
    found.every((taken) => end <= taken.start || start >= taken.end)
  const add = (start: number, end: number, said: string) => {
    if (end > start && free(start, end)) found.push({ start, end, said })
  }
  const each = (pattern: RegExp, say: (match: RegExpMatchArray) => string | undefined) => {
    for (const match of text.matchAll(pattern)) {
      const said = say(match)
      if (said !== undefined) add(match.index ?? 0, (match.index ?? 0) + match[0].length, said)
    }
  }

  const power = (raised: string) => `${words.power} ${figures(raised, words.words['−'] ?? '-')}`
  const unitNames = Object.keys(words.units)
  if (unitNames.length > 0) {
    each(
      new RegExp(`(${NUMBER})\\s?(${longestFirst(unitNames)})(?![\\p{L}\\d²³⁴])`, 'gu'),
      (match) => {
        const [, whole = '', raised = ''] =
          /^(.*?)([⁰-⁹⁻¹²³]*)$/u.exec(digits(match[1] ?? '')) ?? []
        const forms = words.units[match[2] ?? '']
        if (!forms) return undefined
        const number = raised ? `${whole} ${power(raised)}` : whole
        return `${number} ${raised ? forms[1] : unitAfter(whole, forms)}`
      },
    )
  }
  if (words.unitsAlone.length > 0 && words.unitsAloneAfter.length > 0) {
    const after = longestFirst(words.unitsAloneAfter)
    each(
      new RegExp(`(?<=(?:${after}))(${longestFirst(words.unitsAlone)})(?=[)\\s,.;]|$)`, 'gu'),
      (match) => words.units[match[1] ?? '']?.[1],
    )
    // A unit made of two (rad/mm, N·m) cannot be mistaken for a word: said wherever it stands.
    const compound = words.unitsAlone.filter((unit) => /[/·]/u.test(unit))
    if (compound.length > 0)
      each(
        new RegExp(`(?<=^|[\\s(])(${longestFirst(compound)})(?=[)\\s,.;:]|$)`, 'gu'),
        (match) => words.units[match[1] ?? '']?.[1],
      )
  }
  each(new RegExp(NUMBER, 'gu'), (match) =>
    /[   ]/.test(match[0]) && /^\d{1,3}(?:[   ]\d{3})+(?:,\d+)?$/.test(match[0])
      ? digits(match[0])
      : undefined,
  )
  each(/(?<=\p{L})([²³])(?![⁰-⁹⁻¹²³])/gu, (match) => ` ${words.superscripts[match[1] ?? ''] ?? ''}`)
  each(new RegExp(`(?<=[\\p{L}\\d)])[${RAISED}]+`, 'gu'), (match) => ` ${power(match[0])}`)
  each(new RegExp(`(?<=[\\p{L}\\d)])[${LOWERED}]+`, 'gu'), (match) => ` ${figures(match[0], '')}`)
  each(/(?<=\p{L})\/(?=\p{L})/gu, () => ` ${words.words['/'] ?? '/'} `)
  const alone = { ...words.letters, ...words.words }
  const symbols = Object.keys(alone)
  if (symbols.length > 0)
    each(
      new RegExp(`(?<=^|[\\s(])(${longestFirst(symbols)})(?=[\\s),.;:]|$)`, 'gu'),
      (match) => alone[match[1] ?? ''],
    )
  each(/(?<=[\p{L}\d])_(?=[\p{L}\d])/gu, () => ' ')
  each(/(?<=^|[\s(])\*{1,2}(?=\p{L})/gu, () => '')
  const anywhere = { ...words.letters, ...words.anywhere }
  const signs = Object.keys(anywhere).filter((sign) => [...sign].length === 1)
  if (signs.length > 0)
    each(new RegExp(`(${longestFirst(signs)})`, 'gu'), (match) => {
      const at = match.index ?? 0
      const stuck = (char: string) => /[\p{L}\d]/u.test(char)
      const before = stuck(text.charAt(at - 1)) ? ' ' : ''
      const after = stuck(text.charAt(at + 1)) ? ' ' : ''
      return `${before}${anywhere[match[1] ?? ''] ?? ''}${after}`
    })
  each(/\b[nN]°\s?/gu, (match) => `${words.words[match[0].trim()] ?? match[0]} `)
  if (words.icons) each(new RegExp(words.icons, 'gu'), () => '')
  return found.sort((a, b) => a.start - b.start)
}

/** The text with its replacements made (what the voice says). */
export function applyReplacements(text: string, replacements: readonly Replacement[]): string {
  let said = ''
  let at = 0
  for (const replacement of replacements) {
    said += text.slice(at, replacement.start) + replacement.said
    at = replacement.end
  }
  return said + text.slice(at)
}
