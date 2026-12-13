/**
 * Security policies of the built site, following the ANSSI recommendations
 * for websites. GitHub Pages lets no site set its HTTP headers, so they are
 * written as <meta> tags at the top of the page. Only the built page gets
 * them: the dev server injects its own scripts and styles. The build keeps
 * every asset (fonts included) as a file, so no data: address is needed.
 */
import type { Plugin } from 'vite'

/** The page loads only what the site serves; no plugin, no foreign base. */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  // Pyodide compiles its WebAssembly: allowed, while JavaScript eval stays refused.
  "script-src 'self' 'wasm-unsafe-eval'",
  // The Python worker starts from a blob: address to keep this policy (pythonWorkerStart.ts).
  "worker-src 'self' blob:",
  "style-src 'self'",
  "img-src 'self'",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  'upgrade-insecure-requests',
].join('; ')

/** Other sites linked from a course never learn which page was being read. */
export const REFERRER_POLICY = 'same-origin'

export function securityPolicy(): Plugin {
  return {
    name: 'security-policy',
    apply: 'build',
    config: () => ({ build: { assetsInlineLimit: 0 } }),
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
      {
        tag: 'meta',
        attrs: { name: 'referrer', content: REFERRER_POLICY },
        injectTo: 'head-prepend',
      },
    ],
  }
}
