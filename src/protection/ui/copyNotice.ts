/**
 * A short notice at the bottom of the screen after a copy, read by screen
 * readers too (role « status »). One element for the whole site.
 */
const NOTICE_CLASS = 'copy-notice'
const VISIBLE_CLASS = 'copy-notice--visible'
/** How long the notice stays on the screen. */
export const COPY_NOTICE_MS = 3500

export function createCopyNotice(target: Document): (message: string) => void {
  let notice: HTMLElement | undefined
  let hide: ReturnType<typeof setTimeout> | undefined
  return (message) => {
    if (!notice) {
      notice = target.createElement('div')
      notice.className = NOTICE_CLASS
      notice.setAttribute('role', 'status')
      target.body.append(notice)
    }
    const shown = notice
    shown.textContent = message
    shown.classList.add(VISIBLE_CLASS)
    clearTimeout(hide)
    hide = setTimeout(() => shown.classList.remove(VISIBLE_CLASS), COPY_NOTICE_MS)
  }
}
