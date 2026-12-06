import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { FavoriteStore } from '../../application/favoriteStore.ts'
import { EMPTY_FAVORITES, type FavoriteCourses } from '../../domain/favoriteCourses.ts'
import FavoriteButton from '../FavoriteButton.vue'
import { useFavoriteStore, useFavorites } from '../useFavorites.ts'

function memoryStore(): FavoriteStore & { saved: FavoriteCourses[] } {
  const saved: FavoriteCourses[] = []
  return {
    saved,
    load: () => saved[saved.length - 1] ?? EMPTY_FAVORITES,
    save: (favorites) => void saved.push(favorites),
  }
}

let store: ReturnType<typeof memoryStore>
beforeEach(() => {
  store = memoryStore()
  useFavoriteStore(store)
})
afterEach(() => useFavoriteStore(null))

describe('favorite button of a course', () => {
  it('stars the course in the bar of the course, and says so', async () => {
    const wrapper = mount(FavoriteButton, { props: { courseId: 'a', title: 'Droites' } })
    const button = wrapper.get('button')
    expect(button.attributes('aria-pressed')).toBe('false')
    expect(button.text()).toBe('☆ Favori')
    await button.trigger('click')
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(button.text()).toBe('★ En favori')
    expect(useFavorites().isFavorite('a')).toBe(true)
    expect(store.saved).toHaveLength(1)
  })

  it('on a card, shows only the star and names the course for screen readers', async () => {
    const wrapper = mount(FavoriteButton, {
      props: { courseId: 'a', title: 'Droites', compact: true },
    })
    const button = wrapper.get('button')
    expect(button.text()).toBe('☆')
    expect(button.attributes('aria-label')).toBe('Ajouter « Droites » aux favoris')
    await button.trigger('click')
    expect(button.text()).toBe('★')
    expect(button.attributes('aria-label')).toBe('Retirer « Droites » des favoris')
  })

  it('takes the star back on a second click', async () => {
    const wrapper = mount(FavoriteButton, { props: { courseId: 'a', title: 'Droites' } })
    await wrapper.get('button').trigger('click')
    await wrapper.get('button').trigger('click')
    expect(useFavorites().isFavorite('a')).toBe(false)
  })

  it('every button of the same course shows the same state', async () => {
    const bar = mount(FavoriteButton, { props: { courseId: 'a', title: 'Droites' } })
    const card = mount(FavoriteButton, {
      props: { courseId: 'a', title: 'Droites', compact: true },
    })
    await bar.get('button').trigger('click')
    expect(card.get('button').attributes('aria-pressed')).toBe('true')
  })
})
