import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import type { AudioContextLike } from '../../application/musicPlayer.ts'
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
})
