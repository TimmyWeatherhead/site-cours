import { describe, expect, it } from 'vitest'
import { SITE_SETTINGS } from '../../config/application/siteSettings.ts'
import router from '../index.ts'

describe('router', () => {
  it('shows the home page at the root of the site', () => {
    expect(router.resolve('/').name).toBe('home')
  })

  it('gives the whole path after /cours/ to the course page as its id', () => {
    const route = router.resolve('/cours/informatique/python/poo')
    expect(route.name).toBe('course')
    expect(route.params.id).toBe('informatique/python/poo')
  })

  it('gives the subject of /matiere/<subject> to the list of its courses', () => {
    const route = router.resolve('/matiere/informatique')
    expect(route.name).toBe('subject')
    expect(route.params.subject).toBe('informatique')
  })
})

describe('router, unknown addresses', () => {
  it('has the « Métiers » page only when the admin publishes it (config/site.json)', () => {
    const expected = SITE_SETTINGS.careers ? 'careers' : 'not-found'
    expect(router.resolve('/metiers').name).toBe(expected)
  })

  it('sends any other address to the page not found, with the address asked', () => {
    const route = router.resolve('/nulle/part')
    expect(route.name).toBe('not-found')
    expect(route.path).toBe('/nulle/part')
  })
})
