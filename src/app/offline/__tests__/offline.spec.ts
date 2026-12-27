import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import type { CatalogDocument } from '../../../catalog/application/contentDocuments.ts'
import {
  courseFiles,
  keepAllCourses,
  offlineReady,
  startOffline,
  type WorkerContainer,
} from '../offline.ts'
import { SITE_SETTINGS } from '../../../config/application/siteSettings.ts'
import { APP_ICONS, webManifest } from '../webManifest.ts'

const catalog: CatalogDocument = {
  schemaVersion: 1,
  generatedAt: '2026-12-01T10:00:00.000Z',
  name: null,
  description: null,
  author: null,
  licence: null,
  levels: [],
  subjects: [
    {
      id: 'informatique',
      name: 'Informatique',
      description: null,
      chapters: [
        {
          id: 'uml',
          name: 'UML',
          description: null,
          courses: [
            {
              id: 'informatique/uml/uml2',
              title: 'UML',
              summary: null,
              tags: [],
              level: null,
              series: null,
              contentPath: 'courses/informatique/uml/uml2.json',
            },
          ],
        },
      ],
    },
  ],
}

const course = {
  html:
    '<p><img alt="a" src="media/informatique/uml/acteur.svg"></p>' +
    '<img src="https://ailleurs.fr/x.png"><img src="media/informatique/uml/acteur.svg">',
}

describe('offline reading', () => {
  it('lists the content and the images of every course, once each', async () => {
    const files = await courseFiles(catalog, '/site-cours/', () => Promise.resolve(course))
    expect(files).toEqual([
      '/site-cours/content/catalog.json',
      '/site-cours/content/search-index.json',
      '/site-cours/content/exercises.json',
      '/site-cours/content/reading.json',
      '/site-cours/content/courses/informatique/uml/uml2.json',
      '/site-cours/content/media/informatique/uml/acteur.svg',
    ])
  })

  it('keeps them all by fetching them, and tells how many were kept', async () => {
    const get = vi.fn<(url: string) => Promise<Response>>((url) =>
      Promise.resolve(
        new Response(JSON.stringify(url.endsWith('uml2.json') ? course : {}), {
          status: url.endsWith('search-index.json') ? 404 : 200,
        }),
      ),
    )
    expect(await keepAllCourses(catalog, '/site-cours/', get)).toBe(5)
  })

  it('starts the service worker of the site, then fetches again what the page loaded', async () => {
    const register = vi.fn<WorkerContainer['register']>(() => Promise.resolve())
    const fetched = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(''))
    const started = await startOffline(
      '/site-cours/',
      { register, ready: Promise.resolve(), controller: {}, addEventListener: vi.fn<() => void>() },
      () => ['/site-cours/assets/index.js'],
    )
    expect(started).toBe(true)
    expect(offlineReady.value).toBe(true)
    expect(register).toHaveBeenCalledWith('/site-cours/sw.js', { scope: '/site-cours/' })
    expect(fetched).toHaveBeenCalledWith('/site-cours/assets/index.js')
    fetched.mockRestore()
  })

  it('asks for the files of a first visit only once the worker takes the page over', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response())
    let takeOver = () => {}
    const started = startOffline(
      '/site-cours/',
      {
        register: () => Promise.resolve(),
        ready: Promise.resolve(),
        controller: null,
        addEventListener: (_type, listener) => (takeOver = listener),
      },
      () => ['/site-cours/assets/index.js'],
    )
    await new Promise((resolve) => setTimeout(resolve))
    expect(fetched).not.toHaveBeenCalled()
    takeOver()
    expect(await started).toBe(true)
    expect(fetched).toHaveBeenCalledWith('/site-cours/assets/index.js')
    fetched.mockRestore()
  })

  it('asks again for a file still on its way when the worker takes the page over', async () => {
    const fetched = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response())
    let arrive = (_url: string) => {}
    await startOffline(
      '/site-cours/',
      {
        register: () => Promise.resolve(),
        ready: Promise.resolve(),
        controller: {},
        addEventListener: vi.fn<() => void>(),
      },
      () => [],
      (keep) => (arrive = keep),
    )
    expect(fetched).not.toHaveBeenCalled()
    arrive('/site-cours/content/reading.json')
    expect(fetched).toHaveBeenCalledWith('/site-cours/content/reading.json')
    fetched.mockRestore()
  })

  it('does without where the browser refuses it', async () => {
    expect(await startOffline('/', undefined)).toBe(false)
    const refused = {
      register: () => Promise.reject(new Error('non')),
      ready: Promise.resolve(),
      controller: null,
      addEventListener: vi.fn<() => void>(),
    }
    expect(await startOffline('/', refused)).toBe(false)
  })

  it("describes the installed application, which opens on Timmy's home page", () => {
    const manifest = webManifest('Cours', 'Des cours', 'fr')
    expect(manifest).toMatchObject({
      name: 'Cours',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      lang: 'fr',
    })
    // The address it opened on before: an application already installed stays the same one.
    expect(manifest.id).toBe('/site-cours/')
    expect(manifest.icons).toBe(APP_ICONS)
    expect(APP_ICONS.some((icon) => icon.purpose === 'maskable')).toBe(true)
  })

  it('names the application after the site, with a name that fits under its icon', () => {
    const { siteName } = SITE_SETTINGS.identity
    expect(webManifest(siteName, null)).toMatchObject({
      name: 'Timmy Weatherhead',
      short_name: 'Timmy',
    })
    expect(webManifest('Cours', null).short_name).toBe('Cours')
    // The one written in the built site: the name in the settings, not the title of the courses.
    const tool = readFileSync('tools/build-pages.ts', 'utf8')
    expect(tool).toContain('webManifest(config.identity.siteName, ')
    // The one of the development server says the same.
    const committed = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
    expect(committed).toEqual({ ...webManifest(siteName, null, 'fr'), icons: [...APP_ICONS] })
  })
})
