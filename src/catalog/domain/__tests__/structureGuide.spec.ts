import { describe, expect, it } from 'vitest'
import { missingFromGuide, STRUCTURE_GUIDE_FILE } from '../structureGuide.ts'

describe('structure guide of a course (Cours/guide-redaction)', () => {
  it('is the document that describes the order and structure of a course', () => {
    expect(STRUCTURE_GUIDE_FILE).toBe(
      'guide-redaction/ordonnancement-structure-cours-pour-affichage-web.md',
    )
  })

  it('finds nothing missing when the guide cites every element', () => {
    expect(
      missingFromGuide('`::: facile` puis **Solution**', ['::: facile', '**Solution**']),
    ).toEqual([])
  })

  it('lists each element the guide no longer cites, once and in order', () => {
    expect(
      missingFromGuide('`::: facile`', ['::: niveau', '::: facile', 'serie', 'serie']),
    ).toEqual(['::: niveau', 'serie'])
  })
})
