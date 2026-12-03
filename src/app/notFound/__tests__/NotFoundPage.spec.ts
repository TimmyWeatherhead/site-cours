import { mount, RouterLinkStub } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import NotFoundPage from '../NotFoundPage.vue'

function page(path = '/cours/inconnu') {
  return mount(NotFoundPage, {
    props: { path },
    global: { stubs: { RouterLink: RouterLinkStub } },
  })
}

describe('NotFoundPage', () => {
  it('says the page cannot be found', () => {
    expect(page().find('h1').text()).toBe('Page introuvable')
  })

  it('shows the address that leads nowhere', () => {
    expect(page('/cours/inconnu').text()).toContain('/cours/inconnu')
  })

  it('names the browser tab after the error', () => {
    page()
    expect(document.title.startsWith('Page introuvable')).toBe(true)
  })

  it('leads back to every course and to the search', () => {
    const targets = page()
      .findAllComponents(RouterLinkStub)
      .map((link) => link.props('to'))
    expect(targets).toContainEqual({ name: 'home' })
    expect(targets).toContainEqual({ name: 'search' })
  })

  it('draws a golden spiral as a decoration screen readers skip', () => {
    const svg = page().find('svg.golden-spiral')
    expect(svg.attributes('aria-hidden')).toBe('true')
    expect(svg.findAll('path.spiral').length).toBeGreaterThan(0)
    expect(svg.findAll('rect.square').length).toBeGreaterThan(0)
  })
  it('keeps two rosettes, so the next one draws itself while the last one fades', () => {
    const layers = page().findAll('g.rosette')
    expect(layers).toHaveLength(2)
    for (const layer of layers) expect(layer.findAll('.petals use')).toHaveLength(4)
  })

  it('shows a single still rosette when the visitor asked for less motion', () => {
    const source = readFileSync('src/app/notFound/NotFoundNotice.vue', 'utf8')
    expect(source).toMatch(/@media \(prefers-reduced-motion: no-preference\)/)
    expect(source).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.rosette \+ \.rosette\s*\{\s*display: none/,
    )
  })
})
