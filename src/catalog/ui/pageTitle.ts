/**
 * Name of the browser tab (2-7): the page's own title, then the site's name.
 * The site's name is read once: from the `og:site_name` tag a pre-generated
 * page carries (its title already names the page, see pageMetadata.ts),
 * else from the title of index.html, before any page has replaced it.
 */
let siteTitle: string | undefined

export function setPageTitle(title?: string): void {
  siteTitle ??=
    document.querySelector('meta[property="og:site_name"]')?.getAttribute('content') ??
    document.title
  document.title = title ? `${title} · ${siteTitle}` : siteTitle
}
