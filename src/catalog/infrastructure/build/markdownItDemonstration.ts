/**
 * Step-by-step demonstrations (asked by Timmy on 2026-12-06): the handwritten
 * calculation of an exercise, next to its Python check, that the reader opens
 * or hides. In the Markdown:
 *
 *     ::: demonstration Optional title
 *     Steps, with $formulas$…
 *     :::
 *
 * becomes a closed `<details class="demonstration">` (markdownItDetailsBlock.ts).
 */
import type { MarkdownIt } from 'markdown-it'
import { detailsBlockPlugin } from './markdownItDetailsBlock.ts'

export const DEMONSTRATION_KEYWORD = 'demonstration'
export const DEMONSTRATION_SUMMARY = 'Démonstration pas à pas'
const TITLED_SUMMARY_PREFIX = 'Démonstration : '

export function demonstrationPlugin(md: MarkdownIt): void {
  detailsBlockPlugin(md, {
    keyword: DEMONSTRATION_KEYWORD,
    open: (title, escape) => {
      const summary = title === '' ? DEMONSTRATION_SUMMARY : `${TITLED_SUMMARY_PREFIX}${title}`
      return `<details class="demonstration"><summary>${escape(summary)}</summary>\n`
    },
  })
}
