/**
 * Each Mermaid diagram of a course (point 2, card B) is shown in a card like
 * a code block: « ◇ schéma » at the top left, and two buttons. « Agrandir »
 * shows the diagram over the whole page (Échap or a touch beside it closes
 * it); « Code » shows its Mermaid source, with its « Copier » button. The
 * image of the theme in use is shown (CSS); a diagram whose image is missing
 * shows its source. Calling it again on the same page adds nothing.
 */
const ENLARGE = 'Agrandir'
const CODE = 'Code'

function button(className: string, icon: string, text: string, label: string): HTMLButtonElement {
  const element = document.createElement('button')
  element.type = 'button'
  element.className = `diagram-button ${className}`
  element.setAttribute('aria-label', label)
  const mark = document.createElement('span')
  mark.setAttribute('aria-hidden', 'true')
  mark.textContent = `${icon} `
  element.append(mark, text)
  return element
}

export function addDiagramCards(root: ParentNode): void {
  for (const [index, figure] of root.querySelectorAll<HTMLElement>('figure.diagram').entries()) {
    if (figure.querySelector('.diagram-tools')) continue
    const number = index + 1
    const code = figure.querySelector<HTMLElement>('.diagram-code')
    const images = [...figure.querySelectorAll<HTMLImageElement>('img.diagram-image')]

    const label = document.createElement('span')
    label.className = 'diagram-label'
    label.setAttribute('aria-hidden', 'true')
    label.textContent = '◇ schéma'

    const tools = document.createElement('div')
    tools.className = 'diagram-tools'
    const enlarge = button('diagram-enlarge', '⤢', ENLARGE, `Agrandir le schéma ${number}`)
    const toggle = button('diagram-toggle', '‹/›', CODE, `Code du schéma ${number}`)
    toggle.setAttribute('aria-expanded', 'false')
    if (code) {
      code.id ||= `diagram-code-${number}`
      toggle.setAttribute('aria-controls', code.id)
    }
    toggle.addEventListener('click', () => {
      if (!code) return
      code.hidden = !code.hidden
      toggle.setAttribute('aria-expanded', String(!code.hidden))
    })
    enlarge.addEventListener('click', () => showLarge(images, number))
    tools.append(enlarge, toggle)
    figure.prepend(label, tools)

    // No image (drawn nowhere, or not found): the source stands in for it.
    for (const image of images) {
      image.addEventListener(
        'error',
        () => {
          figure.classList.add('without-image')
          enlarge.hidden = true
          if (code) code.hidden = false
          toggle.setAttribute('aria-expanded', 'true')
        },
        { once: true },
      )
    }
  }
}

/**
 * Each drawing of a course (an image of the course itself, not a Mermaid diagram)
 * gets the same « Agrandir » button, at its top right: a detailed drawing shrunk to
 * a phone's width is then read at full size. Calling it again adds nothing.
 */
export function addImageEnlargers(root: ParentNode): void {
  const drawings = [...root.querySelectorAll<HTMLImageElement>('img')].filter(
    (image) => !image.closest('figure.diagram, .course-image, a'),
  )
  for (const [index, image] of drawings.entries()) {
    const number = index + 1
    const card = document.createElement('span')
    card.className = 'course-image'
    image.replaceWith(card)
    const enlarge = button('diagram-enlarge', '⤢', ENLARGE, `Agrandir le dessin ${number}`)
    enlarge.addEventListener('click', () => showLarge([image], `Dessin ${number}`))
    card.append(image, enlarge)
  }
}

/** The diagram over the whole page, in a dialog closed by Échap, × or a touch beside it. */
function showLarge(images: HTMLImageElement[], name: number | string): void {
  const dialog = document.createElement('dialog')
  dialog.className = 'diagram-dialog'
  dialog.setAttribute('aria-label', typeof name === 'number' ? `Schéma ${name}` : name)
  const close = document.createElement('button')
  close.type = 'button'
  close.className = 'diagram-close'
  close.setAttribute('aria-label', 'Fermer')
  close.textContent = '×'
  close.addEventListener('click', () => dialog.close?.())
  const frame = document.createElement('div')
  frame.className = 'diagram-large'
  for (const image of images) {
    const copy = image.cloneNode() as HTMLImageElement
    copy.loading = 'eager'
    frame.append(copy)
  }
  dialog.append(close, frame)
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close?.()
  })
  dialog.addEventListener('close', () => dialog.remove())
  document.body.append(dialog)
  dialog.showModal?.()
}
