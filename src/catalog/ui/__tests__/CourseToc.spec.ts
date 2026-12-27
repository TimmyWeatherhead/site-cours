import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'
import { describe, expect, it } from 'vitest'
import CourseToc from '../CourseToc.vue'

const entries = [
  { number: '1', anchor: 'classes', text: 'Classes', depth: 1 },
  { number: '1.1', anchor: 'attributs', text: 'Attributs', depth: 2 },
]
const box = (top: number, height: number) =>
  ({ top, height, bottom: top + height }) as unknown as DOMRect

describe('CourseToc (N6)', () => {
  it('is folded inside the text, unfolded beside it', () => {
    expect(mount(CourseToc, { props: { entries } }).find('details').exists()).toBe(true)
    const beside = mount(CourseToc, { props: { entries, unfolded: true } })
    expect(beside.find('details').exists()).toBe(false)
    expect(beside.find('.toc-title').text()).toBe('Sommaire')
  })

  it('marks the section being read, and slides to it when it is out of sight', async () => {
    const toc = mount(CourseToc, { props: { entries, unfolded: true, activeAnchor: 'classes' } })
    toc.element.getBoundingClientRect = () => box(0, 100)
    toc.findAll('a')[1]!.element.getBoundingClientRect = () => box(400, 20)
    await toc.setProps({ activeAnchor: 'attributs' })
    await nextTick()
    expect(toc.find('[aria-current="location"]').attributes('href')).toBe('#attributs')
    expect(toc.element.scrollTop).toBe(360)
  })
})
