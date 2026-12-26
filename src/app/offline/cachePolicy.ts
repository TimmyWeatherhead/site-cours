/**
 * What the service worker (serviceWorker.ts, point 5) does with each request
 * of the site, so that a page already opened can be read again offline.
 *
 * - A page (navigation) and the content (`content/**`: courses and their
 *   images, which can change under the same address) are asked of the network
 *   first, so a new publication shows at once; the copy kept is used only
 *   when the network fails. An address never opened falls back on the
 *   home page, which shows any page of the site (single-page application).
 * - Everything else of the site (scripts and styles with a hash in their
 *   name, fonts, icons) never changes under the same address: the
 *   copy kept is used first.
 * - Other sites and requests other than GET are left alone.
 */
const CACHE_FAMILY = 'site-cours-hors-ligne-'

/** Raise the number to drop the copies already kept on every device (`activate`). */
export const CACHE_NAME = `${CACHE_FAMILY}v2`

/** An old copy of this site: Timmy's home page keeps its own beside, at the same address. */
export function isOutdatedCache(name: string): boolean {
  return name.startsWith(CACHE_FAMILY) && name !== CACHE_NAME
}

export type CacheStrategy = 'network-first' | 'cache-first' | 'none'

export interface RequestShape {
  readonly method: string
  readonly mode: string
  readonly url: string
}

/** @param scope address of the site, ending with `/`. */
export function cacheStrategy(request: RequestShape, scope: string): CacheStrategy {
  if (request.method !== 'GET' || !request.url.startsWith(scope)) return 'none'
  if (request.mode === 'navigate') return 'network-first'
  const path = new URL(request.url).pathname
  const scopePath = new URL(scope).pathname
  if (path.startsWith(`${scopePath}content/`)) return 'network-first'
  return 'cache-first'
}

/** The key under which a page or a file is kept: its address without query or anchor. */
export function cacheKey(url: string, mode: string): string {
  const address = new URL(url)
  address.hash = ''
  // Search words or filters do not make another page.
  if (mode === 'navigate') address.search = ''
  return address.href
}
