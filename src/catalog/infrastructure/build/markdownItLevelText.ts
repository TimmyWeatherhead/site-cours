/**
 * Text adapted to the reading level (src/reading/domain/levelText.ts). In
 * the Markdown, the variants of one passage follow each other:
 *
 *     ::: niveau 3ème
 *     The passage for a reader in 3ème…
 *     :::
 *     ::: niveau BAC+1
 *     The same passage for a reader in BAC+1…
 *     :::
 *
 * Each block becomes a `<div class="level-text" data-grade="…">`; the course
 * page shows one variant of each passage (src/reading/ui/levelText.ts).
 * The hidden marker line that names a zone for the writers
 * (`<!-- zone-niveau … -->`) gives no token: neither the page nor the search
 * shows it.
 */
import type { MarkdownIt } from 'markdown-it'
import { isZoneMarker } from '../../../reading/domain/levelText.ts'
import { detailsBlockPlugin } from './markdownItDetailsBlock.ts'

export const LEVEL_TEXT_KEYWORD = 'niveau'
export const LEVEL_TEXT_CLASS = 'level-text'

export function levelTextPlugin(md: MarkdownIt): void {
  md.block.ruler.before(
    'paragraph',
    'level_text_zone_marker',
    (state, startLine, _endLine, silent) => {
      const start = state.bMarks[startLine]! + state.tShift[startLine]!
      if (!isZoneMarker(state.src.slice(start, state.eMarks[startLine]))) return false
      if (!silent) state.line = startLine + 1
      return true
    },
  )
  detailsBlockPlugin(md, {
    keyword: LEVEL_TEXT_KEYWORD,
    tag: 'div',
    open: (grade, escape) => `<div class="${LEVEL_TEXT_CLASS}" data-grade="${escape(grade)}">\n`,
  })
}
