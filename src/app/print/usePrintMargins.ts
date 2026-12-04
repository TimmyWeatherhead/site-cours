import { onBeforeUnmount, watch, type Ref } from 'vue'

/**
 * Puts the margin boxes of the printed page in place while the page is
 * shown, and takes them away when it is left. The site forbids inline
 * styles (CSP `style-src 'self'`), so the rules go into a constructed style
 * sheet, which that policy does not block.
 */
export function usePrintMargins(rules: Ref<string | null>) {
  if (typeof document === 'undefined' || typeof CSSStyleSheet === 'undefined') return
  if (!('adoptedStyleSheets' in document)) return
  let sheet: CSSStyleSheet | null = null

  function remove() {
    if (!sheet) return
    const kept = document.adoptedStyleSheets.filter((one) => one !== sheet)
    document.adoptedStyleSheets = kept
    sheet = null
  }

  watch(
    rules,
    (text) => {
      remove()
      if (!text) return
      try {
        sheet = new CSSStyleSheet({ media: 'print' })
        sheet.replaceSync(text)
        document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet]
      } catch {
        // A browser that cannot read the rules prints without the footer.
        sheet = null
      }
    },
    { immediate: true },
  )

  onBeforeUnmount(remove)
}
