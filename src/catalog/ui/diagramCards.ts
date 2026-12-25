/**
 * Each Mermaid diagram of a course (point 2, card B) is shown in a card like
 * a code block: « ◇ schéma » at the top left, and two buttons at the top
 * right, in a row of their own above the image (blockTools). « Agrandir »
 * shows the diagram over the whole page (Échap or a touch beside it closes
 * it); « Code » shows its Mermaid source, with its « Copier » button. The
 * image of the theme in use is shown (CSS); a diagram whose image is missing
 * shows its source. Calling it again on the same page adds nothing.
 */
import { TOOL_BAR_CLASS } from '../../blockTools/ui/toolBar.ts'

const ENLARGE = 'Agrandir'
const CODE = 'Code'
/** A touch that moves more than this (in CSS pixels) is a scroll, not a tap. */
const TAP_MOVE_LIMIT = 10
/** A touch held longer than this (in ms) is not a tap either. */
const TAP_TIME_LIMIT = 600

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
    tools.className = `diagram-tools ${TOOL_BAR_CLASS} ${TOOL_BAR_CLASS}--top`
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
    const layer = figure.querySelector<SVGSVGElement>('svg.diagram-links')
    if (layer) guardTaps(layer)
    enlarge.addEventListener('click', () => showLarge(images, number, layer))
    tools.append(label, enlarge, toggle)
    figure.prepend(tools)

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
 * a phone's width is then read at full size. A tap on the drawing itself does the
 * same. Calling it again adds nothing.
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
    const open = (): void => showDrawing(image, `Dessin ${number}`)
    enlarge.addEventListener('click', open)
    image.addEventListener('click', open)
    card.append(enlarge, image)
  }
}

/**
 * The boxes of a diagram open their course on a click or a short tap only: a
 * finger put on a box to scroll the page, or held on it, opens nothing
 * (Timmy, 2026-12-06).
 */
export function guardTaps(layer: SVGSVGElement): void {
  let start: { x: number; y: number; time: number; touch: boolean } | undefined
  let moved = false
  layer.addEventListener('pointerdown', (event) => {
    start = {
      x: event.clientX,
      y: event.clientY,
      time: event.timeStamp,
      touch: event.pointerType === 'touch' || event.pointerType === 'pen',
    }
    moved = false
  })
  layer.addEventListener('pointermove', (event) => {
    if (start === undefined) return
    const distance = Math.hypot(event.clientX - start.x, event.clientY - start.y)
    if (distance > TAP_MOVE_LIMIT) moved = true
  })
  layer.addEventListener('pointercancel', () => {
    moved = true
  })
  layer.addEventListener(
    'click',
    (event) => {
      const held = start !== undefined && event.timeStamp - start.time > TAP_TIME_LIMIT
      if (start?.touch && (moved || held)) {
        event.preventDefault()
        event.stopPropagation()
      }
      start = undefined
    },
    true,
  )
}

/** The diagram over the whole page, in a dialog closed by Échap, × or a touch beside it. */
function showLarge(
  images: HTMLImageElement[],
  name: number | string,
  layer: SVGSVGElement | null = null,
): HTMLDialogElement {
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
  // The boxes stay clickable at full size: the images and their layer, together.
  const holder = layer ? document.createElement('div') : frame
  if (layer) holder.className = 'diagram-canvas'
  for (const image of images) {
    const copy = image.cloneNode() as HTMLImageElement
    copy.loading = 'eager'
    holder.append(copy)
  }
  if (layer) {
    const copy = layer.cloneNode(true) as SVGSVGElement
    guardTaps(copy)
    holder.append(copy)
    frame.append(holder)
  }
  dialog.append(close, frame)
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close?.()
  })
  dialog.addEventListener('close', () => dialog.remove())
  document.body.append(dialog)
  dialog.showModal?.()
  return dialog
}

/**
 * A drawing over the whole page. On an upright phone it fills the screen, and a
 * drawing wider than it is tall lies along the height (base.css): the phone is
 * turned to read it, and nothing has to be scrolled sideways.
 */
function showDrawing(image: HTMLImageElement, name: string): void {
  const dialog = showLarge([image], name)
  dialog.classList.add('drawing-dialog')
  dialog.classList.toggle('drawing-dialog--wide', image.naturalWidth > image.naturalHeight)
}
