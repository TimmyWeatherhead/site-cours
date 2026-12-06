/**
 * The browser behind « Nouveautés »: the installed application, the
 * publication file read without cache, the storage, the service worker and
 * the badge of the icon (Badging API, where the system offers it).
 */
import { CONTENT_FOLDER } from '../../catalog/application/contentDocuments.ts'
import { readSiteVersion, SITE_VERSION_FILE } from '../application/siteVersion.ts'
import type { UpdateDevice } from './siteUpdates.ts'

/** The application installed (home screen, desktop app), not a browser tab. */
export function isInstalledApp(win: Pick<Window, 'matchMedia' | 'navigator'> = window): boolean {
  const standalone = (win.navigator as Navigator & { standalone?: boolean }).standalone === true
  return standalone || win.matchMedia?.('(display-mode: standalone)').matches === true
}

interface BadgeNavigator {
  setAppBadge?(count: number): Promise<void>
  clearAppBadge?(): Promise<void>
}

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function browserDevice(siteBase: string): UpdateDevice {
  const badges = navigator as Navigator & BadgeNavigator
  return {
    installed: isInstalledApp(),
    load: () =>
      fetch(`${siteBase}${CONTENT_FOLDER}/${SITE_VERSION_FILE}`, { cache: 'no-cache' })
        .then((response) => (response.ok ? response.json() : undefined))
        .then(readSiteVersion)
        .catch(() => undefined),
    storage: storage(),
    page: document,
    reload: () => location.reload(),
    refreshWorker: async () => {
      const registration = await navigator.serviceWorker?.getRegistration()
      await registration?.update()
    },
    setBadge: (count) => {
      const done = count > 0 ? badges.setAppBadge?.(count) : badges.clearAppBadge?.()
      done?.catch(() => undefined)
    },
  }
}
