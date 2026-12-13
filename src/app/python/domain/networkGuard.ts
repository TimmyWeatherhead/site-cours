/**
 * The Python worker reaches its own site only (asked by Timmy on
 * 2026-12-13). The page has a strict security policy, but a worker started
 * from a file of the site does not inherit it, and GitHub Pages cannot send
 * one. So before Pyodide is loaded, every way out of the worker is wrapped:
 * fetch, importScripts and XMLHttpRequest keep the addresses of the site,
 * sockets, server events and other workers are refused. Pyodide itself only
 * loads its files from the site (pyodide/, copied at build time).
 */

const BLOCKED = 'accès réseau bloqué : le Python des cours ne sort pas du site'

/** The part of the global scope of a worker that can reach the network. */
export interface NetworkScope {
  fetch: typeof fetch
  importScripts: (...urls: string[]) => void
  XMLHttpRequest: typeof XMLHttpRequest
  WebSocket: typeof WebSocket
  EventSource: typeof EventSource
  Worker: typeof Worker
  SharedWorker: typeof SharedWorker
}

/** Whether `url`, read from the site at `origin`, stays on that site. */
export function isSameOrigin(url: string | URL, origin: string): boolean {
  try {
    return new URL(url, origin).origin === origin
  } catch {
    return false
  }
}

export function guardNetwork(scope: NetworkScope, origin: string): void {
  const fetchOnSite = scope.fetch.bind(scope)
  scope.fetch = (input, init) => {
    const url = input instanceof Request ? input.url : input
    return isSameOrigin(url, origin)
      ? fetchOnSite(input, init)
      : Promise.reject(new TypeError(BLOCKED))
  }

  const importOnSite = scope.importScripts.bind(scope)
  scope.importScripts = (...urls) => {
    if (!urls.every((url) => isSameOrigin(url, origin))) throw new TypeError(BLOCKED)
    importOnSite(...urls)
  }

  // Not every worker scope has it; nothing to wrap then.
  const Request_ = scope.XMLHttpRequest as typeof XMLHttpRequest | undefined
  if (Request_)
    scope.XMLHttpRequest = class extends Request_ {
      override open(method: string, url: string | URL, ...rest: [boolean?, string?, string?]) {
        if (!isSameOrigin(url, origin)) throw new TypeError(BLOCKED)
        ;(super.open as (...args: unknown[]) => void)(method, url, ...rest)
      }
    } as typeof XMLHttpRequest

  const refused = class {
    constructor() {
      throw new TypeError(BLOCKED)
    }
  }
  scope.WebSocket = refused as unknown as typeof WebSocket
  scope.EventSource = refused as unknown as typeof EventSource
  scope.Worker = refused as unknown as typeof Worker
  scope.SharedWorker = refused as unknown as typeof SharedWorker
}
