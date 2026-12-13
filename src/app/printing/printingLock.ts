/**
 * Printing switched off (config/site.json, « printing »: false, asked by Timmy
 * on 2026-12-06): every published page is marked on its `<html>` tag; then
 * the « Imprimer / PDF » button is gone, the print shortcut does nothing, and
 * the print style shows only a notice instead of the page (printing.css).
 * A browser cannot be kept from a screenshot: this stops printing, not copying.
 */

import { isSwitchedOff, SWITCHED_OFF, switchOff } from '../../config/domain/pageSwitch.ts'

export const PRINTING_ATTRIBUTE = 'data-printing'
export const PRINTING_OFF = SWITCHED_OFF

const PRINT_KEY = 'p'

/** The page `html`, marked so that it cannot be printed. */
export function withPrintingOff(html: string): string {
  return switchOff(html, PRINTING_ATTRIBUTE)
}

/** Whether the published page may be printed. */
export function printingAllowed(root: HTMLElement = document.documentElement): boolean {
  return !isSwitchedOff(PRINTING_ATTRIBUTE, root)
}

/** Ctrl + P, or ⌘ + P on a Mac. */
export function isPrintShortcut(event: KeyboardEvent): boolean {
  return (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === PRINT_KEY
}

/** When printing is off, the print shortcut of the browser does nothing. Returns the way to stop. */
export function lockPrinting(target: Window): () => void {
  const stop = (event: KeyboardEvent) => {
    if (!printingAllowed() && isPrintShortcut(event)) event.preventDefault()
  }
  target.addEventListener('keydown', stop)
  return () => target.removeEventListener('keydown', stop)
}
