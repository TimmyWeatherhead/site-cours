import { describe, expect, it } from 'vitest'
import { bindSolutionsToggle, openSolutions } from '../solutions.ts'

describe('openSolutions', () => {
  it('opens every folded solution, for printing', () => {
    document.body.innerHTML =
      '<details class="solution"><summary>s</summary>a</details>' +
      '<details class="solution"><summary>s</summary>b</details>' +
      '<details class="other"><summary>o</summary>c</details>'
    openSolutions(document)
    const opened = [...document.querySelectorAll('details')].map((details) => details.open)
    expect(opened).toEqual([true, true, false])
  })
})

describe('bindSolutionsToggle', () => {
  const page = () => {
    document.body.innerHTML =
      '<div class="solutions-toggle"><button aria-pressed="true" data-solutions="hidden">m</button>' +
      '<button aria-pressed="false" data-solutions="shown">v</button></div>' +
      '<details class="solution"><summary>s</summary>a</details>' +
      '<details class="solution"><summary>s</summary>b</details>'
    bindSolutionsToggle(document.body)
    const [hide, show] = document.querySelectorAll<HTMLButtonElement>('[data-solutions]')
    const opened = () => [...document.querySelectorAll('details')].map((details) => details.open)
    return { hide: hide!, show: show!, opened }
  }

  it('opens every solution with « visibles », and folds them with « masquées »', () => {
    const { hide, show, opened } = page()
    show.click()
    expect(opened()).toEqual([true, true])
    expect(show.getAttribute('aria-pressed')).toBe('true')
    expect(hide.getAttribute('aria-pressed')).toBe('false')
    hide.click()
    expect(opened()).toEqual([false, false])
    expect(hide.getAttribute('aria-pressed')).toBe('true')
  })

  it('presses neither button when only some solutions are open', () => {
    const { hide, show } = page()
    const first = document.querySelector('details')!
    first.open = true
    first.dispatchEvent(new Event('toggle'))
    expect(hide.getAttribute('aria-pressed')).toBe('false')
    expect(show.getAttribute('aria-pressed')).toBe('false')
  })

  it('binds a page only once', () => {
    const { show, hide, opened } = page()
    bindSolutionsToggle(document.body)
    show.click()
    hide.click()
    expect(opened()).toEqual([false, false])
  })
})
