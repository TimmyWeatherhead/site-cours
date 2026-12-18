import { afterEach, expect, it } from 'vitest'
import type { ContentRepository } from '../../../catalog/application/ports/contentRepository.ts'
import { startCopyProtection } from '../startCopyProtection.ts'

const FIRST_PAGE = `${window.location.origin}/cours/bete-a-cornes`

let stop: (() => void) | undefined

afterEach(() => {
  stop?.()
  document.head.querySelector('link[rel="canonical"]')?.remove()
  document.body.innerHTML = ''
  window.history.replaceState(null, '', '/')
})

/** Copies the paragraph of the page and gives back the last line of the clipboard. */
function copiedSource(): string | undefined {
  const paragraph = document.querySelector('main p')!
  document.getSelection()!.selectAllChildren(paragraph)
  let copied = ''
  const event = new Event('copy', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: { setData: (_type: string, text: string) => (copied = text) },
  })
  paragraph.dispatchEvent(event)
  return copied.split('\n').pop()
}

it('cites the address of the page being read, not of the first page opened', () => {
  const repository = { loadCatalog: () => new Promise(() => {}) } as unknown as ContentRepository
  document.head.insertAdjacentHTML('beforeend', `<link rel="canonical" href="${FIRST_PAGE}">`)
  document.body.innerHTML = '<main><h1>UML 2</h1><p>Un texte du cours.</p></main>'
  stop = startCopyProtection(document, repository)

  window.history.pushState(null, '', '/cours/uml?niveau=1#exercices')

  expect(copiedSource()).toBe(`Source : « UML 2 », ${window.location.origin}/cours/uml`)
})
