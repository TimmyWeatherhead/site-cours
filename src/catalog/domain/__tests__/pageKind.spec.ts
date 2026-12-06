import { describe, expect, it } from 'vitest'
import { isLesson, PATH_CHAPTER_ID, TIPS_CHAPTER_ID } from '../pageKind.ts'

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
