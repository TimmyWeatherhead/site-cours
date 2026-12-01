import { describe, expect, it } from 'vitest'
import { displayNameFromSlug } from '../displayName.ts'

describe('displayNameFromSlug', () => {
  it('capitalises a single word', () => {
    expect(displayNameFromSlug('python')).toBe('Python')
  })

  it('turns hyphens into spaces and capitalises only the first letter', () => {
    expect(displayNameFromSlug('analyse-du-besoin')).toBe('Analyse du besoin')
  })

  it('keeps digits and collapses repeated separators', () => {
    expect(displayNameFromSlug('uml2--par-la-pratique')).toBe('Uml2 par la pratique')
  })

  it('ignores leading and trailing separators', () => {
    expect(displayNameFromSlug('-design-patterns-')).toBe('Design patterns')
  })

  it('returns an empty name for an empty slug', () => {
    expect(displayNameFromSlug('')).toBe('')
  })
})
