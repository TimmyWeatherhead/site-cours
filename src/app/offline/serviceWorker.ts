/**
 * Service worker of the site (point 5 « Hors ligne »): keeps a copy of each
 * page, course and file fetched, and serves it when the network fails (see
 * cachePolicy.ts). Built by Vite as `sw.js` at the root of the site.
 */
import { CACHE_NAME, cacheKey, cacheStrategy, isOutdatedCache } from './cachePolicy.ts'

/** The few parts of ServiceWorkerGlobalScope used here (the DOM types lack it). */
interface WorkerScope {
  readonly registration: { readonly scope: string }
  readonly clients: { claim(): Promise<void> }
  skipWaiting(): Promise<void>
  addEventListener(type: 'install' | 'activate', listener: (event: ExtendableEvent) => void): void
  addEventListener(type: 'fetch', listener: (event: FetchEvent) => void): void
}
interface ExtendableEvent extends Event {
  waitUntil(promise: Promise<unknown>): void
}
interface FetchEvent extends ExtendableEvent {
  readonly request: Request
  respondWith(response: Promise<Response>): void
}

const worker = self as unknown as WorkerScope
const scope = worker.registration.scope

worker.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.add(scope))
      .then(() => worker.skipWaiting()),
  )
})

worker.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(names.filter(isOutdatedCache).map((name) => caches.delete(name))),
      )
      .then(() => worker.clients.claim()),
  )
})

worker.addEventListener('fetch', (event) => {
  const { request } = event
  const strategy = cacheStrategy(request, scope)
  if (strategy === 'none') return
  const key = cacheKey(request.url, request.mode)
  event.respondWith(
    strategy === 'network-first' ? networkFirst(request, key) : cacheFirst(request, key),
  )
})

async function networkFirst(request: Request, key: string): Promise<Response> {
  const cache = await caches.open(CACHE_NAME)
  try {
    const response = await fetch(request)
    if (response.ok) await cache.put(key, response.clone())
    return response
  } catch (error) {
    const kept =
      (await cache.match(key)) ??
      (request.mode === 'navigate' ? await cache.match(scope) : undefined)
    if (kept) return kept
    throw error
  }
}

async function cacheFirst(request: Request, key: string): Promise<Response> {
  const cache = await caches.open(CACHE_NAME)
  const kept = await cache.match(key)
  if (kept) return kept
  const response = await fetch(request)
  if (response.ok) await cache.put(key, response.clone())
  return response
}
