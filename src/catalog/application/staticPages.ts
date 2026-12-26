/**
 * Pages written next to index.html when the site is built, one per address
 * a visitor or a search engine can open directly.
 *
 * GitHub Pages answers an unknown address with 404.html and the HTTP status
 * 404: the visitor sees the page, but a search engine drops it. A file
 * `cours/informatique/uml/uml2.html` is served at `/cours/informatique/uml/uml2`
 * with the status 200, so every link of the site keeps its address.
 *
 * The home page (index.html) and the page shown for an unknown address
 * (404.html, served with the status 404) are listed too, so every page gets
 * its own metadata. Each page says what it shows, so its metadata can be
 * written from the catalog. Paths use `/` and are relative to the root of
 * the built site. A page the admin switched off (config/site.json) has no file.
 */
import {
  CAREERS_ROUTE,
  COURSE_ROUTE,
  gradeAddress,
  PATHS_ROUTE,
  PROJECT_MAP_ROUTE,
  LEGAL_ROUTE,
  REVIEW_ROUTE,
  SEARCH_ROUTE,
  SUBJECT_ROUTE,
  TRAINING_ROUTE,
  subjectAddress,
} from './contentPaths.ts'
import type { CatalogDocument } from './contentDocuments.ts'
import { gradeChoices } from './gradeCourses.ts'
import { DEFAULT_SITE_CONFIG, type PageSwitches } from '../../config/siteConfig.ts'

/** The page built by Vite, copied to every other page. */
export const HOME_FILE = 'index.html'
/** The page GitHub Pages serves for an unknown address. */
export const NOT_FOUND_FILE = '404.html'

export type StaticPage =
  | {
      readonly kind: 'course'
      readonly file: string
      readonly subjectId: string
      readonly courseId: string
    }
  | { readonly kind: 'subject'; readonly file: string; readonly subjectId: string }
  | { readonly kind: 'grade'; readonly file: string; readonly gradeId: string }
  | {
      readonly kind:
        | 'home'
        | 'paths'
        | 'careers'
        | 'project-map'
        | 'search'
        | 'review'
        | 'training'
        | 'legal'
        | 'not-found'
      readonly file: string
    }

export function staticPages(
  catalog: CatalogDocument,
  { careers }: PageSwitches = DEFAULT_SITE_CONFIG,
): StaticPage[] {
  const careersPage: StaticPage = { kind: 'careers', file: pageFile(CAREERS_ROUTE) }
  const courses = catalog.subjects.flatMap((subject) =>
    subject.chapters.flatMap((chapter) =>
      chapter.courses.map((course): StaticPage => ({
        kind: 'course',
        file: pageFile(`${COURSE_ROUTE}/${course.id}`),
        subjectId: subject.id,
        courseId: course.id,
      })),
    ),
  )
  const subjects = catalog.subjects.map((subject): StaticPage => ({
    kind: 'subject',
    file: pageFile(`${SUBJECT_ROUTE}/${subject.id}`),
    subjectId: subject.id,
  }))
  const grades = gradeChoices(catalog).map(({ id }): StaticPage => ({
    kind: 'grade',
    file: pageFile(gradeAddress(id)),
    gradeId: id,
  }))
  return [
    { kind: 'home', file: HOME_FILE },
    ...courses,
    ...subjects,
    ...grades,
    { kind: 'paths', file: pageFile(PATHS_ROUTE) },
    ...(careers ? [careersPage] : []),
    { kind: 'project-map', file: pageFile(PROJECT_MAP_ROUTE) },
    { kind: 'search', file: pageFile(SEARCH_ROUTE) },
    { kind: 'review', file: pageFile(REVIEW_ROUTE) },
    { kind: 'training', file: pageFile(TRAINING_ROUTE) },
    { kind: 'legal', file: pageFile(LEGAL_ROUTE) },
    { kind: 'not-found', file: NOT_FOUND_FILE },
  ]
}

/** Address of a subject's page, relative to the site: `matiere/informatique`. */
export function subjectPath(subjectId: string): string {
  return subjectAddress(subjectId).replace(/^\//, '')
}

/** `/cours/a/b` → `cours/a/b.html`. */
function pageFile(route: string): string {
  return `${route.replace(/^\//, '')}.html`
}
