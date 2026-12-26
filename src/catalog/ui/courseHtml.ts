/**
 * Adapts the HTML written by the build to where the site is served.
 *
 * The build writes paths relative to the content folder (`media/...`) and
 * course routes from the site root (`/cours/...`). In the browser, the page
 * of a course lives at `<base>cours/<id>`, so an image must be read from
 * `<base>content/media/...` and a link must start with the base of the site
 * (`/site-cours/` on GitHub Pages).
 */
import { COURSE_ROUTE } from '../application/contentPaths.ts'
import { CONTENT_FOLDER } from '../application/contentDocuments.ts'

const NOT_RELATIVE = /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i
const COURSE_LINK = `${COURSE_ROUTE}/`

/** @param siteBase base URL of the site, ending with `/` (`import.meta.env.BASE_URL`). */
export function prepareCourseHtml(html: string, siteBase: string): string {
  const template = document.createElement('template')
  template.innerHTML = html

  for (const image of template.content.querySelectorAll('img')) {
    const source = image.getAttribute('src')
    if (source !== null && !NOT_RELATIVE.test(source)) {
      image.setAttribute('src', `${siteBase}${CONTENT_FOLDER}/${source}`)
    }
  }
  for (const link of template.content.querySelectorAll('a')) {
    const href = link.getAttribute('href')
    if (href?.startsWith(COURSE_LINK)) link.setAttribute('href', siteBase + href.slice(1))
  }
  return template.innerHTML
}

/** Route of a link to a course (`/cours/<id>#anchor`), or undefined for any other link. */
export function courseRouteOf(href: string, siteBase: string): string | undefined {
  const prefix = siteBase + COURSE_LINK.slice(1)
  return href.startsWith(prefix) ? `/${href.slice(siteBase.length)}` : undefined
}

/**
 * Route of the course a click leads to, or undefined when the browser should
 * act as usual: another link, or a new tab or window asked for.
 */
export function courseRouteOfClick(event: MouseEvent, siteBase: string): string | undefined {
  if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
    return undefined
  }
  const link = (event.target as Element | null)?.closest('a')
  return courseRouteOf(link?.getAttribute('href') ?? '', siteBase)
}
