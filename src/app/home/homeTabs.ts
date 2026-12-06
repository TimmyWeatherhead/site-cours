/**
 * The tabs of the home page: « Cours » (every course), « Parcours » (the path
 * chapters of every subject) and « Métiers » (the courses a career needs).
 * Each tab has its own address, so it can be shared; the header names the tab
 * the visitor is in (~/Cours, ~/Parcours, ~/Métiers).
 */
import { CAREERS_ROUTE, PATHS_ROUTE } from '../../catalog/application/contentPaths.ts'

export type HomeTabId = 'courses' | 'paths' | 'careers'

export interface HomeTab {
  readonly id: HomeTabId
  /** Name of the route of the tab (src/router). */
  readonly routeName: string
  readonly route: string
  /** Short name, after « ~/ ». */
  readonly label: string
  /** Name shown in the header when there is room. */
  readonly longLabel: string
}

export const HOME_TABS: readonly HomeTab[] = [
  { id: 'courses', routeName: 'home', route: '/', label: 'Cours', longLabel: 'Tous les cours' },
  {
    id: 'paths',
    routeName: 'paths',
    route: PATHS_ROUTE,
    label: 'Parcours',
    longLabel: 'Tous les parcours',
  },
  {
    id: 'careers',
    routeName: 'careers',
    route: CAREERS_ROUTE,
    label: 'Métiers',
    longLabel: 'Métiers',
  },
]

/** Id of the chapter folder that holds the path of a subject (`mathematiques/parcours/`). */
export const PATH_CHAPTER_ID = 'parcours'

const [COURSES_TAB] = HOME_TABS as [HomeTab, ...HomeTab[]]

/** The tab of a page by its route name; the courses tab for every other page. */
export function tabOfRoute(routeName: string | undefined): HomeTab {
  return HOME_TABS.find((tab) => tab.routeName === routeName) ?? COURSES_TAB
}

/** The subjects that have a path chapter, with only that chapter. */
export function pathChapters<S extends { chapters: readonly { id: string }[] }>(
  subjects: readonly S[],
): S[] {
  return subjects
    .map((subject) => ({
      ...subject,
      chapters: subject.chapters.filter((chapter) => chapter.id === PATH_CHAPTER_ID),
    }))
    .filter((subject) => subject.chapters.length > 0)
}
