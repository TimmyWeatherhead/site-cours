import { describe, expect, it } from 'vitest'
import {
  createExerciseIndexer,
  matchingExercises,
  publishedExercises,
  type PublishedCourses,
} from '../exerciseIndex.ts'

const exercise = (number: number, statement: string, difficulty = '') =>
  `<h3 id="ex-${number}">Exercice ${number} — Nom ${number}</h3>${difficulty}<p>${statement}</p>` +
  '<details class="solution"><summary>solution</summary><p>Voilà.</p></details>'

const html =
  exercise(1, 'Calculer 2 + 2.', '<p><strong>Difficulté : 1/5</strong></p>') +
  exercise(2, "Avec les données de l'exercice 1, conclure.") +
  exercise(3, 'Compter les pièces.')
const toc = [
  { anchor: 'exercices', text: 'Exercices corrigés' },
  { anchor: 'ex-1', text: 'Exercice 1 — Nom 1' },
  { anchor: 'ex-2', text: 'Exercice 2 — Nom 2' },
  { anchor: 'ex-3', text: 'Exercice 3 — Nom 3' },
]
const course = (id: string, grade: string | null) => ({
  id,
  title: `Cours ${id}`,
  contentPath: `courses/${id}.json`,
  grade,
})
const catalog: PublishedCourses = {
  subjects: [
    { id: 'maths', chapters: [{ courses: [course('m1', 'terminale')] }] },
    { id: 'physique', chapters: [{ courses: [course('p1', 'seconde')] }] },
  ],
}

describe('list of the exercises', () => {
  const indexer = createExerciseIndexer()
  indexer.readCourse('m1', { html, toc })
  indexer.readCourse('p1', { html, toc })
  indexer.readCourse('retire', { html, toc })
  indexer.readCourse('sans', { html: '<p>Rien.</p>', toc: [] })
  const index = indexer.document()

  it('is written by the build without the exercises that lean on another', () => {
    expect(indexer.file).toBe('exercises.json')
    expect(index.courses.map(({ id }) => id)).toEqual(['m1', 'p1', 'retire'])
    expect(index.courses[0]?.exercises).toEqual([
      { anchor: 'ex-1', name: 'Nom 1', difficulty: 1 },
      { anchor: 'ex-3', name: 'Nom 3', difficulty: null },
    ])
  })

  it('shows only the exercises of the courses still published', () => {
    const published = publishedExercises(catalog, index)
    expect(published.map(({ id }) => id)).toEqual(['m1#ex-1', 'm1#ex-3', 'p1#ex-1', 'p1#ex-3'])
    expect(published[0]).toMatchObject({ subjectId: 'maths', gradeId: 'terminale' })
  })

  it('follows the choice; an exercise without difficulty comes only with any', () => {
    const published = publishedExercises(catalog, index)
    const found = (choice: Partial<Parameters<typeof matchingExercises>[1]>) =>
      matchingExercises(published, {
        gradeId: null,
        subjectId: null,
        difficulty: null,
        ...choice,
      }).map(({ id }) => id)
    expect(found({})).toHaveLength(4)
    expect(found({ gradeId: 'terminale' })).toEqual(['m1#ex-1', 'm1#ex-3'])
    expect(found({ subjectId: 'physique', difficulty: 1 })).toEqual(['p1#ex-1'])
    expect(found({ difficulty: 4 })).toEqual([])
  })
})
