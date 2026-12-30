/**
 * The pages of the site around the courses. The four entries always in sight
 * (mainNav.ts) lead to the main ones; these are under the plan of the page
 * « Cours » (use case N1).
 */
import {
  CAREERS_ROUTE,
  LEGAL_ROUTE,
  PATHS_ROUTE,
  REVIEW_ROUTE,
  SAVED_DATA_ANCHOR,
  TIPS_ANCHOR,
} from '../../catalog/application/contentPaths.ts'
import { SITE_SETTINGS } from '../../config/application/siteSettings.ts'
import type { PageSwitches } from '../../config/siteConfig.ts'

export interface MenuLink {
  readonly route: string
  readonly label: string
  /** What the page is for, in a few words. */
  readonly purpose: string
}

/** The pages under the plan, without those the admin switched off. */
export function pagesUnderThePlan({ careers }: PageSwitches): readonly MenuLink[] {
  return [
    { route: PATHS_ROUTE, label: 'Parcours', purpose: 'Par où commencer dans chaque matière' },
    ...(careers
      ? [{ route: CAREERS_ROUTE, label: 'Métiers', purpose: 'Les cours utiles à un poste' }]
      : []),
  ]
}

export const PAGES_UNDER_THE_PLAN = pagesUnderThePlan(SITE_SETTINGS)

/** Under « Plus »: with the four entries, every page is in the menu (asked by Timmy on 2026-12-27). */
export const PAGES_UNDER_MORE: readonly { readonly route: string; readonly label: string }[] = [
  ...PAGES_UNDER_THE_PLAN,
  { route: `/#${TIPS_ANCHOR}`, label: 'Tips' },
  { route: `${REVIEW_ROUTE}#${SAVED_DATA_ANCHOR}`, label: 'Mes données' },
  { route: LEGAL_ROUTE, label: 'Mentions légales' },
]
