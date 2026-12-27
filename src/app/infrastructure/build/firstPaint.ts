/**
 * The theme chosen by the visitor is known by the script of the page only.
 * Drawn before it, a light page would first flash dark: the first paint of the
 * built page waits for the script. A browser that does not know `blocking`
 * draws the page as before.
 */
import type { Plugin } from 'vite'

export function drawOnceReady(html: string): string {
  return html.replace(/<script type="module"/g, '<script type="module" blocking="render"')
}

export function firstPaint(): Plugin {
  return {
    name: 'first-paint',
    apply: 'build',
    transformIndexHtml: { order: 'post', handler: drawOnceReady },
  }
}
