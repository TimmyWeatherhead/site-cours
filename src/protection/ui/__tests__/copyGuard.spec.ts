import { afterEach, describe, expect, it, vi } from 'vitest'
import { guardCopies } from '../copyGuard.ts'

const CREDITS = {
  title: 'Le moment d’une force',
  url: 'https://example.org/cours/moment',
  author: 'Marklhor',
  licence: 'CC BY-NC-ND 4.0',
}
const SOURCE =
  'Source : « Le moment d’une force », Marklhor, https://example.org/cours/moment, licence CC BY-NC-ND 4.0'

interface FakeCopy {
  readonly event: Event
  readonly data: Map<string, string>
}

/** A « copy » event with a clipboard, as jsdom has no ClipboardEvent. */
function copyEvent(): FakeCopy {
  const data = new Map<string, string>()
  const event = new Event('copy', { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', {
    value: { setData: (type: string, text: string) => data.set(type, text) },
  })
  return { event, data }
}

function select(node: Node): void {
  const range = document.createRange()
  range.selectNodeContents(node)
  const selection = document.getSelection()!
  selection.removeAllRanges()
  selection.addRange(range)
}

function page(html: string): HTMLElement {
  document.body.innerHTML = html
  return document.body
}

describe('guardCopies', () => {
  let stop: (() => void) | undefined
  const announce = vi.fn<(message: string) => void>()
  afterEach(() => {
    stop?.()
    announce.mockReset()
    document.getSelection()?.removeAllRanges()
  })

  function guard(maxWords = 4): void {
    stop = guardCopies(document, { maxWords, credits: () => CREDITS, announce })
  }

  it('copies the first words of a long selection, then the source', () => {
    const body = page('<p id="text">un deux trois quatre cinq six</p>')
    guard()
    select(body.querySelector('#text')!)
    const { event, data } = copyEvent()
    document.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(data.get('text/plain')).toBe(`un deux trois quatre …\n\n${SOURCE}`)
    expect(announce).toHaveBeenCalledWith(
      'Copie limitée à 4 mots sur 6 sélectionnés, avec la source du cours.',
    )
  })

  it('copies a short selection whole, with the source', () => {
    const body = page('<p id="text">un deux</p>')
    guard()
    select(body.querySelector('#text')!)
    const { event, data } = copyEvent()
    document.dispatchEvent(event)
    expect(data.get('text/plain')).toBe(`un deux\n\n${SOURCE}`)
    expect(announce).toHaveBeenCalledWith('Copié, avec la source du cours.')
  })

  it('leaves the code blocks, the fields and an empty selection to the browser', () => {
    const body = page(
      '<pre id="code"><code>a = 1 + 2 + 3 + 4 + 5</code></pre><input id="field" value="x"><p>texte</p>',
    )
    guard()
    for (const node of [body.querySelector('#code code')!, null]) {
      if (node) select(node)
      else document.getSelection()!.removeAllRanges()
      const { event, data } = copyEvent()
      document.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(false)
      expect(data.size).toBe(0)
    }
    expect(announce).not.toHaveBeenCalled()
  })

  it('stops guarding when asked', () => {
    const body = page('<p id="text">un deux trois quatre cinq six</p>')
    guard()
    stop!()
    stop = undefined
    select(body.querySelector('#text')!)
    const { event } = copyEvent()
    document.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
  })
})
