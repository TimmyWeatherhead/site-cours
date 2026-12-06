import { describe, expect, it } from 'vitest'
import { favoriteCourseList, type CatalogSubjects } from '../favoriteCourseList.ts'

const catalog: CatalogSubjects = {
  subjects: [
    {
      id: 'maths',
      name: 'Mathématiques',
      chapters: [
        {
          courses: [
            { id: 'maths/fil-1/droites', title: 'Droites' },
            { id: 'maths/fil-1/vecteurs', title: 'Vecteurs' },
          ],
        },
      ],
    },
    {
      id: 'informatique',
      name: 'Informatique',
      chapters: [{ courses: [{ id: 'informatique/python/poo', title: 'Programmation objet' }] }],
    },
  ],
}

describe('list of the favorite courses', () => {
  it('gives the title and subject of each favorite, in the order of the favorites', () => {
    expect(
      favoriteCourseList(catalog, (published) =>
        ['informatique/python/poo', 'maths/fil-1/droites'].filter((id) => published.has(id)),
      ),
    ).toEqual([
      { id: 'informatique/python/poo', title: 'Programmation objet', subject: 'Informatique' },
      { id: 'maths/fil-1/droites', title: 'Droites', subject: 'Mathématiques' },
    ])
  })

  it('asks for the favorites among the published courses only', () => {
    let asked: string[] = []
    favoriteCourseList(catalog, (published) => {
      asked = [...published]
      return []
    })
    expect(asked).toEqual([
      'maths/fil-1/droites',
      'maths/fil-1/vecteurs',
      'informatique/python/poo',
    ])
  })
})
