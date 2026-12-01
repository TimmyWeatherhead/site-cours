/**
 * Name of the browser tab (2-7): the page's own title, then the site's name
 * as written in index.html. The site's name is read at the first change,
 * before any page has replaced it.
 */
let siteTitle: string | undefined

export function setPageTitle(title?: string): void {
  siteTitle ??= document.title
  document.title = title ? `${title} · ${siteTitle}` : siteTitle
}
