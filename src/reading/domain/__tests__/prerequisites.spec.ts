import { describe, expect, it } from 'vitest'
import { prerequisiteLinks } from '../prerequisites.ts'

describe('prerequisiteLinks', () => {
  it('reads the links after « Vient de », up to the next bold label', () => {
    const body = `
> **Fil rouge 1** · **Vient de** : [intégrales (Tle)](integrales.md), [dérivées](derivees-differentielles.md) · **Sert à** : [F311](f311.md)

# Ce que la notion représente
`
    expect(prerequisiteLinks(body)).toEqual(['integrales.md', 'derivees-differentielles.md'])
  })

  it('reads a list that ends the line, and links with a section anchor', () => {
    expect(prerequisiteLinks('> **Vient de** : [pente](../fil-2/pente.md#tangente)')).toEqual([
      '../fil-2/pente.md#tangente',
    ])
  })

  it('finds nothing in a course without « Vient de »', () => {
    expect(prerequisiteLinks('# Titre\n\nTexte avec [un lien](autre.md).')).toEqual([])
  })
})
