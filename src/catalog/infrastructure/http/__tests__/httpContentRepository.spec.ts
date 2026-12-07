import { afterEach, describe, expect, it, vi } from 'vitest'
import { createHttpContentRepository } from '../httpContentRepository.ts'

/** fetch that answers from a table of URL → JSON body, and records the URLs asked. */
function fakeFetch(responses: Record<string, unknown>) {
  const requested: string[] = []
  const fetchJson = (url: string) => {
    requested.push(url)
    return Promise.resolve(
      url in responses
        ? new Response(JSON.stringify(responses[url]), { status: 200 })
        : new Response('Not found', { status: 404, statusText: 'Not Found' }),
    )
  }
  return { fetchJson, requested }
}

describe('createHttpContentRepository', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('asks the server whether the content changed at each page load, not the browser cache', async () => {
    const calls: [string, RequestInit | undefined][] = []
    vi.stubGlobal('fetch', (url: string, init?: RequestInit) => {
      calls.push([url, init])
      return Promise.resolve(new Response('{}', { status: 200 }))
    })
    const repository = createHttpContentRepository('/')
    await repository.loadCatalog()
    await repository.loadCourse('courses/a.json')
    await repository.loadSearchIndex()
    expect(calls.map(([, init]) => init?.cache)).toEqual(['no-cache', 'no-cache', 'no-cache'])
  })

  it('reads catalog.json under the content URL of the site', async () => {
    const { fetchJson, requested } = fakeFetch({ '/site-cours/content/catalog.json': { a: 1 } })
    const repository = createHttpContentRepository('/site-cours/', fetchJson)

    expect(await repository.loadCatalog()).toEqual({ a: 1 })
    expect(requested).toEqual(['/site-cours/content/catalog.json'])
  })

  it('loads the catalog only once', async () => {
    const { fetchJson, requested } = fakeFetch({ '/content/catalog.json': {} })
    const repository = createHttpContentRepository('/', fetchJson)

    await repository.loadCatalog()
    await repository.loadCatalog()
    expect(requested).toHaveLength(1)
  })

  it('reads a course from its contentPath, relative to catalog.json', async () => {
    const { fetchJson } = fakeFetch({
      '/content/courses/informatique/python/poo.json': { id: 'informatique/python/poo' },
    })
    const repository = createHttpContentRepository('/', fetchJson)

    expect(await repository.loadCourse('courses/informatique/python/poo.json')).toEqual({
      id: 'informatique/python/poo',
    })
  })

  it('fails with the URL and the HTTP status when a file is missing', async () => {
    const repository = createHttpContentRepository('/', fakeFetch({}).fetchJson)

    await expect(repository.loadCourse('courses/x.json')).rejects.toThrow(
      '/content/courses/x.json : 404 Not Found',
    )
  })

  it('tries the catalog again after a failure', async () => {
    let calls = 0
    const repository = createHttpContentRepository('/', () => {
      calls += 1
      return calls === 1
        ? Promise.reject(new Error('réseau'))
        : Promise.resolve(new Response('{"ok":true}'))
    })

    await expect(repository.loadCatalog()).rejects.toThrow('réseau')
    expect(await repository.loadCatalog()).toEqual({ ok: true })
  })

  it('reads the search index next to the catalog, once', async () => {
    const { fetchJson, requested } = fakeFetch({
      '/site-cours/content/search-index.json': { b: 2 },
    })
    const repository = createHttpContentRepository('/site-cours/', fetchJson)

    expect(await repository.loadSearchIndex()).toEqual({ b: 2 })
    await repository.loadSearchIndex()
    expect(requested).toEqual(['/site-cours/content/search-index.json'])
  })

  it('reads the reading guide next to the catalog, once, and again after a failure', async () => {
    const { fetchJson, requested } = fakeFetch({ '/site-cours/content/reading.json': { c: 3 } })
    const repository = createHttpContentRepository('/site-cours/', fetchJson)

    expect(await repository.loadReadingGuide()).toEqual({ c: 3 })
    await repository.loadReadingGuide()
    expect(requested).toEqual(['/site-cours/content/reading.json'])

    const missing = createHttpContentRepository('/ailleurs/', fetchJson)
    await expect(missing.loadReadingGuide()).rejects.toThrow('404')
    await expect(missing.loadReadingGuide()).rejects.toThrow('404')
  })

  it('loads the career guide once, and again after a failure', async () => {
    const { fetchJson, requested } = fakeFetch({ '/site-cours/content/careers.json': { d: 4 } })
    const repository = createHttpContentRepository('/site-cours/', fetchJson)

    expect(await repository.loadCareerGuide()).toEqual({ d: 4 })
    await repository.loadCareerGuide()
    expect(requested).toEqual(['/site-cours/content/careers.json'])

    const missing = createHttpContentRepository('/ailleurs/', fetchJson)
    await expect(missing.loadCareerGuide()).rejects.toThrow('404')
    await expect(missing.loadCareerGuide()).rejects.toThrow('404')
  })
  it('loads the prompt library once, and again after a failure', async () => {
    const { fetchJson, requested } = fakeFetch({ '/site-cours/content/prompts.json': { e: 5 } })
    const repository = createHttpContentRepository('/site-cours/', fetchJson)

    expect(await repository.loadPrompts()).toEqual({ e: 5 })
    await repository.loadPrompts()
    expect(requested).toEqual(['/site-cours/content/prompts.json'])

    const missing = createHttpContentRepository('/ailleurs/', fetchJson)
    await expect(missing.loadPrompts()).rejects.toThrow('404')
    await expect(missing.loadPrompts()).rejects.toThrow('404')
  })
})
