/**
 * Checks that no page of the built site slides sideways on a phone (asked by
 * Timmy on 2026-12-06): at each phone width, on the fixed pages and on every
 * course of the catalog, nothing may stick out of the screen
 * (src/app/layout/sidewaysOverflow.ts). Lists what sticks out and fails.
 *
 *   npx vite preview --port 4173 &
 *   node tools/check-mobile-width.ts http://localhost:4173/site-cours/
 *
 * Uses the Chrome installed on the machine (GitHub's runners have one);
 * another Chrome or Chromium can be named in the CHROME_PATH variable.
 */
import { chromium, type Page } from 'playwright-core'
import {
  CAREERS_ROUTE,
  COURSE_ROUTE,
  LEGAL_ROUTE,
  PATHS_ROUTE,
  REVIEW_ROUTE,
  SEARCH_ROUTE,
  SUBJECT_ROUTE,
} from '../src/catalog/application/contentPaths.ts'
import { CATALOG_FILE, CONTENT_FOLDER } from '../src/catalog/application/contentDocuments.ts'
import type { CatalogDocument } from '../src/catalog/application/contentDocuments.ts'
import { findSidewaysOverflow, type SidewaysOverflow } from '../src/app/layout/sidewaysOverflow.ts'

/** The narrowest phone the site supports, and a common one. */
const PHONE_WIDTHS = [360, 390]
const PHONE_HEIGHT = 800
/** A page that does not exist: the page « Page introuvable ». */
const MISSING_PAGE = '/page-qui-n-existe-pas'
/** Time left to the page to draw its formulas and diagrams once loaded. */
const SETTLE_MS = 400

const base = new URL(process.argv[2] ?? 'http://localhost:4173/site-cours/')
const catalog = (await (
  await fetch(new URL(`${CONTENT_FOLDER}/${CATALOG_FILE}`, base))
).json()) as CatalogDocument
const subjects = catalog.subjects.map((subject) => `${SUBJECT_ROUTE}/${subject.id}`)
const courses = catalog.subjects.flatMap((subject) =>
  subject.chapters.flatMap((chapter) =>
    chapter.courses.map((course) => `${COURSE_ROUTE}/${course.id}`),
  ),
)
const routes = [
  '/',
  SEARCH_ROUTE,
  REVIEW_ROUTE,
  LEGAL_ROUTE,
  PATHS_ROUTE,
  CAREERS_ROUTE,
  MISSING_PAGE,
  ...subjects,
  ...courses,
]

async function overflowOf(page: Page, route: string, width: number): Promise<SidewaysOverflow[]> {
  await page.goto(new URL(route.slice(1), base).href, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(SETTLE_MS)
  return page.evaluate(`(${findSidewaysOverflow.toString()})(document, ${width})`)
}

const executablePath = process.env.CHROME_PATH
const browser = await chromium.launch(executablePath ? { executablePath } : { channel: 'chrome' })
let failures = 0
try {
  for (const width of PHONE_WIDTHS) {
    const context = await browser.newContext({
      viewport: { width, height: PHONE_HEIGHT },
      isMobile: true,
      hasTouch: true,
    })
    const page = await context.newPage()
    for (const route of routes) {
      const found = await overflowOf(page, route, width)
      if (found.length === 0) continue
      failures += 1
      console.error(`${width} px ${route} : la page glisse sur le côté à cause de :`)
      for (const item of found) {
        console.error(`  ${item.element} (de ${item.left} à ${item.right} px) « ${item.text} »`)
      }
    }
    await context.close()
  }
} finally {
  await browser.close()
}
const checked = routes.length * PHONE_WIDTHS.length
if (failures > 0) {
  console.error(`${failures} page(s) sur ${checked} glissent sur le côté sur smartphone.`)
  process.exit(1)
}
console.log(
  `${checked} pages vérifiées à ${PHONE_WIDTHS.join(' et ')} px : aucune ne glisse sur le côté.`,
)
