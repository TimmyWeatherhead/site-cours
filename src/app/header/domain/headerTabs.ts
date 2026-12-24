/**
 * The name the header gives to the page the visitor is in: the tabs of the
 * home page (~/Cours, ~/Parcours, ~/Métiers) and ~/Indus for the page
 * « Projet industriel » (asked by Timmy on 2026-12-24), which is not a tab of
 * the home page.
 */
import { PROJECT_MAP_ROUTE } from '../../../catalog/application/contentPaths.ts'
import { COURSES_TAB, HOME_TABS, type HomeTab, type HomeTabId } from '../../home/homeTabs.ts'

export interface HeaderTab extends Omit<HomeTab, 'id'> {
  readonly id: HomeTabId | 'project-map'
}

const PROJECT_MAP_TAB: HeaderTab = {
  id: 'project-map',
  routeName: 'project-map',
  route: PROJECT_MAP_ROUTE,
  label: 'Indus',
  longLabel: 'Indus',
}

export function headerTabs(tabs: readonly HomeTab[]): readonly HeaderTab[] {
  return [...tabs, PROJECT_MAP_TAB]
}

export const HEADER_TABS = headerTabs(HOME_TABS)

/** The name of a page by its route name; the courses tab for every other page. */
export function tabOfRoute(
  routeName: string | undefined,
  tabs: readonly HeaderTab[] = HEADER_TABS,
): HeaderTab {
  return tabs.find((tab) => tab.routeName === routeName) ?? COURSES_TAB
}
