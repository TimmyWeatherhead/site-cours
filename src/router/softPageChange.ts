import { nextTick } from 'vue'
import { START_LOCATION, type Router } from 'vue-router'

/**
 * A page fades into the next one instead of replacing it at once, which is
 * easier on the eyes (asked by Timmy on 2026-12-27). The page being left stays
 * in sight until the next one has its text: no empty page in between.
 * A browser without view transitions changes the page as before.
 */

/** How long the page being left may stay in sight. */
const PATIENCE_MS = 600
const STEP_MS = 16

interface Fade {
  readonly ready: Promise<unknown>
  readonly finished: Promise<unknown>
}
interface FadingDocument {
  startViewTransition?: (change: () => Promise<void>) => Fade
}
type FadeAnimation = Pick<Animation, 'pause' | 'play'>

/** The page shows something else than « Chargement… ». */
export function pageIsReady(page: Document): boolean {
  const content = page.getElementById('contenu')
  return content?.querySelector('h1') != null && content.querySelector('.loading') === null
}

/** Rendering is on hold during a fade, so this counts on timers, not on frames. */
async function waitFor(isReady: () => boolean, patience: number): Promise<void> {
  const limit = Date.now() + patience
  do await new Promise((resolve) => setTimeout(resolve, STEP_MS))
  while (!isReady() && Date.now() < limit)
}

/** From one page of the site to another. */
export function softenPageChanges(
  router: Router,
  page: FadingDocument,
  isReady: () => boolean,
  patience = PATIENCE_MS,
): void {
  let arrive = () => {}
  router.afterEach(() => arrive())
  router.beforeResolve((to, from) => {
    if (!page.startViewTransition || from === START_LOCATION || to.path === from.path) return
    return new Promise<void>((proceed) => {
      const fade = page.startViewTransition?.(async () => {
        const arrived = new Promise<void>((resolve) => (arrive = resolve))
        proceed()
        await arrived
        await nextTick()
        await waitFor(isReady, patience)
      })
      // A fade cut short by the next one is not an error.
      fade?.ready.catch(() => {})
      fade?.finished.catch(() => {})
    })
  })
}

/** From Timmy's home page, a page of its own: the browser fades by itself, too early. */
export function softenArrival(
  view: EventTarget,
  fades: () => FadeAnimation[],
  isReady: () => boolean,
): void {
  view.addEventListener('pagereveal', async (event) => {
    const fade = (event as Event & { viewTransition?: Fade | null }).viewTransition
    if (!fade) return
    try {
      await fade.ready
    } catch {
      return
    }
    const held = fades()
    for (const animation of held) animation.pause()
    await waitFor(isReady, PATIENCE_MS)
    for (const animation of held) animation.play()
  })
}
