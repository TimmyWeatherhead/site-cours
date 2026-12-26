import { describe, expect, it } from 'vitest'
import { comesBack, dayInWords } from '../reminderText.ts'

describe('when an exercise comes back, in words', () => {
  it.each([
    ['2026-12-20', "aujourd'hui"],
    ['2026-12-26', "aujourd'hui"],
    ['2026-12-27', 'demain'],
    ['2026-12-29', 'le 29 décembre'],
    ['2027-01-01', 'le 1er janvier'],
  ])('says %s as « %s » on 26 December', (day, words) => {
    expect(dayInWords(day, '2026-12-26')).toBe(words)
  })

  it('tells an exercise is learned', () => {
    expect(comesBack({ passes: 1, dueOn: '2026-12-27' }, '2026-12-26')).toBe('Revient demain')
    expect(comesBack({ passes: 4, dueOn: null }, '2026-12-26')).toBe('Acquis : il ne revient plus')
  })
})
