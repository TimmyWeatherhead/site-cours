import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { AudioContextLike } from '../../application/musicPlayer.ts'
import { MUSIC_COUNT } from '../../domain/maintenanceRules.ts'
import { ROTATION_CHOICE } from '../../domain/playlist.ts'
import MaintenancePage from '../MaintenancePage.vue'

function fakeContext(): AudioContextLike {
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn<() => void>(),
    linearRampToValueAtTime: vi.fn<() => void>(),
    exponentialRampToValueAtTime: vi.fn<() => void>(),
  })
  return {
    currentTime: 0,
    destination: {},
    close: vi.fn<() => Promise<void>>(async () => {}),
    createGain: () => ({ gain: param(), connect: vi.fn<() => void>() }),
    createOscillator: () => ({
      type: 'sine',
      frequency: param(),
      connect: vi.fn<() => void>(),
      start: vi.fn<() => void>(),
      stop: vi.fn<() => void>(),
    }),
  }
}

describe('MaintenancePage', () => {
  it('says the site comes back soon and names the music it can play', () => {
    const page = mount(MaintenancePage, { props: { createContext: fakeContext } })
    expect(page.get('h1').text()).toBe('Le site se refait une beauté')
    expect(page.text()).toContain('Prélude en do majeur, BWV 846')
    expect(page.get('.maintenance-piece a').attributes('href')).toMatch(
      /^https:\/\/www\.mutopiaproject\.org\/cgibin\/piece-info\.cgi\?id=\d+$/,
    )
    expect(page.get('canvas').attributes('aria-hidden')).toBe('true')
    page.unmount()
  })

  it('plays the music only when asked, and stops it on a second press', async () => {
    const createContext = vi.fn<() => AudioContextLike>(fakeContext)
    const page = mount(MaintenancePage, { props: { createContext } })
    const button = page.get('button')
    expect(createContext).not.toHaveBeenCalled()
    expect(button.text()).toBe('▶ Écouter')
    await button.trigger('click')
    expect(createContext).toHaveBeenCalledOnce()
    expect(button.attributes('aria-pressed')).toBe('true')
    expect(button.text()).toBe('❚❚ Arrêter la musique')
    await button.trigger('click')
    expect(button.attributes('aria-pressed')).toBe('false')
    page.unmount()
  })

  it('offers the rotation first, then the 15 pieces grouped by composer', () => {
    const page = mount(MaintenancePage, { props: { createContext: fakeContext } })
    const select = page.get('select')
    expect(page.get('label').text()).toBe('Musique')
    const options = select.findAll('option')
    expect(options).toHaveLength(1 + MUSIC_COUNT)
    expect(options[0]?.text()).toBe('Bach, Satie, Debussy en rotation')
    expect((select.element as HTMLSelectElement).value).toBe(ROTATION_CHOICE)
    const groups = select.findAll('optgroup').map((group) => group.attributes('label'))
    expect(groups).toEqual(
      expect.arrayContaining(['Jean-Sébastien Bach', 'Erik Satie', 'Claude Debussy']),
    )
    page.unmount()
  })

  it('plays the chosen piece, at once when the music is on', async () => {
    const createContext = vi.fn<() => AudioContextLike>(fakeContext)
    const page = mount(MaintenancePage, { props: { createContext } })
    await page.get('button').trigger('click')
    await page.get('select').setValue('mozart-sonate-k545')
    expect(createContext).toHaveBeenCalledTimes(2)
    expect(page.get('.maintenance-piece').text()).toContain('Mozart')
    expect(page.get('button').attributes('aria-pressed')).toBe('true')
    page.unmount()
  })
})
