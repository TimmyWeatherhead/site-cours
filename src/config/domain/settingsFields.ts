/**
 * Shared checks of the settings files (config/): a note for the reader is
 * allowed under `$comment`, any other unknown key is reported, never ignored.
 */
export type Fields = Record<string, unknown>

/** Keys that hold notes for the reader of the file, not settings. */
export const COMMENT_KEY = '$comment'

export function isObject(value: unknown): value is Fields {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function unknownKeys(
  fields: Fields,
  known: readonly string[],
  prefix: string,
  problems: string[],
): void {
  for (const key of Object.keys(fields)) {
    if (key === COMMENT_KEY || known.includes(key)) continue
    problems.push(
      `réglage inconnu « ${prefix}${key} » (réglages connus : ${known.map((name) => prefix + name).join(', ')})`,
    )
  }
}
