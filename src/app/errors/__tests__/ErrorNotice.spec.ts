import { mount, RouterLinkStub } from '@vue/test-utils'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import ErrorNotice from '../ErrorNotice.vue'
import GoldenRosette from '../GoldenRosette.vue'
import NotFoundPage from '../NotFoundPage.vue'
import type { ErrorKind } from '../errorKind.ts'
import { contrast, themeVariables } from '../../styles/__tests__/cssTokens.ts'

const stubs = { RouterLink: RouterLinkStub }

function notice(kind: ErrorKind, props: Record<string, unknown> = {}) {
  return mount(ErrorNotice, {
    props: { kind, title: 'Titre', message: 'Message', ...props },
    global: { stubs },
  })
}

const targets = (wrapper: ReturnType<typeof notice>) =>
  wrapper.findAllComponents(RouterLinkStub).map((link) => link.props('to'))

describe('NotFoundPage', () => {
  it('says the page cannot be found, with the address asked, and names the tab', () => {
    const page = mount(NotFoundPage, { props: { path: '/cours/inconnu' }, global: { stubs } })
    expect(page.find('h1').text()).toBe('Page introuvable')
    expect(page.text()).toContain('/cours/inconnu')
    expect(document.title.startsWith('Page introuvable')).toBe(true)
  })
})

describe('ErrorNotice', () => {
  it('leads back to every course and to the search when nothing is found', () => {
    const found = notice('not-found', { path: '/nulle/part' })
    expect(found.text()).toContain('/nulle/part')
    expect(targets(found)).toEqual([{ name: 'home' }, { name: 'search' }])
    expect(found.find('button').exists()).toBe(false)
  })

  it('offers to try again after a network error', async () => {
    const failed = notice('network')
    expect(failed.find('[role="alert"]').text()).toBe('Message')
    await failed.find('button.retry').trigger('click')
    expect(failed.emitted('retry')).toHaveLength(1)
    expect(targets(failed)).toEqual([{ name: 'home' }])
  })

  it('offers to reload the page once the site was updated', () => {
    const updated = notice('updated')
    expect(updated.find('button.reload').text()).toBe('Recharger la page')
    expect(updated.find('button.retry').exists()).toBe(false)
  })

  it('writes its title at the level asked', () => {
    expect(notice('network').find('h1').text()).toBe('Titre')
    expect(notice('network', { heading: 'h2' }).find('h2').text()).toBe('Titre')
  })

  it('paints the rosette in the colours of the kind of error', () => {
    for (const kind of ['not-found', 'network', 'updated'] as const) {
      expect(notice(kind).find('svg.golden-spiral').classes()).toContain(`kind-${kind}`)
    }
  })
})

describe('GoldenRosette', () => {
  it('is a decoration screen readers skip, with two rosettes of 4 petals', () => {
    const rosette = mount(GoldenRosette, { props: { kind: 'not-found' } })
    expect(rosette.find('svg').attributes('aria-hidden')).toBe('true')
    const layers = rosette.findAll('g.rosette')
    expect(layers).toHaveLength(2)
    for (const layer of layers) expect(layer.findAll('.petals use')).toHaveLength(4)
    expect(rosette.findAll('path.spiral')).toHaveLength(2)
  })

  it('keeps ids of its own, so two rosettes can share a page', () => {
    const both = defineComponent(() => () => [
      h(GoldenRosette, { kind: 'network', small: true }),
      h(GoldenRosette, { kind: 'network' }),
    ])
    const ids = mount(both)
      .findAll('[id]')
      .map((element) => element.attributes('id'))
    expect(ids).toHaveLength(8)
    expect(new Set(ids).size).toBe(8)
  })

  it('takes every colour from the palette of the site', () => {
    const source = readFileSync('src/app/errors/GoldenRosette.vue', 'utf8')
    const style = source.slice(source.indexOf('<style'))
    expect(style).not.toMatch(/#[0-9a-f]{3,8}\b|rgb\(|hsl\(/i)
    for (const kind of ['not-found', 'network', 'updated']) {
      expect(style).toMatch(new RegExp(`\\.kind-${kind} \\{[^}]*--rosette-from: var\\(--color-`))
    }
  })

  it('writes the title in the colours of the rosette, readable on both themes', () => {
    const source = readFileSync('src/app/errors/ErrorNotice.vue', 'utf8')
    const base = readFileSync('src/app/styles/base.css', 'utf8')
    const pairs = { network: ['orange', 'pink'], updated: ['green', 'cyan'] }
    for (const [kind, [from, to]] of Object.entries(pairs)) {
      expect(source).toMatch(
        new RegExp(
          `\\.kind-${kind} \\.aurora-title \\{[^}]*var\\(--color-${from}\\)[^}]*var\\(--color-${to}\\)`,
        ),
      )
      for (const theme of ['dark', 'light'] as const) {
        const colours = themeVariables(base, theme)
        for (const stop of [from, to]) {
          const ratio = contrast(
            colours.get(`--color-${stop}`) ?? '',
            colours.get('--color-background') ?? '',
          )
          expect(ratio, `${stop} in the ${theme} theme`).toBeGreaterThanOrEqual(4.5)
        }
      }
    }
  })

  it('shows a single still rosette when the visitor asked for less motion', () => {
    const source = readFileSync('src/app/errors/GoldenRosette.vue', 'utf8')
    expect(source).toMatch(/@media \(prefers-reduced-motion: no-preference\)/)
    expect(source).toMatch(
      /@media \(prefers-reduced-motion: reduce\)\s*\{\s*\.rosette \+ \.rosette\s*\{\s*display: none/,
    )
  })
})
