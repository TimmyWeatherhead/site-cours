/**
 * The names of the courses and chapters in the side menu, short enough for
 * one line: « La dérivation : de la vitesse moyenne à la vitesse
 * instantanée » reads « La dérivation », « Fil 1 · Linéarité » reads
 * « 1 · Linéarité ».
 */

/** A title cut in two: what the menu shows, and what follows. */
export interface MenuTitle {
  readonly short: string
  /** The rest of the title, for screen readers and the tooltip; empty if nothing is cut. */
  readonly rest: string
}

const SUBTITLE = /\s+:\s/
const NUMBERED_CHAPTER = /^Fil (?=\d+ · )/

/** The titles of one list, cut before their « : » unless two of them would read the same. */
export function menuTitles(titles: readonly string[]): readonly MenuTitle[] {
  const cut = titles.map((title) => {
    const at = title.search(SUBTITLE)
    return at > 0
      ? { short: title.slice(0, at), rest: title.slice(at) }
      : { short: title, rest: '' }
  })
  return cut.map((title, index) =>
    cut.some((other, position) => position !== index && other.short === title.short)
      ? { short: titles[index]!, rest: '' }
      : title,
  )
}

export function menuChapterName(name: string): string {
  return name.replace(NUMBERED_CHAPTER, '')
}

/** How the menu announces the chapter after: « Fil suivant » for a numbered one. */
export function nextChapterWords(name: string): string {
  return NUMBERED_CHAPTER.test(name) ? 'Fil suivant' : 'Chapitre suivant'
}

/** The name of a chapter cut in two: « Fil 1 », then « Linéarité ». */
export interface ChapterTitle {
  /** « Fil 1 » for a numbered chapter; empty for another one. */
  readonly number: string
  readonly name: string
}

export function chapterTitle(name: string): ChapterTitle {
  if (!NUMBERED_CHAPTER.test(name)) return { number: '', name }
  const [number = '', ...rest] = name.split(' · ')
  return { number, name: rest.join(' · ') }
}
