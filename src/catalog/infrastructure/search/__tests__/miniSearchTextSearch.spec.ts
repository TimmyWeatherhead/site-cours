import { describe, expect, it } from 'vitest'
import type { SearchableSection } from '../../../application/ports/textSearch.ts'
import { createMiniSearchTextSearch } from '../miniSearchTextSearch.ts'

const section = (
  id: string,
  fields: Partial<Omit<SearchableSection, 'id'>> = {},
): SearchableSection => ({
  id,
  courseId: id.split('#')[0] ?? id,
  anchor: id.split('#')[1] ?? null,
  title: 'Cours',
  tags: [],
  heading: null,
  text: '',
  code: '',
  ...fields,
})

const sections = [
  section('python/poo#heritage', { heading: 'Héritage', text: 'Une classe fille hérite.' }),
  section('python/poo#polymorphisme', { text: 'Le polymorphisme permet de redéfinir.' }),
  section('uml/uml2#classes', { title: 'UML 2', tags: ['uml'], text: 'Diagramme de classes.' }),
  section('patterns/gof#strategy', { title: 'Design Patterns', text: 'Le pattern Strategy.' }),
  section('python/types#intro', { title: 'Typage', text: 'Les design patterns en Python.' }),
  section('python/poo#init', { text: 'Le constructeur.', code: 'def __init__(self): pass' }),
  section('python/poo#self', { text: 'Le paramètre self désigne l’objet.' }),
]
const ids = (query: string) =>
  createMiniSearchTextSearch(sections)
    .search(query)
    .map((hit) => hit.id)

describe('miniSearchTextSearch', () => {
  it('finds a section by a word of its text, ignoring accents and case', () => {
    expect(ids('HERITAGE')).toContain('python/poo#heritage')
    expect(ids('redefinir')).toEqual(['python/poo#polymorphisme'])
  })

  it('finds a word from its first letters', () => {
    expect(ids('héri')).toContain('python/poo#heritage')
  })

  it('forgives a small typo', () => {
    expect(ids('polymorfisme')).toEqual(['python/poo#polymorphisme'])
  })

  it('finds a section by a tag of its course', () => {
    expect(ids('uml')).toContain('uml/uml2#classes')
  })

  it('ranks a match in the course title above a match in the text', () => {
    expect(ids('design patterns')).toEqual(['patterns/gof#strategy', 'python/types#intro'])
  })

  it('finds every word asked, not any of them', () => {
    expect(ids('pattern python')).toEqual(['python/types#intro'])
  })

  it('finds a section by a word of its code, below a match in the text', () => {
    expect(ids('__init__')).toEqual(['python/poo#init'])
    expect(ids('self')).toEqual(['python/poo#self', 'python/poo#init'])
  })

  it('finds nothing for an empty query', () => {
    expect(ids('   ')).toEqual([])
  })
})
