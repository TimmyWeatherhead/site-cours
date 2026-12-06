/**
 * Each box « Facile à lire » gets its own small play button in its title
 * (asked by Timmy on 6 December 2026). It reads the box with the voice and
 * the speed chosen on the page; the course being read stops for it, then
 * goes on from where it was (application/readAloud.ts, aside). Calling it
 * again on the same page adds nothing.
 */
import { EASY_READ } from './speakableBlocks.ts'

export const EASY_READ_PLAY_CLASS = 'easy-read-play'
const PLAY_ICON = '▶'
const LABEL = 'Écouter ce texte facile à lire'

export function addEasyReadButtons(root: ParentNode, play: (box: HTMLElement) => void): void {
  for (const box of root.querySelectorAll<HTMLDetailsElement>(EASY_READ)) {
    const summary = box.querySelector(':scope > summary')
    if (!summary || summary.querySelector(`.${EASY_READ_PLAY_CLASS}`)) continue
    const button = document.createElement('button')
    button.type = 'button'
    button.className = EASY_READ_PLAY_CLASS
    button.textContent = PLAY_ICON
    button.setAttribute('aria-label', LABEL)
    button.title = LABEL
    button.addEventListener('click', (event) => {
      // A press in the title would also open or close the box.
      event.preventDefault()
      event.stopPropagation()
      box.open = true
      play(box)
    })
    summary.append(button)
  }
}
