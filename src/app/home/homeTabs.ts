/**
 * The tabs of the home page: « Cours » (every course), « Parcours » (how to
 * read every subject), « Métiers » (the courses a career needs) and « Indus »
 * (the page « Projet industriel », asked as a tab by Timmy on 2026-12-24).
 * Each tab has its own address, so it can be shared; the header names the tab
 * the visitor is in (~/Cours, ~/Parcours, ~/Métiers, ~/Indus). The admin may
 * switch « Métiers » off (config/site.json, « careers »: false).
 */
import {
  CAREERS_ROUTE,
  PATHS_ROUTE,
  PROJECT_MAP_ROUTE,
} from '../../catalog/application/contentPaths.ts'
import { SITE_SETTINGS } from '../../config/application/siteSettings.ts'
import type { PageSwitches } from '../../config/siteConfig.ts'
import { isLesson, PATH_CHAPTER_ID } from '../../catalog/domain/pageKind.ts'

export type HomeTabId = 'courses' | 'paths' | 'careers' | 'project-map'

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

const COURSES_TAB: HomeTab = {
  id: 'courses',
  routeName: 'home',
  route: '/',
  label: 'Cours',
  longLabel: 'Tous les cours',
}
const PATHS_TAB: HomeTab = {
  id: 'paths',
  routeName: 'paths',
  route: PATHS_ROUTE,
  label: 'Parcours',
  longLabel: 'Tous les parcours',
}
const CAREERS_TAB: HomeTab = {
  id: 'careers',
  routeName: 'careers',
  route: CAREERS_ROUTE,
  label: 'Métiers',
  longLabel: 'Métiers',
}
const PROJECT_MAP_TAB: HomeTab = {
  id: 'project-map',
  routeName: 'project-map',
  route: PROJECT_MAP_ROUTE,
  label: 'Indus',
  longLabel: 'Indus',
}

/** The tabs of the site, without the pages the admin switched off. */
export function homeTabs({ careers }: PageSwitches): readonly HomeTab[] {
  return [COURSES_TAB, PATHS_TAB, ...(careers ? [CAREERS_TAB] : []), PROJECT_MAP_TAB]
}

export const HOME_TABS = homeTabs(SITE_SETTINGS)

/** The tab of a page by its route name; the courses tab for every other page. */
export function tabOfRoute(
  routeName: string | undefined,
  tabs: readonly HomeTab[] = HOME_TABS,
): HomeTab {
  return tabs.find((tab) => tab.routeName === routeName) ?? COURSES_TAB
}

/** The subjects of the « Parcours » tab: those with a path page or with courses to put in order. */
export function subjectsWithPath<S extends { chapters: readonly { id: string }[] }>(
  subjects: readonly S[],
): S[] {
  return subjects.filter((subject) =>
    subject.chapters.some((chapter) => chapter.id === PATH_CHAPTER_ID || isLesson(chapter.id)),
  )
}
