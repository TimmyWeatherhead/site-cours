/**
 * The mobile preview of the development server (apercu-mobile.html, served
 * by `npm run dev` only, never published): the site shown in the frames of
 * two smartphones and a tablet, side by side, at their real CSS size.
 */
export interface Device {
  readonly name: string
  /** Size of the screen in CSS pixels. */
  readonly width: number
  readonly height: number
}

export const DEVICES: readonly Device[] = [
  { name: 'iPhone 13 (390 × 844)', width: 390, height: 844 },
  { name: 'Android, Pixel 7 (412 × 915)', width: 412, height: 915 },
  { name: 'iPad mini (768 × 1024)', width: 768, height: 1024 },
]

/** Scale that fits the device in `availableHeight` pixels, at most 1. */
export function fitScale(device: Device, availableHeight: number): number {
  return Math.min(1, availableHeight / device.height)
}

/** The address of a page of the site from what is typed; the home page for anything else. */
export function previewAddress(typed: string, base: string): string {
  const path = typed.trim()
  if (path === '' || /^[a-z][a-z0-9+.-]*:|^\/\//i.test(path)) return base
  return path.startsWith('/') ? path : `${base}${path}`
}

/** Builds the preview in `root`; the frames follow the address typed in `form`. */
export function mountDevicePreview(root: HTMLElement, base: string): void {
  const form = document.createElement('form')
  form.className = 'preview-bar'
  const label = document.createElement('label')
  label.textContent = 'Page : '
  const input = document.createElement('input')
  input.value = base
  input.size = 40
  label.append(input)
  const open = document.createElement('button')
  open.textContent = 'Afficher'
  form.append(label, open)

  const frames = document.createElement('div')
  frames.className = 'preview-devices'
  const iframes = DEVICES.map((device) => {
    const figure = document.createElement('figure')
    const screen = document.createElement('div')
    screen.className = 'preview-screen'
    const frame = document.createElement('iframe')
    frame.title = device.name
    frame.width = String(device.width)
    frame.height = String(device.height)
    frame.src = base
    screen.append(frame)
    const caption = document.createElement('figcaption')
    caption.textContent = device.name
    figure.append(screen, caption)
    frames.append(figure)
    return { device, screen, frame }
  })

  const layout = () => {
    const available = window.innerHeight - form.offsetHeight - 80
    for (const { device, screen, frame } of iframes) {
      const scale = fitScale(device, available)
      frame.style.transform = `scale(${scale})`
      screen.style.width = `${device.width * scale}px`
      screen.style.height = `${device.height * scale}px`
    }
  }
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    const address = previewAddress(input.value, base)
    input.value = address
    for (const { frame } of iframes) frame.src = address
  })
  window.addEventListener('resize', layout)
  root.append(form, frames)
  layout()
}
