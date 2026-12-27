/**
 * Films the site while pages change, in both themes, and fails when a page
 * replaces another at once or when the screen flashes in between (rules in
 * src/app/layout/pageFade.ts; asked by Timmy on 2026-12-27).
 *
 *   npx vite preview --port 4173 &
 *   node tools/check-fades.ts http://localhost:4173/
 *
 * A busy machine may miss the frames of a fade: a change is filmed again
 * before it is called a problem, and a real one is there every time.
 *
 * Uses the Chrome installed on the machine, or the one named in CHROME_PATH.
 */
import { chromium, type Browser, type Page } from 'playwright-core'
import { fadeProblems, type FadeProblem, type FilmFrame } from '../src/app/layout/pageFade.ts'
import { REVIEW_ROUTE, SEARCH_ROUTE } from '../src/catalog/application/contentPaths.ts'

const PROBLEMS: Record<FadeProblem, string> = {
  flash: "l'écran devient plus sombre ou plus clair que les deux pages",
  abrupt: "la page est remplacée d'un coup",
}
const THEMES = ['dark', 'light'] as const
const DISPLAY_STORAGE_KEY = 'site-cours.affichage'
const ATTEMPTS = 3
const FADED_MS = 1300

const base = new URL(process.argv[2] ?? 'http://localhost:4173/')
const address = (route: string) => new URL(route.replace(/^\//, ''), base).href

/** How a visitor leaves a page for another. */
const CHANGES: { name: string; from: string; leave: (page: Page) => Promise<unknown> }[] = [
  {
    name: 'des cours à une matière',
    from: '/',
    leave: (page) => page.locator('main a[href*="/matiere/"]').first().click(),
  },
  {
    name: 'de « Réviser » à « Chercher », par le menu',
    from: REVIEW_ROUTE,
    leave: (page) => page.locator(`header a[href$="${SEARCH_ROUTE}"]`).click(),
  },
  {
    // As from Timmy's home page: the browser loads the site again.
    name: "d'une autre page du navigateur aux cours",
    from: SEARCH_ROUTE,
    leave: (page) => page.evaluate((next) => window.location.assign(next), address('/')),
  },
]

/** Runs in the page: the brightness of a small grid of points of each picture. */
async function readFrames(pictures: string[]): Promise<number[][]> {
  const canvas = document.createElement('canvas')
  canvas.width = 32
  canvas.height = 20
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('No canvas')
  const frames: number[][] = []
  for (const picture of pictures) {
    const image = new Image()
    image.src = `data:image/jpeg;base64,${picture}`
    await image.decode()
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height)
    frames.push(
      Array.from({ length: data.length / 4 }, (_, point) => {
        const [red = 0, green = 0, blue = 0] = data.subarray(point * 4, point * 4 + 3)
        return 0.299 * red + 0.587 * green + 0.114 * blue
      }),
    )
  }
  return frames
}

async function film(
  browser: Browser,
  theme: string,
  { from, leave }: (typeof CHANGES)[number],
): Promise<FilmFrame[]> {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    serviceWorkers: 'block',
  })
  await context.addInitScript(
    ([key, choice]) => window.localStorage.setItem(key ?? '', choice ?? ''),
    [DISPLAY_STORAGE_KEY, JSON.stringify({ theme, textSize: 'normal' })],
  )
  const page = await context.newPage()
  await page.goto(address(from), { waitUntil: 'networkidle' })
  const camera = await context.newCDPSession(page)
  const pictures: string[] = []
  camera.on('Page.screencastFrame', ({ data, sessionId }) => {
    pictures.push(data)
    camera.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await camera.send('Page.startScreencast', { format: 'jpeg', quality: 60, maxWidth: 320 })
  await page.waitForTimeout(200)
  await leave(page)
  await page.waitForTimeout(FADED_MS)
  await camera.send('Page.stopScreencast')
  // Read on an empty page: the policy of the site refuses data: pictures.
  const reader = await browser.newPage()
  const frames = await reader.evaluate(readFrames, pictures)
  await reader.close()
  await context.close()
  return frames
}

const executablePath = process.env.CHROME_PATH
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
let failures = 0
try {
  for (const theme of THEMES) {
    for (const change of CHANGES) {
      let problems: FadeProblem[] = []
      for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
        problems = fadeProblems(await film(browser, theme, change))
        if (problems.length === 0) break
      }
      if (problems.length === 0) continue
      failures += 1
      const said = problems.map((problem) => PROBLEMS[problem]).join(', ')
      console.error(`${change.name}, thème ${theme === 'dark' ? 'sombre' : 'clair'} : ${said}`)
    }
  }
} finally {
  await browser.close()
}
const total = THEMES.length * CHANGES.length
if (failures > 0) {
  console.error(`${failures} changement(s) de page sur ${total} fatiguent les yeux.`)
  process.exit(1)
}
console.log(`${total} changements de page filmés : tous se font en douceur.`)
