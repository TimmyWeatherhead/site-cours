/**
 * Each code block of a course gets a « Copier » button in its top right
 * corner, which puts the text of the block in the clipboard. The block is
 * wrapped in a `.code-block` frame that holds the button, so the copied text
 * is the code alone. Calling it again on the same page adds nothing.
 */
const COPY = 'Copier'
const COPIED = 'Copié'
const FAILED = 'Échec de la copie'
/** How long « Copié » stays before the button reads « Copier » again. */
export const COPIED_MS = 2000

export type CopyText = (text: string) => Promise<void>

export function addCopyButtons(
  root: ParentNode,
  copy: CopyText = (text) => navigator.clipboard.writeText(text),
): void {
  for (const [index, block] of root.querySelectorAll<HTMLElement>('pre').entries()) {
    if (block.parentElement?.classList.contains('code-block')) continue
    const frame = document.createElement('div')
    frame.className = 'code-block'
    block.before(frame)
    frame.append(block)

    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'copy-code'
    button.textContent = COPY
    button.setAttribute('aria-label', `Copier le bloc de code ${index + 1}`)
    let reset: ReturnType<typeof setTimeout> | undefined
    button.addEventListener('click', () => {
      copy(block.textContent ?? '').then(
        () => (button.textContent = COPIED),
        () => (button.textContent = FAILED),
      )
      clearTimeout(reset)
      reset = setTimeout(() => (button.textContent = COPY), COPIED_MS)
    })
    frame.append(button)
  }
}
