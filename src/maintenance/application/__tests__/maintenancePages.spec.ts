import { describe, expect, it } from 'vitest'
import { MAINTENANCE_PAGE, pagesToReplace } from '../maintenancePages.ts'

describe('pagesToReplace', () => {
  it('replaces every page of the built site, at any depth, by the maintenance page', () => {
    expect(
      pagesToReplace([
        'index.html',
        '404.html',
        MAINTENANCE_PAGE,
        'cours/informatique/poo.html',
        'assets/index-1a2b.js',
        'content/catalog.json',
        'sitemap.xml',
      ]),
    ).toEqual(['index.html', '404.html', 'cours/informatique/poo.html'])
  })
})
