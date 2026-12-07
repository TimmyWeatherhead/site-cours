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
 */
import type { MarkdownIt } from 'markdown-it'
import { detailsBlockPlugin } from './markdownItDetailsBlock.ts'

export const LEVEL_TEXT_KEYWORD = 'niveau'
export const LEVEL_TEXT_CLASS = 'level-text'

export function levelTextPlugin(md: MarkdownIt): void {
  detailsBlockPlugin(md, {
    keyword: LEVEL_TEXT_KEYWORD,
    tag: 'div',
    open: (grade, escape) => `<div class="${LEVEL_TEXT_CLASS}" data-grade="${escape(grade)}">\n`,
  })
}
