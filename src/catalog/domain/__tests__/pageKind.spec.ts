import { describe, expect, it } from 'vitest'
import { isLesson, PATH_CHAPTER_ID, subjectsWithPath, TIPS_CHAPTER_ID } from '../pageKind.ts'

describe('isLesson', () => {
  it('counts a page of a chapter of courses as a course', () => {
    expect(isLesson('fil-1-linearite')).toBe(true)
    expect(isLesson('python')).toBe(true)
  })

  it('does not count the pages of a path, like its directory of resources', () => {
    expect(isLesson(PATH_CHAPTER_ID)).toBe(false)
  })

  it('does not count the tip sheets', () => {
    expect(isLesson(TIPS_CHAPTER_ID)).toBe(false)
  })
})

describe('subjectsWithPath', () => {
  it('keeps the subjects with a path page or with courses, not those with tips only', () => {
    const subject = (id: string, ...chapters: string[]) => ({
      id,
      name: id,
      description: null,
      chapters: chapters.map((chapter) => ({
        id: chapter,
        name: chapter,
        description: null,
        courses: [],
      })),
    })
    const subjects = [
      subject('maths', PATH_CHAPTER_ID),
      subject('physique', 'ondes', TIPS_CHAPTER_ID),
      subject('fiches', TIPS_CHAPTER_ID),
    ]
    expect(subjectsWithPath(subjects).map(({ id }) => id)).toEqual(['maths', 'physique'])
  })
})
