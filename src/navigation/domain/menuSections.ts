/**
 * The links of the side menu around the courses: the pages of the site at
 * the top, on one line, the two pages to practise above the subjects, and what
 * is about the site at the bottom. The search is in the header, so the menu
 * does not repeat it (chosen by Timmy on 2026-12-24, the menu being too long).
 * « Réviser » is in both: its button alone was hard to find (2026-12-26).
 */
import {
  CAREERS_ROUTE,
  LEGAL_ROUTE,
  PATHS_ROUTE,
  PROJECT_MAP_ROUTE,
  REVIEW_ROUTE,
  TRAINING_ROUTE,
} from '../../catalog/application/contentPaths.ts'
import { SITE_SETTINGS } from '../../config/application/siteSettings.ts'
import type { PageSwitches } from '../../config/siteConfig.ts'
import { TIMMY_HOME } from './timmyHome.ts'

export interface MenuLink {
  readonly route: string
  readonly label: string
}

/** The pages of the site, at the top of the menu, without those the admin switched off. */
export function siteMenuLinks({ careers }: PageSwitches): readonly MenuLink[] {
  return [
    { route: '/', label: 'Cours' },
    { route: PATHS_ROUTE, label: 'Parcours' },
    ...(careers ? [{ route: CAREERS_ROUTE, label: 'Métiers' }] : []),
    { route: PROJECT_MAP_ROUTE, label: 'Indus' },
  ]
}

export const SITE_LINKS = siteMenuLinks(SITE_SETTINGS)

/** The pages to practise, between the filter and the subjects. */
export const TRAINING_LINK: MenuLink = { route: TRAINING_ROUTE, label: "S'entraîner" }
export const REVIEW_LINK: MenuLink = { route: REVIEW_ROUTE, label: 'Réviser' }

/** Timmy's home page, at the bottom of the menu: the header of a tablet has no room for the name. */
export const TIMMY_HOME_LINK = { address: TIMMY_HOME, label: 'Accueil de Timmy' } as const

/** What is about the site, at the bottom of the menu. */
export const ABOUT_LINKS: readonly MenuLink[] = [{ route: LEGAL_ROUTE, label: 'Mentions légales' }]
