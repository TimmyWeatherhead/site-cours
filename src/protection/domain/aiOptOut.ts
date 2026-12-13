/**
 * The refusal of the artificial intelligences (asked by Timmy on 2026-12-13),
 * written so that machines read it, as the European directive 2019/790
 * (article 4) and the French Code de la propriété intellectuelle (article
 * L122-5-3) ask for a reservation of text and data mining:
 * - every page carries `robots: noai, noimageai` and the TDMRep tag of the
 *   W3C (`tdm-reservation: 1`);
 * - robots.txt refuses the whole site to the known AI crawlers and leaves it
 *   open to the search engines. A crawler reads it at the root of the domain
 *   only (https://<owner>.github.io/robots.txt), not in the folder of the site.
 *
 * Honest crawlers follow these rules; others do not, and a static site has no
 * server to stop them.
 */

export const AI_OPT_OUT_ROBOTS = ['noai', 'noimageai'] as const
const NO_INDEX = 'noindex'

/** https://www.w3.org/2022/tdmrep/ : « 1 » reserves the rights of text and data mining. */
export const TDM_RESERVATION = { name: 'tdm-reservation', content: '1' } as const

/** The content of the one `robots` tag of a page. */
export function robotsDirectives(indexed: boolean): string {
  return [...(indexed ? [] : [NO_INDEX]), ...AI_OPT_OUT_ROBOTS].join(', ')
}

/** robots.txt: each AI crawler refused the whole site, every other robot let in. */
export function robotsTxt(aiCrawlers: readonly string[], sitemapUrl?: string): string {
  const lines = [
    ...aiCrawlers.map((name) => `User-agent: ${name}`),
    'Disallow: /',
    '',
    'User-agent: *',
    'Allow: /',
    ...(sitemapUrl === undefined ? [] : ['', `Sitemap: ${sitemapUrl}`]),
  ]
  return `${lines.join('\n')}\n`
}
