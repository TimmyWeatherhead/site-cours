import { describe, expect, it } from 'vitest'
import { searchAddress, searchFromAddress } from '../searchAddress.ts'

describe('searchAddress', () => {
  it('writes the words and the filters chosen in the address, in French', () => {
    expect(
      searchAddress('héritage', {
        subject: 'informatique',
        chapter: 'informatique/python',
        tag: 'poo',
        level: 'debutant',
        grade: 'bac-1',
      }),
    ).toEqual({
      path: '/recherche',
      query: {
        q: 'héritage',
        matiere: 'informatique',
        chapitre: 'informatique/python',
        etiquette: 'poo',
        niveau: 'debutant',
        classe: 'bac-1',
      },
    })
  })

  it('leaves out the empty words and the filters not chosen', () => {
    expect(searchAddress('  ', { tag: 'poo', level: '' })).toEqual({
      path: '/recherche',
      query: { etiquette: 'poo' },
    })
  })
})

describe('searchFromAddress', () => {
  it('reads the words and the filters of the address', () => {
    expect(searchFromAddress({ q: 'uml', chapitre: 'informatique/uml', niveau: 'avance' })).toEqual(
      { query: 'uml', filters: { chapter: 'informatique/uml', level: 'avance' } },
    )
  })

  it('ignores the parameters given twice or empty', () => {
    expect(searchFromAddress({ q: ['a', 'b'], matiere: '', etiquette: null })).toEqual({
      query: '',
      filters: {},
    })
  })
})
