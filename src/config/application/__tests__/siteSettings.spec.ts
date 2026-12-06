import { describe, expect, it } from 'vitest'
import siteJson from '../../../../config/site.json'
import { parseSiteConfig } from '../../siteConfig.ts'
import { SITE_SETTINGS } from '../siteSettings.ts'

describe('SITE_SETTINGS', () => {
  it('are the settings of config/site.json, which is valid', () => {
    const { config, problems } = parseSiteConfig(siteJson)
    expect(problems).toEqual([])
    expect(SITE_SETTINGS).toEqual(config)
  })

  it('name Marklhor as the maker of the site, as asked by Timmy', () => {
    expect(SITE_SETTINGS.identity.maker).toBe('Marklhor')
  })
})
