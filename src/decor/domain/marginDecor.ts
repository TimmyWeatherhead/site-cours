/**
 * The decoration of the free margins on wide screens: the name of the
 * author on the left, the Fibonacci gears on the right. A margin exists only
 * where the column of the page leaves enough room; the gears turn with the
 * vertical scroll of the page.
 */

export interface ScrollState {
  readonly scrollTop: number
  readonly scrollHeight: number
  readonly viewportHeight: number
}

/** Course of the gears from the top to the bottom of the page. */
export interface GearTravel {
  /** Share of a turn already done at the top of the page. */
  readonly start: number
  /** Turns done from the top to the bottom of a long page. */
  readonly turns: number
  /** Screen heights to scroll for one turn at least: a short page turns less, never faster. */
  readonly screensPerTurn: number
}

export interface PageLayout {
  readonly viewportWidth: number
  /** Left edge of the content, after the side bar when it is open. */
  readonly contentStart: number
  /** Edges of the column of the page (its <main>). */
  readonly column: { readonly left: number; readonly right: number }
}

export interface Margin {
  readonly start: number
  readonly width: number
}

export interface FreeMargins {
  readonly left: Margin | undefined
  readonly right: Margin | undefined
}

/** 0 at the top of the page, 1 at the bottom. */
export function scrollProgress({ scrollTop, scrollHeight, viewportHeight }: ScrollState): number {
  const room = scrollHeight - viewportHeight
  if (room <= 0) return 0
  return Math.max(0, Math.min(1, scrollTop / room))
}

/** Turns of the gears from the top to the bottom of this page, as far as its height allows. */
export function turnsOverPage(page: ScrollState, travel: GearTravel): number {
  const screens = Math.max(0, page.scrollHeight - page.viewportHeight) / page.viewportHeight
  return Math.min(travel.turns, screens / travel.screensPerTurn)
}

/** Turns done where the reader is in the page. */
export function contactProgress(page: ScrollState, travel: GearTravel): number {
  return travel.start + scrollProgress(page) * turnsOverPage(page, travel)
}

export function freeMargins(layout: PageLayout, minimumWidth: number): FreeMargins {
  return {
    left: marginBetween(layout.contentStart, layout.column.left, minimumWidth),
    right: marginBetween(layout.column.right, layout.viewportWidth, minimumWidth),
  }
}

function marginBetween(start: number, end: number, minimumWidth: number): Margin | undefined {
  const width = end - start
  return width >= minimumWidth ? { start, width } : undefined
}
