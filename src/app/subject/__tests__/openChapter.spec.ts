import { describe, expect, it } from 'vitest'
import {
  chapterToOpen,
  keepChapterChoice,
  readChapterChoice,
  type ChapterWishes,
} from '../openChapter.ts'

const CHAPTERS = ['parcours', 'fil-1', 'fil-2']
const open = (wishes: Partial<ChapterWishes>) =>
  chapterToOpen(CHAPTERS, {
    chosen: undefined,
    addressed: undefined,
    resumed: undefined,
    beside: false,
    ...wishes,
  })

describe('the chapter open on the page of a subject (N3)', () => {
  it('is none on a phone at first, the first one with courses on a computer', () => {
    expect(open({})).toBeUndefined()
    expect(open({ beside: true })).toBe('fil-1')
  })

  it('is the one of the course to take up again, then of the address, then the one chosen', () => {
    expect(open({ resumed: 'fil-2' })).toBe('fil-2')
    expect(open({ resumed: 'fil-2', addressed: 'fil-1' })).toBe('fil-1')
    expect(open({ resumed: 'fil-2', addressed: 'fil-1', chosen: 'parcours' })).toBe('parcours')
  })

  it('stays closed once closed on a phone', () => {
    expect(open({ chosen: null, resumed: 'fil-2' })).toBeUndefined()
    expect(open({ chosen: null, beside: true })).toBe('fil-1')
  })

  it('passes over a chapter that is not shown', () => {
    expect(open({ chosen: 'fil-9', resumed: 'fil-2' })).toBe('fil-2')
  })

  it('is kept in the history entry of the page, beside what the router keeps there', () => {
    const history = {
      state: { position: 3 } as unknown,
      replaceState(state: unknown) {
        this.state = state
      },
    }
    expect(readChapterChoice(history)).toBeUndefined()
    keepChapterChoice(history, 'fil-2')
    expect(history.state).toEqual({ position: 3, openChapter: 'fil-2' })
    expect(readChapterChoice(history)).toBe('fil-2')
    keepChapterChoice(history, null)
    expect(readChapterChoice(history)).toBeNull()
  })
})
