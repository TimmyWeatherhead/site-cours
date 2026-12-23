/**
 * The name of the home tab in the header (~/Cours, ~/Parcours, ~/Métiers)
 * takes the room left on the header line. When that room is too narrow, its
 * font gets smaller instead of pushing the header onto one more line (asked
 * by Timmy on 2026-12-06): the header keeps the same number of lines whatever
 * the tab. When even the smallest words would run over the name of the site,
 * the tab goes by its initial: ~/C:, ~/P: or ~/M: (asked by Timmy on 2026-12-23).
 */

/** Smallest size of the tab name, as a fraction of the normal size: still easy to read. */
export const TAB_NAME_MIN_SCALE = 0.75

export interface TabNameRoom {
  /** Normal font size of the name, in px. */
  readonly baseSize: number
  /** Smallest font size allowed, in px. */
  readonly minSize: number
  /** Font size the name has now, in px. */
  readonly currentSize: number
  /** Width left for the name on the header line, in px. */
  readonly available: number
  /** Width the name takes at the current size, in px. */
  readonly natural: number
}

/** The font size, in px, at which the name fills at most the room it has. */
export function fittedFontSize(room: TabNameRoom): number {
  if (room.available <= 0 || room.natural <= 0) return room.currentSize
  const fitting = (room.currentSize * room.available) / room.natural
  return Math.min(room.baseSize, Math.max(room.minSize, fitting))
}

/** How the tab is named: in words (~/Cours) or by its initial (~/C:). */
export type TabNameForm = 'words' | 'initial'

/** The form of the name for its room, `natural` being the width of the words at the normal size. */
export function tabNameForm(room: Pick<TabNameRoom, 'available' | 'natural'>): TabNameForm {
  return room.natural * TAB_NAME_MIN_SCALE > room.available ? 'initial' : 'words'
}

/** The initial of a tab, written like a drive: « Cours » gives « C: ». */
export function tabInitial(label: string): string {
  return `${label.charAt(0)}:`
}
