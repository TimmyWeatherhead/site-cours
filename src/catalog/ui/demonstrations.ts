/**
 * Step-by-step demonstrations (`::: demonstration` in a course) are closed
 * on screen; a printed page or a PDF cannot be clicked, so they are all
 * opened before printing.
 */
const DEMONSTRATION_SELECTOR = 'details.demonstration'

export function openDemonstrations(root: ParentNode): void {
  root.querySelectorAll<HTMLDetailsElement>(DEMONSTRATION_SELECTOR).forEach((details) => {
    details.open = true
  })
}
