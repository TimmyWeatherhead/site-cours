/**
 * Where the table of contents of a course goes, by the room the page has, the
 * side menu left out (use case N6): beside the text once both fit, the text
 * keeping lines long enough to read well; else folded inside the text.
 * Measured in rem, so that it follows the text size chosen by the visitor.
 */
export const TOC_BESIDE_MIN_REM = 60

export function tocFitsBeside(pageWidthRem: number): boolean {
  return pageWidthRem >= TOC_BESIDE_MIN_REM
}
