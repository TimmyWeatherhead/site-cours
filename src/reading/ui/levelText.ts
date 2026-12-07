/**
 * Shows, in a course page, one variant of each passage written for several
 * school years (`::: niveau <year>` blocks, markdownItLevelText.ts): the one
 * that fits the reader's year (src/reading/domain/levelText.ts). Called again
 * each time the reader picks another year, so the text changes at once. The
 * variants of one passage are the `.level-text` elements next to each other.
 */
import { chooseLevelVariant } from '../domain/levelText.ts'

const VARIANT_SELECTOR = '.level-text'
/** A passage written for several years: the shown variant says so. */
const ADAPTED_CLASS = 'level-text-adapted'

/** The passages of the page, each the list of its variants in reading order. */
function passages(article: HTMLElement): HTMLElement[][] {
  const groups: HTMLElement[][] = []
  for (const element of article.querySelectorAll<HTMLElement>(VARIANT_SELECTOR)) {
    const last = groups[groups.length - 1]
    if (last !== undefined && last[last.length - 1] === element.previousElementSibling) {
      last.push(element)
    } else groups.push([element])
  }
  return groups
}

export function showLevelText(
  article: HTMLElement,
  rankOf: (grade: string) => number | undefined,
  readerRank: number | undefined,
): void {
  for (const variants of passages(article)) {
    const ranks = variants.map((variant) => rankOf(variant.dataset.grade ?? ''))
    const chosen = chooseLevelVariant(ranks, readerRank)
    variants.forEach((variant, index) => {
      variant.hidden = index !== chosen
      variant.classList.toggle(ADAPTED_CLASS, variants.length > 1)
    })
  }
}
