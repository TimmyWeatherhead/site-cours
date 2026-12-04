/** How long a page may take to load its text before the saved position is used anyway. */
const PATIENCE_MS = 2000
const STEP_MS = 50

/**
 * Going back to a page returns to where the reader was. A course loads its text
 * after the address changes, so the saved position is used once the page is tall
 * enough to reach it (or after a short wait), not on the still-empty page.
 */
export function waitUntilReachable(
  top: number,
  pageHeight: () => number = () => document.documentElement.scrollHeight,
  viewHeight: () => number = () => window.innerHeight,
): Promise<void> {
  return new Promise((resolve) => {
    let waited = 0
    const check = () => {
      if (pageHeight() >= top + viewHeight() || waited >= PATIENCE_MS) resolve()
      else {
        waited += STEP_MS
        setTimeout(check, STEP_MS)
      }
    }
    check()
  })
}
