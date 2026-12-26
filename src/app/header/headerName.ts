/**
 * The name after « ~/ » in the header: the tab of the home page the visitor is
 * in or, on « Réviser » and « S'entraîner », the name of the page itself
 * (asked by Timmy on 2026-12-26).
 */
import { REVIEW_ROUTE, TRAINING_ROUTE } from '../../catalog/application/contentPaths.ts'
import { tabOfRoute, type HomeTab } from '../home/homeTabs.ts'

export type HeaderName = Omit<HomeTab, 'id'>

const NAMED_PAGES: readonly HeaderName[] = [
  { routeName: 'review', route: REVIEW_ROUTE, label: 'Réviser', longLabel: 'Réviser' },
  { routeName: 'training', route: TRAINING_ROUTE, label: "S'entraîner", longLabel: "S'entraîner" },
]

/** The name of a page by its route name; the courses tab for a page without its own name. */
export function headerNameOfRoute(routeName: string | undefined): HeaderName {
  return NAMED_PAGES.find((page) => page.routeName === routeName) ?? tabOfRoute(routeName)
}
