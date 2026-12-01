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

  it('switches between the dark and the light theme with a switch, and remembers it', async () => {
    const settings = mount(DisplaySettings)
    const toggle = settings.get('button[data-setting="theme"]')
    expect(toggle.attributes('role')).toBe('switch')
    expect(toggle.attributes('aria-label')).toBe('Thème clair')
    expect(toggle.attributes('aria-checked')).toBe('false')
    expect(toggle.attributes('title')).toBe('Passer au thème clair')
    expect(toggle.text()).toBe('')
    expect(toggle.find('svg').attributes('aria-hidden')).toBe('true')
    expect(document.documentElement.dataset.theme).toBe('dark')

    await toggle.trigger('click')
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(toggle.attributes('aria-checked')).toBe('true')
    expect(toggle.attributes('title')).toBe('Passer au thème sombre')
    expect(JSON.parse(localStorage.getItem(DISPLAY_STORAGE_KEY) ?? '{}')).toMatchObject({
      theme: 'light',
    })
  })

  it('offers the three text sizes in a menu opened by the « Aa » button', async () => {
    const settings = mount(DisplaySettings, { attachTo: document.body })
    const button = settings.get('button[data-setting="text-size"]')
    expect(button.text()).toBe('Aa')
    expect(button.attributes('aria-label')).toBe('Taille du texte : Normale')
    expect(button.attributes('aria-expanded')).toBe('false')
    const menu = settings.get(`#${button.attributes('aria-controls')}`)
    expect(menu.isVisible()).toBe(false)

    await button.trigger('click')
    expect(button.attributes('aria-expanded')).toBe('true')
    expect(menu.isVisible()).toBe(true)
    expect(menu.attributes('role')).toBe('radiogroup')
    const choices = menu.findAll('input[type="radio"]')
    expect(
      choices.map((choice) =>
        (choice.element as HTMLInputElement).labels?.[0]?.textContent?.trim(),
      ),
    ).toEqual(['Petite', 'Normale', 'Grande'])
    expect(choices.map((choice) => (choice.element as HTMLInputElement).checked)).toEqual([
      false,
      true,
      false,
    ])

    await choices[2]!.setValue(true)
    expect(document.documentElement.dataset.textSize).toBe('large')
    expect(button.attributes('aria-label')).toBe('Taille du texte : Grande')

    await menu.trigger('keydown', { key: 'Escape' })
    expect(button.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(button.element)
    settings.unmount()
  })

  it('closes the text size menu when a click lands elsewhere', async () => {
    const settings = mount(DisplaySettings, { attachTo: document.body })
    const button = settings.get('button[data-setting="text-size"]')
    await button.trigger('click')
    document.body.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }))
    await settings.vm.$nextTick()
    expect(button.attributes('aria-expanded')).toBe('false')
    settings.unmount()
  })

  it('starts from the choice saved at the previous visit', () => {
    localStorage.setItem(DISPLAY_STORAGE_KEY, '{"theme":"light","textSize":"small"}')
    mount(DisplaySettings)
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement.dataset.textSize).toBe('small')
  })
})
