import { describe, expect, it, vi } from 'vitest'
import { guardNetwork, isSameOrigin, type NetworkScope } from '../networkGuard.ts'

const ORIGIN = 'https://timmyweatherhead.github.io'

describe('isSameOrigin', () => {
  it('accepts the addresses of the site itself, relative ones included', () => {
    expect(isSameOrigin(`${ORIGIN}/site-cours/pyodide/pyodide.mjs`, ORIGIN)).toBe(true)
    expect(isSameOrigin('/site-cours/pyodide/python_stdlib.zip', ORIGIN)).toBe(true)
  })

  it('refuses any other site, scheme or port', () => {
    expect(isSameOrigin('https://example.com/vol', ORIGIN)).toBe(false)
    expect(isSameOrigin('http://timmyweatherhead.github.io/', ORIGIN)).toBe(false)
    expect(isSameOrigin('https://timmyweatherhead.github.io:8443/', ORIGIN)).toBe(false)
    expect(isSameOrigin('data:text/javascript,1', ORIGIN)).toBe(false)
  })
})

function fakeScope() {
  const fetch = vi.fn<() => Promise<Response>>(() => Promise.resolve(new Response('ok')))
  const importScripts = vi.fn<(...urls: string[]) => void>()
  class FakeRequest {
    opened = ''
    open(_method: string, url: string) {
      this.opened = url
    }
  }
  class Open {}
  const scope = {
    fetch,
    importScripts,
    XMLHttpRequest: FakeRequest,
    WebSocket: Open,
    EventSource: Open,
    Worker: Open,
    SharedWorker: Open,
  } as unknown as NetworkScope
  return { scope, fetch, importScripts }
}

describe('guardNetwork', () => {
  it('lets the worker reach its own site only', async () => {
    const { scope, fetch, importScripts } = fakeScope()
    guardNetwork(scope, ORIGIN)
    await scope.fetch('/site-cours/pyodide/pyodide.asm.wasm')
    expect(fetch).toHaveBeenCalledOnce()
    await expect(scope.fetch('https://example.com/vol')).rejects.toThrow(/bloqué/)
    expect(fetch).toHaveBeenCalledOnce()
    await expect(scope.fetch(new Request('https://example.com/vol'))).rejects.toThrow(/bloqué/)

    scope.importScripts('/site-cours/a.js')
    expect(importScripts).toHaveBeenCalledOnce()
    expect(() => scope.importScripts('/site-cours/a.js', 'https://example.com/b.js')).toThrow(
      /bloqué/,
    )
    expect(importScripts).toHaveBeenCalledOnce()
  })

  it('refuses requests to another site, sockets, server events and other workers', () => {
    const { scope } = fakeScope()
    guardNetwork(scope, ORIGIN)
    const request = new scope.XMLHttpRequest()
    expect(() => request.open('GET', 'https://example.com/vol')).toThrow(/bloqué/)
    expect(() => request.open('GET', '/site-cours/catalog.json')).not.toThrow()
    expect(() => new scope.WebSocket('wss://example.com')).toThrow(/bloqué/)
    expect(() => new scope.EventSource('https://example.com')).toThrow(/bloqué/)
    expect(() => new scope.Worker('/site-cours/w.js')).toThrow(/bloqué/)
    expect(() => new scope.SharedWorker('/site-cours/w.js')).toThrow(/bloqué/)
  })
})
