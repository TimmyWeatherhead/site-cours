import { mount, RouterLinkStub } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { FavoriteStore } from '../../application/favoriteStore.ts'
import type { CatalogSubjects } from '../../application/favoriteCourseList.ts'
import { EMPTY_FAVORITES, type FavoriteCourses } from '../../domain/favoriteCourses.ts'
import FavoriteList from '../FavoriteList.vue'
import { useFavoriteStore, useFavorites } from '../useFavorites.ts'

const catalog: CatalogSubjects = {
  subjects: [
    {
      id: 'maths',
      name: 'Mathématiques',
      chapters: [
        {
          courses: [
            { id: 'maths/fil-1/droites', title: 'Droites' },
            { id: 'maths/fil-1/vecteurs', title: 'Vecteurs' },
          ],
        },
      ],
    },
  ],
}

let saved: FavoriteCourses = EMPTY_FAVORITES
const store: FavoriteStore = { load: () => saved, save: (next) => void (saved = next) }
beforeEach(() => {
  saved = EMPTY_FAVORITES
  useFavoriteStore(store)
})
afterEach(() => useFavoriteStore(null))

function mountList(variant: 'review' | 'sidebar') {
  return mount(FavoriteList, {
    props: { catalog, variant },
    global: { stubs: { RouterLink: RouterLinkStub } },
  })
}

describe('favorites of the « Réviser » page', () => {
  it('tells how to star a course while there is none', () => {
    const wrapper = mountList('review')
    expect(wrapper.get('h2').text()).toBe('Favoris')
    expect(wrapper.text()).toContain('Touche ☆ Favori')
  })

  it('lists the favorites, last starred first, with a link and their subject', async () => {
    useFavorites().toggle('maths/fil-1/droites')
    useFavorites().toggle('maths/fil-1/vecteurs')
    const wrapper = mountList('review')
    const links = wrapper.findAllComponents(RouterLinkStub)
    expect(links.map((link) => link.text())).toEqual([
      '★Vecteurs, Mathématiques',
      '★Droites, Mathématiques',
    ])
    expect(links[0]!.props('to')).toBe('/cours/maths/fil-1/vecteurs')
    expect(wrapper.text()).toContain('Mathématiques')
  })

  it('takes a course out of the favorites from its star', async () => {
    useFavorites().toggle('maths/fil-1/droites')
    const wrapper = mountList('review')
    await wrapper.get('button[aria-pressed="true"]').trigger('click')
    expect(wrapper.findAllComponents(RouterLinkStub)).toHaveLength(0)
  })
})

describe('favorites of the side bar', () => {
  it('shows nothing while there is no favorite', () => {
    expect(mountList('sidebar').html()).not.toContain('Favoris')
  })

  it('lists the favorites above the subjects', () => {
    useFavorites().toggle('maths/fil-1/droites')
    const wrapper = mountList('sidebar')
    expect(wrapper.get('[aria-label="Favoris"]').text()).toContain('Droites')
  })
})
