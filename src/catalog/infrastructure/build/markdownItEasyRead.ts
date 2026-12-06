/**
 * Easy-to-read text (asked by Timmy on 2026-12-06): for readers recognised
 * by the MDPH (intellectual disability, dyslexia, illiteracy), a section may
 * end with its text written at level A2 of the CEFR, checked in the Cours
 * repository by the French text agent. In the Markdown:
 *
 *     ::: facile
 *     Short sentences, one idea each.
 *     :::
 *
 * becomes a closed `<details class="easy-read" lang="fr">` that the reader
 * opens when they need it, one sentence per line (markdownItDetailsBlock.ts).
 */
import type { MarkdownIt } from 'markdown-it'
import { detailsBlockPlugin } from './markdownItDetailsBlock.ts'

export const EASY_READ_KEYWORD = 'facile'
export const EASY_READ_SUMMARY = 'Facile à lire'
const EASY_READ_LANGUAGE = 'fr'

export function easyReadPlugin(md: MarkdownIt): void {
  detailsBlockPlugin(md, {
    keyword: EASY_READ_KEYWORD,
    keepLines: true,
    open: (_title, escape) =>
      `<details class="easy-read" lang="${EASY_READ_LANGUAGE}"><summary>${escape(EASY_READ_SUMMARY)}</summary>\n`,
  })
}
