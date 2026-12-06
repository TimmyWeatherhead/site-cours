import { describe, expect, it } from 'vitest'
import { licenceText, speedText } from '../voiceLabels.ts'

describe('voice labels', () => {
  it('writes a licence as people write it', () => {
    expect(licenceText('CC-BY-4.0')).toBe('CC BY 4.0')
    expect(licenceText('CC-BY-SA-4.0')).toBe('CC BY-SA 4.0')
    expect(licenceText('CC0-1.0')).toBe('CC0')
    expect(licenceText('GPL-3.0-or-later')).toBe('GPL-3.0-or-later')
  })

  it('writes a speed the French way', () => {
    expect(speedText(1)).toBe('1×')
    expect(speedText(1.25)).toBe('1,25×')
  })
})
