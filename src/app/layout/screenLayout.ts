/**
 * Every page must sit well on the screen that shows it, from a phone to a wide
 * desktop, when it loads, when it is reloaded and when the window changes size
 * (asked by Timmy on 2026-12-06). This checks the three parts of the page:
 * the header across the top of the screen, the side menu of the courses (a column
 * beside the content on a wide screen, a drawer kept out of sight on a small one) and the
 * content, below the header and inside the screen.
 *
 * Read right after the page loads, scrolled to the top. Like
 * sidewaysOverflow.ts, the function holds everything it uses: the screen
 * check of the site (tools/check-screens.ts) runs it as is in the browser.
 */

/** What is wrong, as a code; tools/check-screens.ts says it in French. */
export type ScreenLayoutProblem =
  | 'header-missing'
  | 'header-width'
  | 'header-top'
  | 'content-missing'
  | 'content-width'
  | 'content-under-header'
  | 'menu-missing'
  | 'menu-drawer-shown'
  | 'menu-over-content'

export function checkScreenLayout(page: Document, screenWidth: number): ScreenLayoutProblem[] {
  const TOLERANCE = 1
  const view = page.defaultView ?? window
  const problems: ScreenLayoutProblem[] = []
  const shown = (element: Element | null): DOMRect | undefined => {
    if (!element || view.getComputedStyle(element).visibility === 'hidden') return undefined
    const box = element.getBoundingClientRect()
    const onScreen = box.right > TOLERANCE && box.left < screenWidth - TOLERANCE
    return box.width > 0 && box.height > 0 && onScreen ? box : undefined
  }

  const headerElement = page.querySelector('.site-header')
  const header = shown(headerElement)
  if (!header) problems.push('header-missing')
  else {
    if (header.left > TOLERANCE || header.right < screenWidth - TOLERANCE) {
      problems.push('header-width')
    }
    if (Math.abs(header.top) > TOLERANCE) problems.push('header-top')
  }

  const content = shown(page.querySelector('main'))
  if (!content) problems.push('content-missing')
  else {
    if (content.left < -TOLERANCE || content.right > screenWidth + TOLERANCE) {
      problems.push('content-width')
    }
    if (header && content.top < header.bottom - TOLERANCE) problems.push('content-under-header')
  }

  const menuElement = page.getElementById('catalogue')
  const menu = shown(menuElement)
  const drawer = menuElement && view.getComputedStyle(menuElement).position === 'fixed'
  // Only the pages of the courses have the menu (App.vue).
  if (!menuElement) {
    if (page.querySelector('.course-page')) problems.push('menu-missing')
  } else if (drawer) {
    if (menu) problems.push('menu-drawer-shown')
  } else if (!menu) problems.push('menu-missing')
  else if (content && menu.right > content.left + TOLERANCE) problems.push('menu-over-content')
  return problems
}
