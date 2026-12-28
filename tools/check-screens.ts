/**
 * Checks that every page of the built site sits well on every screen, from a
 * phone to a wide desktop (asked by Timmy on 2026-12-06): the page must not
 * slide sideways (src/app/layout/sidewaysOverflow.ts), and the header, the
 * side menu and the content must stand where they belong
 * (src/app/layout/screenLayout.ts), and no button may lie over the text or a
 * drawing of a course (src/app/layout/coveredContent.ts). Each page is checked
 *   - when it loads, at each screen size of tools/screens.json;
 *   - once reloaded, at the same size;
 *   - while the window goes from one size to the next without a reload,
 *     smallest to widest and back.
 * Lists what is wrong and fails.
 *
 *   npx vite preview --port 4173 &
 *   node tools/check-screens.ts http://localhost:4173/ [part/count]
 *
 * With « part/count » (for example 3/8), only that shard of the pages is
 * checked (src/app/layout/screenCheckShard.ts): the CI runs the `shards` of
 * tools/screens.json side by side, so that the whole check takes minutes.
 *
 * Uses the Chrome installed on the machine (GitHub's runners have one);
 * another Chrome or Chromium can be named in the CHROME_PATH variable.
 */
import { readFile } from 'node:fs/promises'
import { chromium, type Browser, type Page } from 'playwright-core'
import { pageIsReady } from '../src/router/softPageChange.ts'
import {
  CAREERS_ROUTE,
  COURSE_ROUTE,
  gradeAddress,
  LEGAL_ROUTE,
  PATHS_ROUTE,
  PROJECT_MAP_ROUTE,
  REVIEW_ROUTE,
  SEARCH_ROUTE,
  SUBJECT_ROUTE,
  TRAINING_ROUTE,
} from '../src/catalog/application/contentPaths.ts'
import { gradeChoices } from '../src/catalog/application/gradeCourses.ts'
import { readSiteConfig, SITE_CONFIG_FILE } from '../src/config/siteConfig.ts'
import { CATALOG_FILE, CONTENT_FOLDER } from '../src/catalog/application/contentDocuments.ts'
import type { CatalogDocument } from '../src/catalog/application/contentDocuments.ts'
import { findSidewaysOverflow, type SidewaysOverflow } from '../src/app/layout/sidewaysOverflow.ts'
import { checkScreenLayout, type ScreenLayoutProblem } from '../src/app/layout/screenLayout.ts'
import { findCoveredContent, type CoveredContent } from '../src/app/layout/coveredContent.ts'
import { parseShard, routesOfShard, type Shard } from '../src/app/layout/screenCheckShard.ts'

interface Screen {
  readonly name: string
  readonly width: number
  readonly height: number
  readonly touch: boolean
}
interface ScreensConfig {
  readonly screens: readonly Screen[]
  readonly readyLimitMs: number
  readonly settleMs: number
  readonly parallelPages: number
  readonly shards: number
}
interface Findings {
  readonly overflow: SidewaysOverflow[]
  readonly layout: ScreenLayoutProblem[]
  readonly covered: CoveredContent[]
}

/** A page that does not exist: the page « Page introuvable ». */
const MISSING_PAGE = '/page-qui-n-existe-pas'

/** How often a page still starting is asked whether it is ready. */
const READY_STEP_MS = 50

const PROBLEMS: Record<ScreenLayoutProblem, string> = {
  'header-missing': "l'en-tête n'est pas affiché",
  'header-width': "l'en-tête ne couvre pas toute la largeur de l'écran",
  'header-top': "l'en-tête n'est pas en haut de l'écran",
  'content-missing': "le contenu de la page n'est pas affiché",
  'content-width': "le contenu sort de l'écran sur le côté",
  'content-under-header': "le début du contenu est caché sous l'en-tête",
  'menu-missing': 'le menu des cours manque à côté du contenu',
  'menu-drawer-shown': 'le menu des cours est ouvert sans que personne ne l’ait demandé',
  'menu-over-content': 'le menu des cours recouvre le contenu',
}

const config = JSON.parse(
  await readFile(new URL('screens.json', import.meta.url), 'utf8'),
) as ScreensConfig
const { config: siteConfig } = readSiteConfig(await readFile(SITE_CONFIG_FILE, 'utf8'))
const base = new URL(process.argv[2] ?? 'http://localhost:4173/site-cours/')
const shardText = process.argv[3]
const shard: Shard = shardText ? parseShard(shardText) : { part: 1, count: 1 }
const catalog = (await (
  await fetch(new URL(`${CONTENT_FOLDER}/${CATALOG_FILE}`, base))
).json()) as CatalogDocument
const subjects = catalog.subjects.map((subject) => `${SUBJECT_ROUTE}/${subject.id}`)
const grades = gradeChoices(catalog).map(({ id }) => gradeAddress(id))
const courses = catalog.subjects.flatMap((subject) =>
  subject.chapters.flatMap((chapter) =>
    chapter.courses.map((course) => `${COURSE_ROUTE}/${course.id}`),
  ),
)
const allRoutes = [
  '/',
  SEARCH_ROUTE,
  REVIEW_ROUTE,
  TRAINING_ROUTE,
  LEGAL_ROUTE,
  PATHS_ROUTE,
  ...(siteConfig.careers ? [CAREERS_ROUTE] : []),
  PROJECT_MAP_ROUTE,
  MISSING_PAGE,
  ...subjects,
  ...grades,
  ...courses,
]
const routes = routesOfShard(allRoutes, shard)

let failures = 0
let checks = 0

/**
 * A slow machine may still be starting the page once the network is quiet: it is
 * read when its text is there. Past the limit it is read as it is, so a page that
 * stays empty is still reported.
 */
async function waitUntilReady(page: Page): Promise<void> {
  const limit = Date.now() + config.readyLimitMs
  // Asked again and again: the security rules of the site forbid `waitForFunction`.
  while (!(await page.evaluate(`(${pageIsReady.toString()})(document)`)) && Date.now() < limit) {
    await page.waitForTimeout(READY_STEP_MS)
  }
}

async function settle(page: Page): Promise<void> {
  await waitUntilReady(page)
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(config.settleMs)
  // A drawer still sliding away, or any other move that ends, ends before the
  // page is read (the turning rosette of the error pages never ends).
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().endTime !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  )
}

async function inspect(page: Page, width: number): Promise<Findings> {
  return {
    overflow: await page.evaluate(`(${findSidewaysOverflow.toString()})(document, ${width})`),
    layout: await page.evaluate(`(${checkScreenLayout.toString()})(document, ${width})`),
    covered: await page.evaluate(`(${findCoveredContent.toString()})(document)`),
  }
}

function report(route: string, when: string, findings: Findings): void {
  checks += 1
  if (findings.overflow.length + findings.layout.length + findings.covered.length === 0) return
  failures += 1
  console.error(`${route}, ${when} :`)
  // Written beside the check on GitHub too, where its log asks for an account.
  if (process.env.GITHUB_ACTIONS === 'true') {
    console.log(`::error::${route}, ${when} : ${JSON.stringify(findings).replace(/%/g, '%25')}`)
  }
  for (const problem of findings.layout) console.error(`  ${PROBLEMS[problem]}`)
  for (const item of findings.overflow) {
    console.error(
      `  la page glisse sur le côté à cause de ${item.element} (de ${item.left} à ${item.right} px) « ${item.text} »`,
    )
  }
  for (const item of findings.covered) {
    console.error(`  le bouton « ${item.button} » cache ${item.content} « ${item.text} »`)
  }
}

/** Runs `check` on every route, a few pages at a time. */
async function eachRoute(
  open: () => Promise<Page>,
  check: (page: Page, route: string) => Promise<void>,
) {
  const queue = [...routes]
  await Promise.all(
    Array.from({ length: config.parallelPages }, async () => {
      const page = await open()
      for (let route = queue.shift(); route !== undefined; route = queue.shift()) {
        await check(page, route)
      }
    }),
  )
}

async function loadAndReload(browser: Browser, screen: Screen): Promise<void> {
  const context = await browser.newContext({
    viewport: { width: screen.width, height: screen.height },
    isMobile: screen.touch,
    hasTouch: screen.touch,
  })
  const label = `${screen.name} (${screen.width} px)`
  await eachRoute(
    () => context.newPage(),
    async (page, route) => {
      await page.goto(new URL(route.slice(1), base).href, { waitUntil: 'networkidle' })
      await settle(page)
      report(route, `${label}, au chargement`, await inspect(page, screen.width))
      await page.reload({ waitUntil: 'networkidle' })
      await settle(page)
      report(route, `${label}, après rechargement`, await inspect(page, screen.width))
    },
  )
  await context.close()
}

/** The window goes from the smallest screen to the widest and back, without a reload. */
async function resize(browser: Browser): Promise<void> {
  const [first, ...rest] = config.screens
  if (!first) return
  const steps = [...rest, ...rest.slice(0, -1).reverse(), first]
  const context = await browser.newContext({
    viewport: { width: first.width, height: first.height },
  })
  await eachRoute(
    () => context.newPage(),
    async (page, route) => {
      await page.setViewportSize({ width: first.width, height: first.height })
      await page.goto(new URL(route.slice(1), base).href, { waitUntil: 'networkidle' })
      await settle(page)
      let from = first
      for (const screen of steps) {
        await page.setViewportSize({ width: screen.width, height: screen.height })
        await settle(page)
        const when = `fenêtre passée de ${from.width} à ${screen.width} px sans recharger`
        report(route, when, await inspect(page, screen.width))
        from = screen
      }
    },
  )
  await context.close()
}

const executablePath = process.env.CHROME_PATH
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
try {
  for (const screen of config.screens) await loadAndReload(browser, screen)
  await resize(browser)
} finally {
  await browser.close()
}
const sizes = config.screens.map((screen) => screen.width).join(', ')
if (failures > 0) {
  console.error(`${failures} affichage(s) sur ${checks} ne tiennent pas dans l'écran.`)
  process.exit(1)
}
const scope = shard.count > 1 ? ` (lot ${shard.part} sur ${shard.count})` : ''
console.log(
  `${routes.length} pages${scope}, ${checks} affichages vérifiés (${sizes} px, au chargement, après rechargement et en changeant de taille) : tout est bien placé.`,
)
