/**
 * The web application manifest (point 5): lets the site be installed as an
 * application, opening on its home page in its own window, with the cube of
 * the tab icon. Written in the built site by tools/build-pages.ts, with the
 * name of the site.
 */
export const MANIFEST_FILE = 'manifest.webmanifest'

export const APP_ICONS = [
  { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
  { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
  { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
] as const

/** Background of the dark theme, shown while the installed site opens. */
const BACKGROUND = '#14161a'

export function webManifest(siteName: string, description: string | null, language?: string) {
  return {
    name: siteName,
    short_name: siteName.length <= 12 ? siteName : 'Cours',
    ...(description ? { description } : {}),
    ...(language ? { lang: language } : {}),
    // Relative to the manifest, at the root of the site: works under any base.
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: BACKGROUND,
    theme_color: BACKGROUND,
    icons: APP_ICONS,
  }
}
