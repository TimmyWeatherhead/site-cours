/**
 * Section being read (V03): the last section whose heading has reached the
 * reading line, a little below the top of the window. Before the first
 * heading reaches it, the first section is the current one.
 */
export interface HeadingPosition {
  readonly anchor: string
  /** Distance from the top of the window to the heading, in pixels. */
  readonly top: number
}

export function currentSection(
  headings: readonly HeadingPosition[],
  readingLine: number,
): string | undefined {
  let current = headings[0]?.anchor
  for (const heading of headings) {
    if (heading.top > readingLine) break
    current = heading.anchor
  }
  return current
}
