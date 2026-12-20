import { describe, expect, it } from 'vitest'
import { readCourse } from '../course.ts'
import { createLevelScale } from '../levels.ts'

const scale = createLevelScale(['Débutant', 'Intermédiaire', 'Avancé', 'Expert']).scale
const doc = (...lines: string[]) => lines.join('\n')

describe('readCourse', () => {
  it('reads every field of the contract', () => {
    const text = doc(
      '---',
      'titre: La Programmation Orientée Objet en Python',
      'tags: [python, poo]',
      'niveau: debutant-avance',
      'ordre: 1',
      'resume: Classes et objets.',
      'serie: poo',
      'matiere: informatique',
      'chapitre: python',
      'brouillon: non',
      '---',
      '# Les classes',
    )
    const { course, warnings } = readCourse('poo.md', text, scale)
    expect(warnings).toEqual([])
    expect(course).toMatchObject({
      id: 'poo',
      title: 'La Programmation Orientée Objet en Python',
      tags: ['python', 'poo'],
      order: 1,
      summary: 'Classes et objets.',
      series: 'poo',
      subject: 'informatique',
      chapter: 'python',
      draft: false,
      body: '# Les classes',
      bodyFirstLine: 12,
    })
    expect([course?.level?.from.name, course?.level?.to.name]).toEqual(['Débutant', 'Avancé'])
  })

  it('keeps the school year of the course as written, for the reading levels', () => {
    const { course, warnings } = readCourse(
      'derivees.md',
      doc('---', 'titre: Dérivées', 'classe: BAC+1', '---', 'Texte'),
      scale,
    )
    expect(warnings).toEqual([])
    expect(course?.grade).toBe('BAC+1')
  })

  it('keeps the tracks of a course shared by several tracks (filiere), in order', () => {
    const { course, warnings } = readCourse(
      'algebre.md',
      doc(
        '---',
        'titre: Algèbre linéaire',
        'classe: BAC+1',
        'filiere: [BUT, prépa, BUT]',
        '---',
        'Texte',
      ),
      scale,
    )
    expect(warnings).toEqual([])
    expect(course?.tracks).toEqual(['BUT', 'prépa'])
  })

  it('reads the stable reference of a course (id) and keeps the id of its address', () => {
    const { course, warnings } = readCourse(
      'a1-besoin.md',
      doc('---', 'id: Timmy-IND-ACQ-RIDE-001', 'titre: Besoin', '---', 'Texte'),
      scale,
    )
    expect(warnings).toEqual([])
    expect(course?.reference).toBe('Timmy-IND-ACQ-RIDE-001')
    expect(course?.id).toBe('a1-besoin')
  })

  it('keeps the careers a course declares itself (metiers), without a warning', () => {
    const { course, warnings } = readCourse(
      'neuf.md',
      '---\ntitre: Neuf\nmetiers: [Maintenance, Qualité]\n---\nTexte',
      { levels: [] },
    )
    expect(course?.careers).toEqual(['Maintenance', 'Qualité'])
    expect(warnings).toEqual([])
  })

  it('has no tracks when the field is absent', () => {
    const { course } = readCourse('poo.md', doc('---', 'titre: POO', '---', 'x'), scale)
    expect(course?.tracks).toBeUndefined()
  })

  it('is a course with only a title', () => {
    const { course, warnings } = readCourse(
      'Design-Patterns.md',
      doc('---', 'titre: DP', '---', 'x'),
      scale,
    )
    expect(course).toEqual({
      id: 'design-patterns',
      title: 'DP',
      tags: [],
      draft: false,
      body: 'x',
      bodyFirstLine: 4,
    })
    expect(warnings).toEqual([])
  })

  it('is not a course without a title, and says so for the report', () => {
    const { course, warnings } = readCourse('notes.md', '# Notes\n', scale)
    expect(course).toBeUndefined()
    expect(warnings).toEqual([{ code: 'not-a-course', line: 1, detail: 'notes.md' }])
  })

  it('marks a draft', () => {
    const { course } = readCourse('a.md', doc('---', 'titre: A', 'brouillon: oui', '---'), scale)
    expect(course?.draft).toBe(true)
  })

  it('accepts a single tag written as text and removes repeated tags', () => {
    const { course } = readCourse('a.md', doc('---', 'titre: A', 'tags: python', '---'), scale)
    expect(course?.tags).toEqual(['python'])
    const repeated = readCourse('a.md', doc('---', 'titre: A', 'tags: [a, b, a]', '---'), scale)
    expect(repeated.course?.tags).toEqual(['a', 'b'])
  })

  it('ignores wrong values with a warning on their line, and keeps the course', () => {
    const text = doc(
      '---',
      'titre: A',
      'ordre: premier',
      'brouillon: peut-etre',
      'resume: [x]',
      '---',
    )
    const { course, warnings } = readCourse('a.md', text, scale)
    expect(course).toMatchObject({ title: 'A', draft: false })
    expect(course?.order).toBeUndefined()
    expect(course?.summary).toBeUndefined()
    expect(warnings).toEqual([
      { code: 'invalid-value', line: 3, detail: 'ordre' },
      { code: 'invalid-value', line: 4, detail: 'brouillon' },
      { code: 'invalid-value', line: 5, detail: 'resume' },
    ])
  })

  it('warns about an unknown field, on its line', () => {
    const { warnings } = readCourse('a.md', doc('---', 'titre: A', 'source: x', '---'), scale)
    expect(warnings).toEqual([{ code: 'unknown-field', line: 3, detail: 'source' }])
  })

  it('reports level warnings on the line of the level and returns the extended scale', () => {
    const text = doc('---', 'titre: A', 'niveau: debutant-maitre', '---')
    const result = readCourse('a.md', text, scale)
    expect(result.warnings).toEqual([{ code: 'unknown-level', line: 3, detail: 'maitre' }])
    expect(result.scale.levels.map((level) => level.id)).toContain('maitre')
    expect(result.course?.level?.to.id).toBe('maitre')
  })

  it('passes on the front matter warnings', () => {
    const { warnings } = readCourse('a.md', doc('---', 'titre: A', 'oops', '---'), scale)
    expect(warnings).toEqual([{ code: 'invalid-line', line: 3, detail: 'oops' }])
  })

  it('counts lines the same way with Windows line endings', () => {
    const { course } = readCourse('a.md', '---\r\ntitre: A\r\n---\r\n\r\n# B', scale)
    expect(course?.bodyFirstLine).toBe(4)
  })
})
