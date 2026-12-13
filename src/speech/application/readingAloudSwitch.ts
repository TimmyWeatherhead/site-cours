/**
 * Reading aloud switched off (config/site.json, « readingAloud »: false,
 * asked by Timmy on 2026-12-13, like printing): every published page is
 * marked on its `<html>` tag; then the bar « $ écouter », the floating
 * player and the play button of each box « Facile à lire » are gone, and the
 * legal notice credits no voice.
 */
import { isSwitchedOff, switchOff } from '../../config/domain/pageSwitch.ts'

export const READING_ALOUD_ATTRIBUTE = 'data-reading-aloud'

/** The page `html`, marked so that it offers no reading aloud. */
export function withReadingAloudOff(html: string): string {
  return switchOff(html, READING_ALOUD_ATTRIBUTE)
}

/** Whether the published page may be read aloud. */
export function readingAloudAllowed(root: HTMLElement = document.documentElement): boolean {
  return !isSwitchedOff(READING_ALOUD_ATTRIBUTE, root)
}
