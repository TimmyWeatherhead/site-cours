import { describe, expect, it } from 'vitest'
import {
  chapterPlace,
  MENU_TOP,
  parseMenuPlace,
  serializeMenuPlace,
  subjectPlace,
} from '../menuPlace.ts'

describe('menu place', () => {
  it('is the list of the subjects, a subject, or a chapter of a subject', () => {
    expect(MENU_TOP).toEqual({ subjectId: null, chapterId: null })
    expect(subjectPlace('maths')).toEqual({ subjectId: 'maths', chapterId: null })
    expect(chapterPlace('maths', 'fil-1')).toEqual({ subjectId: 'maths', chapterId: 'fil-1' })
  })

  it('comes back as it was saved', () => {
    for (const place of [MENU_TOP, subjectPlace('maths'), chapterPlace('maths', 'fil-1')]) {
      expect(parseMenuPlace(serializeMenuPlace(place))).toEqual(place)
    }
  })

  it('goes back to the top when nothing readable was saved, or in the older format', () => {
    const older = '{"version":1,"branch":["subject:maths","all-courses"]}'
    for (const text of [null, '', '{', 'null', '[]', '{"version":2}', older]) {
      expect(parseMenuPlace(text)).toEqual(MENU_TOP)
    }
  })
})
