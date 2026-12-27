import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useVisitorGrade, VISITOR_GRADE_STORAGE_KEY } from '../../../catalog/ui/visitorGrade.ts'
import { useProgressStorage } from '../../progress/useReadingProgress.ts'
import { CATALOG, openPage, savedProgress } from './courseSite.ts'

enableAutoUnmount(afterEach)
beforeEach(() => useVisitorGrade().choose(null))
afterEach(() => {
  useVisitorGrade().choose(null)
  useProgressStorage(null)
})

const CELL = '.course-plan [data-subject]'

describe('page « Cours » (N1, N2, N7)', () => {
  it('shows every subject as a coloured cell with its number of courses', async () => {
    const { page } = await openPage('/')
    expect(page.find('h1').text()).toBe('Cours')
    const cells = page.findAll(CELL)
    expect(cells.map((cell) => cell.attributes('data-subject'))).toEqual(['maths', 'physique'])
    expect(cells[0]!.text()).toMatch(/^Mathématiques\s*\d/)
    const links = page.findAll('.course-plan a').map((link) => link.attributes('href'))
    expect(links).toEqual(['/matiere/maths', '/matiere/physique'])
  })

  it('leads to the other ways in under the plan, the tip sheets folded', async () => {
    const { page, texts } = await openPage('/')
    expect(texts('.way-name')).toEqual(expect.arrayContaining(['Parcours', 'Tips']))
    expect(page.find('.project-link').attributes('href')).toBe('/projet-industriel')
    expect(page.find('details.tips').attributes('open')).toBeUndefined()
    expect(page.find('details.tips a').attributes('href')).toBe('/cours/maths/tips/3eme')
  })

  it('shows the tip sheets unfolded from the « Tips » link of the footer', async () => {
    const { page } = await openPage('/#tips')
    expect(page.find('details#tips').attributes('open')).toBeDefined()
  })

  it('counts only the courses of the year chosen, and keeps it for the next visit', async () => {
    const { page, router, press } = await openPage('/')
    await press('.grade-choice', 'BAC+1')
    expect(router.currentRoute.value.path).toBe('/classe/bac-1')
    expect(page.find('h1').text()).toBe('Cours de BAC+1')
    expect(page.findAll(CELL).map((cell) => cell.attributes('data-subject'))).toEqual(['maths'])
    expect(page.find(CELL).text()).toMatch(/1/)
    expect(window.localStorage.getItem(VISITOR_GRADE_STORAGE_KEY)).toBe('bac-1')
    page.unmount()

    const next = await openPage('/')
    expect(next.page.findAll(CELL)).toHaveLength(1)
    await next.press('.grade-choice', 'Toutes')
    expect(next.router.currentRoute.value.path).toBe('/')
    expect(next.page.findAll(CELL)).toHaveLength(2)
    expect(document.title).not.toContain('BAC+1')
  })

  it('opens with the plan in place: the cells glide only when another year is chosen', async () => {
    const { page, press } = await openPage('/')
    expect(page.find('.course-plan').classes()).not.toContain('gliding')
    await press('.grade-choice', 'BAC+1')
    expect(page.find('.course-plan').classes()).toContain('gliding')
  })

  it('shows the year of a shared link without replacing the usual one, on the way to a subject too', async () => {
    useVisitorGrade().choose('terminale')
    const { page } = await openPage('/classe/bac-1')
    expect(page.find('h1').text()).toBe('Cours de BAC+1')
    expect(useVisitorGrade().gradeId.value).toBe('terminale')
    expect(page.find('.course-plan a').attributes('href')).toBe('/matiere/maths?classe=bac-1')
  })

  it('shows every course for an unknown year in the address', async () => {
    const { page } = await openPage('/classe/cm2')
    expect(page.findAll(CELL)).toHaveLength(2)
  })

  it('offers to take a started course up again, nothing at the first visit', async () => {
    const first = await openPage('/')
    expect(first.page.find('.resume-card').exists()).toBe(false)
    first.page.unmount()
    useProgressStorage(savedProgress({ 'physique/ondes/son': { percent: 12 } }))
    const { page } = await openPage('/')
    const resume = page.find('.resume-card')
    expect(resume.text()).toContain('Le son')
    expect(resume.text()).toContain('lu à 12 %')
    expect(resume.attributes('href')).toBe('/cours/physique/ondes/son')
    expect(resume.attributes('data-subject')).toBe('physique')
  })

  it('says when no course is published yet', async () => {
    const { page } = await openPage('/', () => Promise.resolve({ ...CATALOG, subjects: [] }))
    expect(page.text()).toContain("Aucun cours n'est publié pour l'instant.")
  })

  it('asks to reload when the content has a newer format', async () => {
    const { page } = await openPage('/', () => Promise.resolve({ ...CATALOG, schemaVersion: 2 }))
    expect(page.find('[role="alert"]').text()).toBe('Le site a été mis à jour : recharge la page.')
  })

  it('says when the courses could not be loaded, and tries again on demand', async () => {
    let calls = 0
    const { page } = await openPage('/', () =>
      ++calls === 1 ? Promise.reject(new Error('réseau')) : Promise.resolve(CATALOG),
    )
    expect(page.find('[role="alert"]').text()).toBe(
      "Les cours n'ont pas pu être chargés. Vérifie ta connexion puis réessaie.",
    )
    await page.find('button.retry').trigger('click')
    await flushPromises()
    expect(page.find('[role="alert"]').exists()).toBe(false)
    expect(page.findAll(CELL)).toHaveLength(2)
  })
})

describe('page « Parcours »', () => {
  it('lists the path pages of each subject, then its courses in order', async () => {
    const { page, texts } = await openPage('/parcours')
    expect(page.find('h1').text()).toBe('Parcours')
    expect(texts('h2')).toEqual(['Mathématiques', 'Physique'])
    expect(page.find('a[href="/cours/maths/parcours/fils"]').text()).toBe('Les fils rouges')
    expect(texts('.subject-path summary')).toEqual([
      "Les 3 cours, dans l'ordre",
      "Le cours, dans l'ordre",
    ])
  })
})
