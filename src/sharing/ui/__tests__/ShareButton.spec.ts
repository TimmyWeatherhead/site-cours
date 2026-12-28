import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SharingDevice } from '../../domain/sharingDevice.ts'
import ShareButton from '../ShareButton.vue'
import { SHARING_DEVICE } from '../sharingDeviceKey.ts'

enableAutoUnmount(afterEach)
beforeEach(() => {
  document.title = 'Les boucles · Site'
})

function show(device: Partial<SharingDevice> = {}) {
  const used: SharingDevice = {
    hasShareSheet: () => false,
    openShareSheet: vi.fn<SharingDevice['openShareSheet']>(async () => {}),
    copy: vi.fn<SharingDevice['copy']>(async () => {}),
    ...device,
  }
  const wrapper = mount(ShareButton, {
    attachTo: document.body,
    global: { provide: { [SHARING_DEVICE as symbol]: used } },
  })
  const button = wrapper.get('.share-button')
  const isOpen = () => button.attributes('aria-expanded') === 'true'
  return { wrapper, button, isOpen, used }
}

describe('ShareButton', () => {
  it('is an icon without text, named for a screen reader and a mouse', () => {
    const { wrapper, button } = show()
    expect(button.text()).toBe('')
    expect(button.attributes()).toMatchObject({
      'aria-label': 'Partager cette page',
      title: 'Partager cette page',
    })
    for (const choice of wrapper.findAll('.share-choice')) {
      expect(choice.text()).toBe('')
      expect(choice.attributes('aria-label')).toBeTruthy()
    }
  })

  it('opens the share sheet of a phone with the page', async () => {
    const { button, isOpen, used } = show({ hasShareSheet: () => true })
    await button.trigger('click')
    expect(used.openShareSheet).toHaveBeenCalledWith({
      title: 'Les boucles · Site',
      address: location.href.split('#')[0],
    })
    expect(isOpen()).toBe(false)
  })

  it('shows its own choices when the share sheet fails', async () => {
    const { button, isOpen } = show({
      hasShareSheet: () => true,
      openShareSheet: () => Promise.reject(new Error('refused')),
    })
    await button.trigger('click')
    await flushPromises()
    expect(isOpen()).toBe(true)
  })

  it('shows four choices on a computer, and closes with Escape or a press elsewhere', async () => {
    const { wrapper, button, isOpen } = show()
    await button.trigger('click')
    expect(isOpen()).toBe(true)
    expect(wrapper.findAll('.share-choice')).toHaveLength(4)
    await wrapper.trigger('keydown', { key: 'Escape' })
    expect(isOpen()).toBe(false)
    expect(document.activeElement).toBe(button.element)

    await button.trigger('click')
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(isOpen()).toBe(false)
  })

  it('copies the address and confirms it', async () => {
    const { wrapper, button, used } = show()
    await button.trigger('click')
    await wrapper.get('.copy-choice').trigger('click')
    await flushPromises()
    expect(used.copy).toHaveBeenCalledWith(location.href.split('#')[0])
    expect(wrapper.get('.copy-choice').classes()).toContain('copied')
    expect(wrapper.get('.share-status').text()).toBe('Lien copié')
  })

  it('says when the address could not be copied', async () => {
    const { wrapper, button } = show({ copy: () => Promise.reject(new Error('refused')) })
    await button.trigger('click')
    await wrapper.get('.copy-choice').trigger('click')
    await flushPromises()
    expect(wrapper.get('.copy-choice').classes()).toContain('failed')
    expect(wrapper.get('.share-status').text()).toBe('Copie impossible')
  })

  it('opens the other sites in a new tab, without telling them where the visitor was', async () => {
    const { wrapper, button } = show()
    await button.trigger('click')
    const [linkedIn, whatsApp] = wrapper.findAll('a')
    for (const link of [linkedIn!, whatsApp!]) {
      expect(link.attributes()).toMatchObject({ target: '_blank', rel: 'noopener noreferrer' })
    }
  })
})
