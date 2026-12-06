/**
 * The page follows the voice (asked by Timmy on 6 December 2026): the
 * sentence heard is lit up in the colours of the site and kept at three
 * quarters of the height of the screen, counted from the bottom; scrolling
 * the page by hand (wheel, finger, keys, scroll bar) pauses the reading.
 * The heights and keys are settings (config/reading-aloud.json, "follow").
 */
import type { FollowSettings } from '../domain/spokenWords.ts'

/** Name of the highlight of the sentence heard (speech.css, ::highlight). */
export const SENTENCE_HIGHLIGHT = 'speaking-sentence'

/**
 * How far to scroll so that a sentence whose top is at `top` (pixels from
 * the top of the screen) sits at its place; 0 while it is close enough.
 */
export function followDistance(top: number, screenHeight: number, follow: FollowSettings): number {
  const place = screenHeight * (1 - follow.fromBottom)
  const distance = top - place
  return Math.abs(distance) <= screenHeight * follow.tolerance ? 0 : Math.round(distance)
}

/** Where a key was pressed: on a field, a key types; on a button, space presses it. */
interface KeyTarget {
  readonly localName?: string
  readonly isContentEditable?: boolean
}

const TYPING = new Set(['input', 'textarea', 'select'])

/** A key that scrolls the page, pressed outside a field or a button. */
export function isScrollKey(
  key: string,
  target: KeyTarget | null,
  follow: FollowSettings,
): boolean {
  if (!follow.scrollKeys.includes(key)) return false
  const name = target?.localName ?? ''
  if (TYPING.has(name) || target?.isContentEditable) return false
  return !(key === ' ' && name === 'button')
}

/** Lights up a range with the highlight API, where the browser has it. */
export function lightUp(range: Range | undefined): void {
  const highlights = (globalThis as { CSS?: { highlights?: Map<string, unknown> } }).CSS?.highlights
  const Highlight = (globalThis as { Highlight?: new (...ranges: Range[]) => unknown }).Highlight
  if (!highlights || !Highlight) return
  if (range) highlights.set(SENTENCE_HIGHLIGHT, new Highlight(range))
  else highlights.delete(SENTENCE_HIGHLIGHT)
}

/**
 * Calls `pause` when the reader scrolls by hand. Scrolling done by the page
 * itself (to follow the voice) is not a hand: it never reaches these events.
 */
export function onManualScroll(follow: FollowSettings, pause: () => void): () => void {
  const options = { passive: true } as const
  const byHand = () => pause()
  const byKey = (event: KeyboardEvent) => {
    if (isScrollKey(event.key, event.target as KeyTarget | null, follow)) pause()
  }
  // A press on the scroll bar: right of the page, outside its content.
  const byBar = (event: PointerEvent) => {
    if (event.clientX >= document.documentElement.clientWidth) pause()
  }
  window.addEventListener('wheel', byHand, options)
  window.addEventListener('touchmove', byHand, options)
  window.addEventListener('keydown', byKey)
  window.addEventListener('pointerdown', byBar, options)
  return () => {
    window.removeEventListener('wheel', byHand)
    window.removeEventListener('touchmove', byHand)
    window.removeEventListener('keydown', byKey)
    window.removeEventListener('pointerdown', byBar)
  }
}
