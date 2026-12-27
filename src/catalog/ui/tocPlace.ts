/**
 * Where the table of contents goes: inside the text, just under the box that
 * names the « Programme officiel » (asked by Timmy on 2026-12-23), on a
 * page too narrow to hold it beside the text (tocLayout.ts). The box is looked for in the opening of the course only, before its
 * first section.
 */
const OFFICIAL_PROGRAMME = 'Programme officiel'
const TOC_PLACE_CLASS = 'toc-place'

/** The empty place made under the box, or none when the course has no such box. */
export function makeTocPlace(article: HTMLElement): HTMLElement | undefined {
  const made = article.querySelector<HTMLElement>(`:scope > .${TOC_PLACE_CLASS}`)
  if (made) return made
  const box = officialProgrammeBox(article)
  if (!box) return undefined
  const place = article.ownerDocument.createElement('div')
  place.className = TOC_PLACE_CLASS
  box.after(place)
  return place
}

function officialProgrammeBox(article: HTMLElement): Element | undefined {
  for (const block of article.children) {
    if (block.matches('h2')) return undefined
    if (!block.matches('blockquote')) continue
    const names = Array.from(block.querySelectorAll('strong'), (name) => name.textContent.trim())
    if (names.includes(OFFICIAL_PROGRAMME)) return block
  }
  return undefined
}
