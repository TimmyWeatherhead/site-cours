/**
 * Watches for a newer publication of the site while the application is open
 * (« Nouveautés »): it reads the publication at start, then again at regular
 * intervals and whenever the visitor comes back to the application. Offline,
 * a check finds nothing and announces nothing.
 */
import type { SiteVersion } from '../domain/releaseNotes.ts'

export interface UpdateWatchOptions {
  /** The publication online, or undefined when it cannot be read (offline). */
  load(): Promise<SiteVersion | undefined>
  /** Called once per newer publication, with the one shown and the one online. */
  onNewer(shown: SiteVersion, online: SiteVersion): void
  readonly everyMs: number
  /** The page, for its visibility (`document` in the browser). */
  readonly page: EventTarget & { readonly visibilityState: string }
}

export function watchForUpdates(options: UpdateWatchOptions): {
  /** The publication shown when the application started. */
  baseline: Promise<SiteVersion | undefined>
  stop(): void
} {
  let shown: SiteVersion | undefined
  let announced: string | undefined
  const baseline = options.load().then(
    (version) => (shown = version),
    () => undefined,
  )

  async function check() {
    if (shown === undefined) shown = await baseline
    const online = await options.load().catch(() => undefined)
    if (shown === undefined) {
      shown = online
      return
    }
    if (online === undefined || online.version === shown.version) return
    if (online.version === announced) return
    announced = online.version
    options.onNewer(shown, online)
  }

  const onVisibility = () => {
    if (options.page.visibilityState === 'visible') void check()
  }
  const timer = setInterval(() => void check(), options.everyMs)
  options.page.addEventListener('visibilitychange', onVisibility)
  return {
    baseline,
    stop() {
      clearInterval(timer)
      options.page.removeEventListener('visibilitychange', onVisibility)
    },
  }
}
