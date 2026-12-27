/**
 * The web application manifest (point 5): lets the site be installed as an
 * application in its own window, with the cube of the tab icon. It opens on
 * Timmy's home page, which names this same manifest, and holds both sites
 * (asked by Timmy on 2026-12-26). Written in the built site by tools/build-pages.ts, with the
 * name of the site in config/site.json (asked by Timmy on 2026-12-27).
 */
import { TIMMY_HOME } from '../../navigation/domain/timmyHome.ts'

export const MANIFEST_FILE = 'manifest.webmanifest'

export const APP_ICONS = [
  { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
] as const

/** Background of the dark theme, shown while the installed site opens. */
const BACKGROUND = '#14161a'

/**
 * What tells the browser which application this is: the address it opened on
 * before 2026-12-26, so those already installed are updated, not doubled.
 */
const APPLICATION_ID = '/site-cours/'

/** What a phone shows of a name under an icon, about. */
const ICON_NAME_LENGTH = 12
const nameUnderIcon = (siteName: string) =>
  siteName.length <= ICON_NAME_LENGTH ? siteName : (siteName.split(' ')[0] ?? siteName)

export function webManifest(siteName: string, description: string | null, language?: string) {
  return {
    name: siteName,
    short_name: nameUnderIcon(siteName),
    ...(description ? { description } : {}),
    ...(language ? { lang: language } : {}),
    id: APPLICATION_ID,
    start_url: TIMMY_HOME,
    scope: TIMMY_HOME,
    display: 'standalone',
    background_color: BACKGROUND,
    theme_color: BACKGROUND,
    icons: APP_ICONS,
  }
}
