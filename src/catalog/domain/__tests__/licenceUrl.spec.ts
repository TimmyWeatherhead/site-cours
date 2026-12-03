import { describe, expect, it } from 'vitest'
import { licenceUrl } from '../licenceUrl.ts'

describe('licenceUrl', () => {
  it('links a Creative Commons licence to its French deed', () => {
    expect(licenceUrl('CC BY-SA 4.0')).toBe(
      'https://creativecommons.org/licenses/by-sa/4.0/deed.fr',
    )
    expect(licenceUrl('cc by 3.0')).toBe('https://creativecommons.org/licenses/by/3.0/deed.fr')
    expect(licenceUrl('CC-BY-NC-ND  4.0')).toBe(
      'https://creativecommons.org/licenses/by-nc-nd/4.0/deed.fr',
    )
  })

  it('links CC0 to the public domain dedication', () => {
    expect(licenceUrl('CC0')).toBe('https://creativecommons.org/publicdomain/zero/1.0/deed.fr')
    expect(licenceUrl('CC0 1.0')).toBe('https://creativecommons.org/publicdomain/zero/1.0/deed.fr')
  })

  it('gives no link for any other licence', () => {
    expect(licenceUrl('MIT')).toBeNull()
    expect(licenceUrl('Tous droits réservés')).toBeNull()
    expect(licenceUrl('CC BY-XX 4.0')).toBeNull()
  })
})
