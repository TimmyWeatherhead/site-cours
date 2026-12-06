import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { DescribedTerm } from '../explainTerms.ts'
import WordCloud from '../WordCloud.vue'

const words: DescribedTerm[] = [
  {
    id: 'aire',
    term: 'Aire',
    count: 51,
    definition: "La mesure de l'étendue d'une surface.",
    year: '3ème',
    source: 'ISO 80000-3:2019',
    fresh: false,
  },
  {
    id: 'integrale',
    term: 'Intégrale',
    count: 23,
    definition: "L'aire sous la courbe.",
    year: 'Seconde',
    source: 'ISO 80000-2:2019, article 2-11.17',
    link: 'https://www.iso.org/fr/standard/64973.html',
    fresh: true,
  },
  {
    id: 'somme',
    term: 'Somme',
    count: 15,
    definition: "Le résultat d'une addition.",
    fresh: false,
  },
]

describe('WordCloud', () => {
  it('draws every word of the course in the cloud, the most used the largest', () => {
    const cloud = mount(WordCloud, { props: { words } })
    const drawn = cloud.findAll('.cloud-word')
    expect(drawn.map((word) => word.text())).toEqual(['aire', 'intégrale', 'somme'])
    const size = (index: number) => Number(drawn[index]?.attributes('font-size'))
    expect(size(0)).toBeGreaterThan(size(1))
    expect(size(1)).toBeGreaterThan(size(2))
    expect(drawn[0]?.attributes('aria-label')).toBe('aire, 51 fois')
  })

  it('opens the definition of a word at a click or a key, with its source and its count', async () => {
    const cloud = mount(WordCloud, { props: { words } })
    expect(cloud.find('.cloud-definition').text()).toContain("La mesure de l'étendue")
    await cloud.findAll('.cloud-word')[1]!.trigger('click')
    const panel = cloud.find('.cloud-definition')
    expect(panel.text()).toContain("L'aire sous la courbe.")
    expect(panel.text()).toContain('Source : ISO 80000-2:2019, article 2-11.17')
    expect(panel.text()).toContain('23 fois dans ce cours')
    expect(panel.text()).toContain('nouveau pour ta classe')
    expect(panel.text()).toContain('niveau Seconde')
    const link = panel.find('.cloud-source a')
    expect(link.attributes('href')).toBe('https://www.iso.org/fr/standard/64973.html')
    expect(link.attributes('target')).toBe('_blank')
    expect(link.attributes('aria-label')).toBe(
      'Ouvrir la norme ISO 80000-2:2019, article 2-11.17 (nouvel onglet)',
    )
    await cloud.findAll('.cloud-word')[2]!.trigger('keydown', { key: 'Enter' })
    expect(cloud.find('.cloud-definition').text()).toContain("Le résultat d'une addition.")
  })

  it('switches to the lexicon, in alphabetical order, each word with its definition', async () => {
    const cloud = mount(WordCloud, { props: { words } })
    const [cloudButton, lexiconButton] = cloud.findAll('.cloud-switch button')
    expect(cloudButton?.attributes('aria-pressed')).toBe('true')
    await lexiconButton!.trigger('click')
    expect(lexiconButton?.attributes('aria-pressed')).toBe('true')
    expect(cloud.find('.cloud-view').attributes('hidden')).toBeDefined()
    const lexicon = cloud.find('.cloud-lexicon')
    expect(lexicon.attributes('hidden')).toBeUndefined()
    expect(lexicon.findAll('dt .lexicon-term').map((term) => term.text())).toEqual([
      'Aire',
      'Intégrale',
      'Somme',
    ])
    expect(lexicon.findAll('dd')[1]?.text()).toContain('ISO 80000-2:2019, article 2-11.17')
  })
})
