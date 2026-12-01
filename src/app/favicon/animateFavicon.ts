/**
 * Plays the cube-to-sphere change in the browser tab. Browsers other than
 * Firefox show only the first image of an animated SVG icon, so the site
 * swaps the icon file itself, a few times a second, only when the image
 * changes. It rests while the tab is in the background and never moves for
 * a visitor who asked for less motion. The images are files of the site,
 * as the security policy wants.
 */
import { frameFile, stepAt } from './faviconMorph.ts'

/** Images shown per second while the cube turns into a sphere. */
const FRAMES_PER_SECOND = 20

/** Starts the animation of `link` (the tab icon); returns what stops it. */
export function animateFavicon(link: HTMLLinkElement, base: string): () => void {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return () => {}

  let elapsed = 0
  let shown = -1
  const show = () => {
    const step = stepAt(elapsed)
    if (step === shown) return
    shown = step
    const href = `${base}${frameFile(step)}`
    if (link.getAttribute('href') !== href) link.setAttribute('href', href)
  }
  const tick = () => {
    if (document.hidden) return
    elapsed += 1000 / FRAMES_PER_SECOND
    show()
  }
  const timer = window.setInterval(tick, 1000 / FRAMES_PER_SECOND)
  return () => window.clearInterval(timer)
}
