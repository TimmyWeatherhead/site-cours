/**
 * The browser side of the limit of the copies (domain/copyLimit.ts): when a
 * visitor copies text of a page, the clipboard gets the first words and the
 * source of the course. The code blocks (their « Copier » button writes the
 * clipboard itself), the fields and an empty selection are left to the
 * browser.
 */
import { limitCopy, sourceLine, withSource, type CopySource } from '../domain/copyLimit.ts'

export interface CopyGuardOptions {
  readonly maxWords: number
  /** The page being read, at the moment of the copy. */
  readonly credits: () => CopySource
  /** Says what happened to a screen reader and on the screen. */
  readonly announce: (message: string) => void
}

/** Copies that stay as the browser makes them. */
const FREE_COPY = 'pre, code, input, textarea, [contenteditable]'
const PLAIN_TEXT = 'text/plain'

export function guardCopies(target: Document, options: CopyGuardOptions): () => void {
  const onCopy = (event: Event) => {
    const clipboard = (event as ClipboardEvent).clipboardData
    const selection = target.getSelection()
    if (!clipboard || !selection || selection.isCollapsed) return
    const text = selection.toString()
    if (text.trim() === '' || isFreeCopy(selection)) return

    const { maxWords, credits, announce } = options
    const copy = limitCopy(text, maxWords)
    event.preventDefault()
    clipboard.setData(PLAIN_TEXT, withSource(copy.excerpt, sourceLine(credits())))
    announce(
      copy.cut
        ? `Copie limitée à ${maxWords} mots sur ${copy.words} sélectionnés, avec la source du cours.`
        : 'Copié, avec la source du cours.',
    )
  }
  target.addEventListener('copy', onCopy)
  return () => target.removeEventListener('copy', onCopy)
}

function isFreeCopy(selection: Selection): boolean {
  const start = selection.anchorNode
  const element = start instanceof Element ? start : start?.parentElement
  return element?.closest(FREE_COPY) != null
}
