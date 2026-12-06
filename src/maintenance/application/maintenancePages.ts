/**
 * The maintenance page is built beside the site (maintenance.html). When
 * config/site.json turns maintenance on, every other page of the built site
 * becomes a copy of it, so that any address, an old link or a search result,
 * shows it; scripts, styles and content stay, unused.
 */
export const MAINTENANCE_PAGE = 'maintenance.html'

/** @param files paths of the built site, relative, with `/`. */
export function pagesToReplace(files: readonly string[]): string[] {
  return files.filter((file) => file.endsWith('.html') && file !== MAINTENANCE_PAGE)
}
