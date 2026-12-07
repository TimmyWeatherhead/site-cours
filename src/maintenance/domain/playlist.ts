/**
 * Which piece plays: the menu of the maintenance page offers the rotation
 * (Bach, Satie, Debussy in turn, scores.json « rotation ») or one piece,
 * played again and again.
 */
export const ROTATION_CHOICE = 'rotation'

/**
 * @param choice ROTATION_CHOICE or the id of a piece.
 * @param currentId the piece that has just ended, if any.
 */
export function nextScoreId(
  choice: string,
  currentId: string | undefined,
  rotation: readonly string[],
): string {
  if (choice !== ROTATION_CHOICE) return choice
  const index = currentId === undefined ? -1 : rotation.indexOf(currentId)
  return rotation[(index + 1) % rotation.length] ?? choice
}

export interface MenuPiece {
  readonly id: string
  readonly title: string
}

export interface MenuGroup {
  readonly composer: string
  readonly pieces: readonly MenuPiece[]
}

/** The composer without the date of the work: « Erik Satie (1888) » → « Erik Satie ». */
function composerName(composer: string): string {
  return composer.replace(/\s*\(.*\)\s*$/, '')
}

/** The pieces of the menu, grouped by composer in the order of the scores. */
export function musicMenu(
  scores: readonly { id: string; title: string; composer: string }[],
): MenuGroup[] {
  const groups = new Map<string, MenuPiece[]>()
  for (const { id, title, composer } of scores) {
    const name = composerName(composer)
    const pieces = groups.get(name) ?? []
    pieces.push({ id, title })
    groups.set(name, pieces)
  }
  return [...groups].map(([composer, pieces]) => ({ composer, pieces }))
}
