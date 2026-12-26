/**
 * The visitor's side of « Hors ligne » (point 5): starts the service worker
 * of the built site, keeps the files of the page already shown, and can keep
 * every course at once. Also catches the browser's offer to install the
 * site as an application, so the « Réviser » page can make it.
 */
import { readonly, ref } from 'vue'
import {
  CATALOG_FILE,
  CONTENT_FOLDER,
  SEARCH_INDEX_FILE,
  type CatalogDocument,
} from '../../catalog/application/contentDocuments.ts'
import { EXERCISE_INDEX_FILE } from '../../exercises/application/exerciseIndex.ts'
import { READING_GUIDE_FILE } from '../../reading/application/readingGuide.ts'

export const SERVICE_WORKER_FILE = 'sw.js'

/** True once the service worker keeps the pages read on this device. */
const ready = ref(false)
export const offlineReady = readonly(ready)

/** The part of `navigator.serviceWorker` used here, replaced in tests. */
export interface WorkerContainer {
  register(url: string, options: { scope: string }): Promise<unknown>
  readonly ready: Promise<unknown>
  /** The worker the requests of this page go through, null until it takes the page over. */
  readonly controller: unknown
  addEventListener(type: 'controllerchange', listener: () => void, options: { once: true }): void
}

/** Longest wait for the worker: a page reloaded without cache is never taken over. */
const TAKEOVER_LIMIT_MS = 10_000

/**
 * A worker may be ready before it takes over the page: files asked for in
 * between would not go through it, and a first visit would not be kept.
 */
function takenOver(container: WorkerContainer): Promise<void> {
  if (container.controller) return Promise.resolve()
  return new Promise((resolve) => {
    container.addEventListener('controllerchange', () => resolve(), { once: true })
    setTimeout(resolve, TAKEOVER_LIMIT_MS)
  })
}

/**
 * Starts the service worker, then asks again for the files the page loaded
 * before it was there, so they are kept too. Does nothing where the browser
 * has no service worker.
 */
export async function startOffline(
  siteBase: string,
  container: WorkerContainer | undefined = navigator.serviceWorker,
  loaded: () => string[] = loadedFiles,
  onLateFile: (keep: (url: string) => void) => void = followLateFiles,
): Promise<boolean> {
  if (!container) return false
  try {
    await container.register(`${siteBase}${SERVICE_WORKER_FILE}`, { scope: siteBase })
    await container.ready
    await takenOver(container)
    ready.value = true
    onLateFile((url) => void fetch(url).catch(() => {}))
    await Promise.allSettled(loaded().map((url) => fetch(url)))
    return true
  } catch {
    // Refused (private browsing, old browser): the site works online as before.
    return false
  }
}

const own = (url: string) => new URL(url, location.href).origin === location.origin

/**
 * A file still on its way when the worker takes the page over does not go
 * through it, and is not among the loaded files yet: told once it arrives.
 */
function followLateFiles(keep: (url: string) => void): void {
  if (typeof PerformanceObserver === 'undefined') return
  const takenOverAt = performance.now()
  new PerformanceObserver((list) => {
    for (const { name, startTime } of list.getEntries()) {
      if (startTime < takenOverAt && own(name)) keep(name)
    }
  }).observe({ type: 'resource' })
}

function loadedFiles(): string[] {
  return [
    location.href,
    ...performance.getEntriesByType('resource').map((entry) => entry.name),
  ].filter(own)
}

/** Every file needed to read every course offline: content, then its images. */
export async function courseFiles(
  catalog: CatalogDocument,
  siteBase: string,
  fetchJson: (url: string) => Promise<unknown>,
): Promise<string[]> {
  const content = `${siteBase}${CONTENT_FOLDER}/`
  const courses = catalog.subjects.flatMap((subject) =>
    subject.chapters.flatMap((chapter) => chapter.courses.map((course) => course.contentPath)),
  )
  const files = [CATALOG_FILE, SEARCH_INDEX_FILE, EXERCISE_INDEX_FILE, READING_GUIDE_FILE].map(
    (file) => `${content}${file}`,
  )
  for (const path of courses) {
    const url = `${content}${path}`
    files.push(url)
    const document = (await fetchJson(url)) as { html?: unknown }
    const html = typeof document.html === 'string' ? document.html : ''
    for (const [, source] of html.matchAll(/<img[^>]*\ssrc="([^"]+)"/g)) {
      if (source && !/^(?:[a-z]+:|\/)/i.test(source)) files.push(`${content}${source}`)
    }
  }
  return [...new Set(files)]
}

/**
 * Keeps every course on this device: fetching them through the service
 * worker leaves a copy of each. Tells how many files were kept.
 */
export async function keepAllCourses(
  catalog: CatalogDocument,
  siteBase: string,
  get: (url: string) => Promise<Response> = (url) => fetch(url, { cache: 'no-cache' }),
): Promise<number> {
  const files = await courseFiles(catalog, siteBase, (url) => get(url).then((r) => r.json()))
  const results = await Promise.allSettled(files.map((url) => get(url)))
  return results.filter((result) => result.status === 'fulfilled' && result.value.ok).length
}

/** The browser's offer to install the site (Chrome, Edge, Android), kept until used. */
interface InstallPrompt extends Event {
  prompt(): Promise<void>
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const installPrompt = ref<InstallPrompt | null>(null)
const installed = ref(false)

export function listenForInstall(target: Window = window): void {
  target.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault()
    installPrompt.value = event as InstallPrompt
  })
  target.addEventListener('appinstalled', () => {
    installPrompt.value = null
    installed.value = true
  })
}

export function useInstall() {
  return {
    canInstall: readonly(installPrompt),
    installed: readonly(installed),
    async install(): Promise<void> {
      const prompt = installPrompt.value
      if (!prompt) return
      await prompt.prompt()
      const { outcome } = await prompt.userChoice
      installPrompt.value = null
      if (outcome === 'accepted') installed.value = true
    },
  }
}
