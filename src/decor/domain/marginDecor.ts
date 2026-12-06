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

/** Share of the page between the gears' first and last point of contact. */
export interface GearTravel {
  readonly start: number
  readonly end: number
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

/** Progress of the gears for a progress of the page. */
export function contactProgress(progress: number, travel: GearTravel): number {
  return travel.start + progress * (travel.end - travel.start)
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
