import { describe, expect, it } from 'vitest'
import { addCopyButtons } from '../copyableCode.ts'
import { addDiagramCards, addImageEnlargers } from '../diagramCards.ts'

function page(): HTMLElement {
  const root = document.createElement('article')
  root.innerHTML =
    '<figure class="diagram" data-diagram="abc">' +
    '<img class="diagram-image diagram-dark" src="media/diagrams/abc-dark.svg" alt="Schéma">' +
    '<img class="diagram-image diagram-light" src="media/diagrams/abc-light.svg" alt="Schéma">' +
    '<div class="diagram-code" hidden><pre><code>flowchart LR</code></pre></div></figure>'
  addCopyButtons(root)
  document.body.append(root)
  return root
}

describe('diagram cards', () => {
  it('adds « ◇ schéma », « Agrandir » and « Code » once', () => {
    const root = page()
    addDiagramCards(root)
    addDiagramCards(root)
    expect(root.querySelectorAll('.diagram-tools')).toHaveLength(1)
    expect(root.querySelector('.diagram-label')!.textContent).toBe('◇ schéma')
    const buttons = [...root.querySelectorAll('.diagram-button')]
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Agrandir le schéma 1',
      'Code du schéma 1',
    ])
    root.remove()
  })

  it('shows and hides the source, with its « Copier » button', () => {
    const root = page()
    addDiagramCards(root)
    const toggle = root.querySelector<HTMLButtonElement>('.diagram-toggle')!
    const code = root.querySelector<HTMLElement>('.diagram-code')!
    expect(toggle.getAttribute('aria-controls')).toBe(code.id)
    toggle.click()
    expect(code.hidden).toBe(false)
    expect(toggle.getAttribute('aria-expanded')).toBe('true')
    expect(code.querySelector('.copy-code')).not.toBeNull()
    toggle.click()
    expect(code.hidden).toBe(true)
    root.remove()
  })

  it('shows the diagram large in a dialog, gone once closed', () => {
    const root = page()
    addDiagramCards(root)
    root.querySelector<HTMLButtonElement>('.diagram-enlarge')!.click()
    const dialog = document.querySelector('dialog.diagram-dialog')!
    expect(dialog.querySelectorAll('img.diagram-image')).toHaveLength(2)
    dialog.querySelector<HTMLButtonElement>('.diagram-close')!.click()
    dialog.dispatchEvent(new Event('close'))
    expect(document.querySelector('dialog.diagram-dialog')).toBeNull()
    root.remove()
  })

  it('shows the source when the image is missing', () => {
    const root = page()
    addDiagramCards(root)
    root.querySelector('img')!.dispatchEvent(new Event('error'))
    expect(root.querySelector('figure')!.classList).toContain('without-image')
    expect(root.querySelector<HTMLElement>('.diagram-code')!.hidden).toBe(false)
    expect(root.querySelector<HTMLButtonElement>('.diagram-enlarge')!.hidden).toBe(true)
    root.remove()
  })

  it('adds « Agrandir » to the drawings of a course, not to diagrams or links', () => {
    const root = page()
    root.insertAdjacentHTML(
      'beforeend',
      '<p><img src="media/plaque.svg" alt="Plaque"></p><p><a href="x"><img src="logo.svg" alt=""></a></p>',
    )
    addDiagramCards(root)
    addImageEnlargers(root)
    addImageEnlargers(root)
    const cards = root.querySelectorAll('.course-image')
    expect(cards).toHaveLength(1)
    const enlarge = cards[0]!.querySelector<HTMLButtonElement>('.diagram-enlarge')!
    expect(enlarge.getAttribute('aria-label')).toBe('Agrandir le dessin 1')
    enlarge.click()
    const dialog = document.querySelector('dialog.diagram-dialog')!
    expect(dialog.getAttribute('aria-label')).toBe('Dessin 1')
    expect(dialog.querySelector('.diagram-large img')!.getAttribute('src')).toBe('media/plaque.svg')
    dialog.remove()
    root.remove()
  })

  it('opens a drawing with a tap on it, laid along the height when it is wide', () => {
    const root = document.createElement('article')
    root.innerHTML =
      '<p><img src="large.svg" alt="Large"></p><p><img src="haut.svg" alt="Haut"></p>'
    document.body.append(root)
    const [wide, tall] = [...root.querySelectorAll('img')]
    const size = (image: HTMLImageElement, width: number, height: number): void => {
      Object.defineProperty(image, 'naturalWidth', { value: width })
      Object.defineProperty(image, 'naturalHeight', { value: height })
    }
    size(wide!, 820, 360)
    size(tall!, 300, 500)
    addImageEnlargers(root)
    wide!.click()
    let dialog = document.querySelector('dialog.drawing-dialog')!
    expect(dialog.classList).toContain('drawing-dialog--wide')
    dialog.remove()
    tall!.click()
    dialog = document.querySelector('dialog.drawing-dialog')!
    expect(dialog.classList).not.toContain('drawing-dialog--wide')
    dialog.remove()
    root.remove()
  })
})
