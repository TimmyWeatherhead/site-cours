/**
 * The side menu, read from top to bottom as one continuous list of every
 * page of the site (asked by Timmy on 2026-12-07): the pages of the site
 * (home tabs, search, revision), the favorite courses, the tip sheets of
 * every subject, the subjects with their courses, and what is about the
 * site. Each section has a short heading in the code font (« # site »).
 */
import {
  CAREERS_ROUTE,
  LEGAL_ROUTE,
  PATHS_ROUTE,
  PROJECT_MAP_ROUTE,
  REVIEW_ROUTE,
  SEARCH_ROUTE,
} from '../../catalog/application/contentPaths.ts'
import { SITE_SETTINGS } from '../../config/application/siteSettings.ts'
import type { PageSwitches } from '../../config/siteConfig.ts'

export type MenuSectionId = 'site' | 'favorites' | 'tips' | 'subjects' | 'about'

export interface MenuSection {
  readonly id: MenuSectionId
  /** Heading shown after « # ». */
  readonly label: string
}

export interface MenuLink {
  readonly route: string
  /** Sign in the code font before the name (« ~/ », « $ »). */
  readonly prompt: string
  readonly label: string
}

export const MENU_SECTIONS: readonly MenuSection[] = [
  { id: 'site', label: 'site' },
  { id: 'favorites', label: 'favoris' },
  { id: 'tips', label: 'tips' },
  { id: 'subjects', label: 'matières' },
  { id: 'about', label: 'à propos' },
]

/** The pages of the site, at the top of the menu, without those the admin switched off. */
export function siteMenuLinks({ careers }: PageSwitches): readonly MenuLink[] {
  return [
    { route: '/', prompt: '~/', label: 'Cours' },
    { route: PATHS_ROUTE, prompt: '~/', label: 'Parcours' },
    ...(careers ? [{ route: CAREERS_ROUTE, prompt: '~/', label: 'Métiers' }] : []),
    { route: PROJECT_MAP_ROUTE, prompt: '~/', label: 'Projet industriel' },
    { route: SEARCH_ROUTE, prompt: '$ ', label: 'Recherche' },
    { route: REVIEW_ROUTE, prompt: '$ ', label: 'Réviser' },
  ]
}

export const SITE_LINKS = siteMenuLinks(SITE_SETTINGS)

/** What is about the site, at the bottom of the menu. */
export const ABOUT_LINKS: readonly MenuLink[] = [
  { route: LEGAL_ROUTE, prompt: '~/', label: 'Mentions légales' },
]

/** Name of a section by its id. */
export function sectionLabel(id: MenuSectionId): string {
  return MENU_SECTIONS.find((section) => section.id === id)?.label ?? id
}
