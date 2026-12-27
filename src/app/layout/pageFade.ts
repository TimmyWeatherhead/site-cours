/**
 * What « a page fades softly into the next one » means on film (asked by Timmy
 * on 2026-12-27, for tired eyes): no flash darker or lighter than both pages,
 * and no page replaced at once. Used by tools/check-fades.ts, which films the
 * real pages.
 */

/** The brightness of a few points of the screen, from 0 (black) to 255 (white). */
export type FilmFrame = readonly number[]
/** What is wrong, as a code; tools/check-fades.ts says it in French. */
export type FadeProblem = 'flash' | 'abrupt'

/** How far outside the brightness of the two pages a frame may go. */
const FLASH_MARGIN = 12
/** The largest part of the whole change that may happen between two frames. */
const ABRUPT_SHARE = 0.65
const NOTHING = 1

const average = (values: readonly number[]) =>
  values.reduce((total, value) => total + value, 0) / values.length
const change = (from: FilmFrame, to: FilmFrame) =>
  average(from.map((light, point) => Math.abs(light - (to[point] ?? light))))

export function fadeProblems(film: readonly FilmFrame[]): FadeProblem[] {
  const [first] = film
  const last = film[film.length - 1]
  if (!first || !last || change(first, last) < NOTHING) {
    throw new Error('Rien ne change à l’écran : la page n’a pas été quittée.')
  }
  const problems: FadeProblem[] = []
  const ends = [average(first), average(last)]
  const darkest = Math.min(...ends) - FLASH_MARGIN
  const lightest = Math.max(...ends) + FLASH_MARGIN
  if (film.map(average).some((light) => light < darkest || light > lightest)) problems.push('flash')
  const jumps = film.slice(1).map((frame, index) => change(film[index] ?? frame, frame))
  if (Math.max(...jumps) > change(first, last) * ABRUPT_SHARE) problems.push('abrupt')
  return problems
}
