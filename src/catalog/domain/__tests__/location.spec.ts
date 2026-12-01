import { describe, expect, it } from 'vitest'
import { locateCourse } from '../location.ts'

describe('locateCourse', () => {
  it('takes the subject and the chapter from the two folders of the path', () => {
    expect(locateCourse('informatique/python/poo.md', {})).toEqual({
      location: { subject: 'informatique', chapter: 'python' },
      warnings: [],
    })
  })

  it('accepts Windows separators', () => {
    expect(locateCourse('informatique\\python\\poo.md', {}).location).toEqual({
      subject: 'informatique',
      chapter: 'python',
    })
  })

  it('lets matiere and chapitre replace the folders, as slugs', () => {
    const result = locateCourse('informatique/python/poo.md', {
      subject: 'Mathématiques',
      chapter: 'Algèbre linéaire',
    })
    expect(result.location).toEqual({ subject: 'mathematiques', chapter: 'algebre-lineaire' })
    expect(result.warnings).toEqual([])
  })

  it('puts a course with one folder in a chapter named like its subject, with a warning', () => {
    expect(locateCourse('informatique/poo.md', {})).toEqual({
      location: { subject: 'informatique', chapter: 'informatique' },
      warnings: [{ code: 'unexpected-depth', line: 1, detail: 'informatique/poo.md' }],
    })
  })

  it('keeps the first two folders of a deeper course, with a warning', () => {
    expect(locateCourse('informatique/python/avance/poo.md', {})).toEqual({
      location: { subject: 'informatique', chapter: 'python' },
      warnings: [
        { code: 'unexpected-depth', line: 1, detail: 'informatique/python/avance/poo.md' },
      ],
    })
  })

  it('never places a course at the root of the content directory: an error', () => {
    for (const overrides of [{}, { subject: 'informatique' }, { subject: 'a', chapter: 'b' }]) {
      expect(locateCourse('poo.md', overrides)).toEqual({
        location: undefined,
        warnings: [{ code: 'course-at-root', line: 1, detail: 'poo.md' }],
      })
    }
  })

  it('does not warn about depth when matiere and chapitre place the course', () => {
    const result = locateCourse('informatique/poo.md', {
      subject: 'informatique',
      chapter: 'python',
    })
    expect(result.location).toEqual({ subject: 'informatique', chapter: 'python' })
    expect(result.warnings).toEqual([])
  })
})
