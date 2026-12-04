import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { COPIED_MS } from '../copyableCode.ts'
import { addHeadingLinks, sectionAddress } from '../headingLinks.ts'

const PAGE = 'https://exemple.fr/site-cours/cours/informatique/python/poo#ailleurs'

function article(): HTMLElement {
  const root = document.createElement('article')
  root.innerHTML =
    '<h2 id="intro"><span class="heading-number">1</span> Intro</h2><p>texte</p>' +
    '<h3 id="vocabulaire">Vocabulaire</h3><h4 id="detail">Détail</h4><h2>Sans ancre</h2>'
  return root
}

function wrap(element: HTMLElement): HTMLElement {
  const root = document.createElement('article')
  root.append(element)
  return root
}

describe('sectionAddress', () => {
  it('is the page being read, with the anchor of the section', () => {
    expect(sectionAddress('intro', PAGE)).toBe(
      'https://exemple.fr/site-cours/cours/informatique/python/poo#intro',
    )
  })
})

describe('addHeadingLinks', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('adds a chain-link button after the text of each h2 and h3 that has an anchor', () => {
    const root = article()
    addHeadingLinks(
      root,
      () => Promise.resolve(),
      () => PAGE,
    )
    const buttons = [...root.querySelectorAll('button.heading-link')]
    expect(buttons.map((button) => button.closest('[id]')?.id)).toEqual(['intro', 'vocabulaire'])
    expect(buttons[0]?.getAttribute('aria-label')).toBe('Copier le lien de cette section')
    expect(buttons[0]?.getAttribute('type')).toBe('button')
    expect(buttons[0]?.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true')
  })

  it('keeps the button with the last word of the title, so it never goes alone to the next line', () => {
    const root = article()
    addHeadingLinks(
      root,
      () => Promise.resolve(),
      () => PAGE,
    )
    const intro = root.querySelector('#intro')!
    expect(intro.textContent).toBe('1 Intro')
    expect(intro.querySelector('.heading-tail')?.textContent).toBe('Intro')
    expect(intro.querySelector('.heading-tail .heading-link')).not.toBeNull()
    const long = document.createElement('h2')
    long.id = 'long'
    long.textContent = 'Un titre assez long '
    addHeadingLinks(
      long.parentElement ?? wrap(long),
      () => Promise.resolve(),
      () => PAGE,
    )
    expect(long.textContent).toBe('Un titre assez long ')
    expect(long.querySelector('.heading-tail')?.textContent).toBe('long ')
    const code = document.createElement('h3')
    code.id = 'init'
    code.innerHTML = 'Le constructeur <code>__init__</code>'
    addHeadingLinks(
      wrap(code),
      () => Promise.resolve(),
      () => PAGE,
    )
    expect(code.querySelector('.heading-tail code')?.textContent).toBe('__init__')
  })

  it('adds the buttons only once, however often it is called', () => {
    const root = article()
    addHeadingLinks(
      root,
      () => Promise.resolve(),
      () => PAGE,
    )
    addHeadingLinks(
      root,
      () => Promise.resolve(),
      () => PAGE,
    )
    expect(root.querySelectorAll('button.heading-link')).toHaveLength(2)
  })

  it('copies the address of its section, says so, then goes back to the chain', async () => {
    const copied: string[] = []
    const root = article()
    addHeadingLinks(
      root,
      (text) => {
        copied.push(text)
        return Promise.resolve()
      },
      () => PAGE,
    )
    const button = root.querySelector<HTMLButtonElement>('#vocabulaire .heading-link')!
    button.click()
    await vi.waitFor(() => expect(button.classList.contains('copied')).toBe(true))
    expect(copied).toEqual([
      'https://exemple.fr/site-cours/cours/informatique/python/poo#vocabulaire',
    ])
    expect(button.querySelector('[role="status"]')?.textContent).toBe('✓ Lien copié')
    vi.advanceTimersByTime(COPIED_MS)
    expect(button.classList.contains('copied')).toBe(false)
    expect(button.querySelector('[role="status"]')?.textContent).toBe('')
  })

  it('says when the copy failed', async () => {
    const root = article()
    addHeadingLinks(
      root,
      () => Promise.reject(new Error('refusé')),
      () => PAGE,
    )
    const button = root.querySelector<HTMLButtonElement>('#intro .heading-link')!
    button.click()
    await vi.waitFor(() =>
      expect(button.querySelector('[role="status"]')?.textContent).toBe('Échec de la copie'),
    )
    expect(button.classList.contains('copied')).toBe(false)
  })
})
