import { mount } from '@vue/test-utils'
import { beforeEach, describe, expect, it } from 'vitest'
import DisplaySettings from '../DisplaySettings.vue'
import { DISPLAY_STORAGE_KEY } from '../displayPreferences.ts'

describe('DisplaySettings', () => {
  beforeEach(() => {
    localStorage.clear()
    delete document.documentElement.dataset.theme
    delete document.documentElement.dataset.textSize
  })

  it('switches between the dark and the light theme, and remembers it', async () => {
    const settings = mount(DisplaySettings)
    const button = settings.get('button[data-setting="theme"]')
    expect(button.text()).toBe('Thème clair')
    expect(document.documentElement.dataset.theme).toBe('dark')

    await button.trigger('click')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(button.text()).toBe('Thème sombre')
    expect(JSON.parse(localStorage.getItem(DISPLAY_STORAGE_KEY) ?? '{}')).toMatchObject({
      theme: 'light',
    })
  })

  it('offers three text sizes and marks the current one', async () => {
    const settings = mount(DisplaySettings)
    const sizes = settings.findAll('[role="group"] button')
    expect(sizes.map((size) => size.attributes('aria-label'))).toEqual([
      'Texte petit',
      'Texte normal',
      'Texte grand',
    ])
    expect(sizes.map((size) => size.attributes('aria-pressed'))).toEqual(['false', 'true', 'false'])

    await sizes[2]!.trigger('click')
    expect(document.documentElement.dataset.textSize).toBe('large')
    expect(sizes[2]!.attributes('aria-pressed')).toBe('true')
  })

  it('starts from the choice saved at the previous visit', () => {
    localStorage.setItem(DISPLAY_STORAGE_KEY, '{"theme":"light","textSize":"small"}')
    mount(DisplaySettings)
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.dataset.textSize).toBe('small')
  })
})
