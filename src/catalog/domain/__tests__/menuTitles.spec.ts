import { describe, expect, it } from 'vitest'
import { menuChapterName, menuTitles, nextChapterWords, chapterTitle } from '../menuTitles.ts'

describe('menuTitles', () => {
  it('cuts a title before its « : » and keeps the rest', () => {
    expect(menuTitles(['La dérivation : de la vitesse moyenne', 'Vecteurs'])).toEqual([
      { short: 'La dérivation', rest: ' : de la vitesse moyenne' },
      { short: 'Vecteurs', rest: '' },
    ])
  })

  it('reads the « : » after a non-breaking space too, not the one of an hour or a ratio', () => {
    expect(menuTitles(['Intégrales\u00a0: l’aire', 'Échelle 1:50'])).toEqual([
      { short: 'Intégrales', rest: '\u00a0: l’aire' },
      { short: 'Échelle 1:50', rest: '' },
    ])
  })

  it('keeps whole two titles of a list that would read the same', () => {
    const titles = ['Statistiques : moyenne', 'Statistiques : médiane']
    expect(menuTitles(titles).map((title) => title.short)).toEqual(titles)
  })
})

describe('chapter names', () => {
  it('leave out « Fil » before the number', () => {
    expect(menuChapterName('Fil 1 · Linéarité et modélisation')).toBe(
      '1 · Linéarité et modélisation',
    )
    expect(menuChapterName('Parcours')).toBe('Parcours')
  })

  it('announce the next chapter as a « Fil » only when it is one', () => {
    expect(nextChapterWords('Fil 2 · Géométrie')).toBe('Fil suivant')
    expect(nextChapterWords('UML')).toBe('Chapitre suivant')
  })
})

describe('chapterTitle', () => {
  it('takes the number of the thread apart from its name', () => {
    expect(chapterTitle('Fil 1 · Linéarité et modélisation')).toEqual({
      number: 'Fil 1',
      name: 'Linéarité et modélisation',
    })
  })

  it('leaves a chapter without a number as it is', () => {
    expect(chapterTitle('Python')).toEqual({ number: '', name: 'Python' })
  })
})
