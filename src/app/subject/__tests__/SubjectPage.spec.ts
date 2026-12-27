import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useVisitorGrade } from '../../../catalog/ui/visitorGrade.ts'
import { openPage, savedProgress } from '../../courses/__tests__/courseSite.ts'
import { useProgressStorage } from '../../progress/useReadingProgress.ts'

enableAutoUnmount(afterEach)

function stubScreen(wide: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    media: query,
    matches: wide,
    addEventListener() {},
    removeEventListener() {},
  }))
}
beforeEach(() => {
  useVisitorGrade().choose(null)
  window.history.replaceState(null, '')
  Element.prototype.scrollIntoView = () => {}
  stubScreen(false)
})
afterEach(() => {
  useVisitorGrade().choose(null)
  useProgressStorage(null)
  vi.unstubAllGlobals()
})

const OPEN = '.chapter-button[aria-expanded="true"]'

describe('page of a subject (N2 to N4)', () => {
  it('lists the chapters with their number of courses, all closed on a phone', async () => {
    const { page, texts } = await openPage('/matiere/maths')
    expect(page.find('main').attributes('data-subject')).toBe('maths')
    expect(page.find('h1').text()).toBe('Mathématiques')
    expect(page.text()).toContain('Des fils qui relient les notions')
    expect(texts('.chapter-name')).toEqual(
      expect.arrayContaining(['Parcours', 'Linéarité', 'Géométrie']),
    )
    expect(page.find(OPEN).exists()).toBe(false)
    expect(page.text()).not.toContain('Le son')
  })

  it('opens one chapter at a time, and closes it with a second press', async () => {
    const { page, texts, press } = await openPage('/matiere/maths')
    await press('.chapter-button', 'Linéarité')
    expect(texts('.course-title')).toEqual(['Intégrales', 'Taylor'])
    await press('.chapter-button', 'Géométrie')
    expect(texts('.course-title')).toEqual(['Vecteurs'])
    expect(page.findAll(OPEN)).toHaveLength(1)
    await press('.chapter-button', 'Géométrie')
    expect(page.find(OPEN).exists()).toBe(false)
  })

  it('shows the courses of the first chapter beside the list on a computer', async () => {
    stubScreen(true)
    const { page, texts } = await openPage('/matiere/maths')
    expect(texts('.open-chapter .course-title')).toEqual(['Intégrales', 'Taylor'])
    expect(page.find('.chapter-list .course-title').exists()).toBe(false)
  })

  it('opens the chapter named by the address, as the path of a course and old links do', async () => {
    const { texts } = await openPage('/matiere/maths#chapitre-fil-2')
    expect(texts(OPEN)[0]).toMatch(/^Géométrie/)
  })

  it('finds the same chapter open when coming back from a course', async () => {
    useProgressStorage(savedProgress({ 'maths/fil-1/integrales': { percent: 30 } }))
    const first = await openPage('/matiere/maths')
    await first.press('.chapter-button', 'Géométrie')
    first.page.unmount()
    const back = await openPage('/matiere/maths')
    expect(back.texts(OPEN)[0]).toMatch(/^Géométrie/)
  })

  it('writes the state of each course, and where to take the last one up again', async () => {
    useProgressStorage(
      savedProgress({
        'maths/fil-1/integrales': { percent: 100, read: true },
        'maths/fil-1/taylor': { percent: 40 },
      }),
    )
    const { page, texts } = await openPage('/matiere/maths')
    expect(texts(OPEN)[0]).toMatch(/^Linéarité\s*Fil 1, 1 lu sur 2/)
    const stops = page.findAll('.stop')
    expect(stops.map((stop) => stop.classes().includes('read'))).toEqual([true, false])
    expect(stops[0]!.find('.course-facts').text()).toBe('Terminale, lu')
    expect(stops[1]!.find('.course-facts').text()).toMatch(/^BAC\+1, lu à 40 %\s*Reprendre ici$/)
    expect(page.findAll('.resume-here')).toHaveLength(1)
  })

  it('keeps the year chosen, and lets choose another', async () => {
    useVisitorGrade().choose('terminale')
    const { page, texts, press } = await openPage('/matiere/maths')
    expect(texts('.chapter-name')).toEqual(['Linéarité'])
    await press('.grade-choice', 'Seconde')
    expect(texts('.chapter-name')).toEqual(['Géométrie'])
    expect(page.find('.subject-count').text()).toBe('1 cours')
  })

  it('says when the subject has no course of the year', async () => {
    useVisitorGrade().choose('seconde')
    const { page, texts } = await openPage('/matiere/physique')
    expect(page.find('.empty').text()).toBe(
      'Aucun cours de Seconde dans cette matière. Choisis une autre classe.',
    )
    expect(texts('.grade-choice').some((choice) => choice.startsWith('Terminale'))).toBe(true)
  })

  it('shows the golden rosette when the subject does not exist', async () => {
    const { page, texts } = await openPage('/matiere/chimie')
    expect(texts('h1')).toEqual(['Matière introuvable'])
    expect(page.find('svg.golden-spiral').exists()).toBe(true)
    expect(page.text()).toContain("Cette matière n'existe pas.")
    expect(document.title.startsWith('Matière introuvable')).toBe(true)
  })
})
