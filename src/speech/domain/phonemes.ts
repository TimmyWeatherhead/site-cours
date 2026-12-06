/**
 * The numbers a Piper voice reads: the phonemes of a sentence (given by
 * eSpeak NG) turned into the identifiers of the voice's own table, framed by
 * its start and end symbols, with its pad symbol after each one (Piper's
 * "interspersed" layout).
 */
export const START = '^'
export const END = '$'
export const PAD = '_'

export type PhonemeIdMap = Readonly<Record<string, readonly number[]>>

export function phonemeIds(phonemes: readonly string[], map: PhonemeIdMap): number[] {
  const pad = map[PAD]
  const start = map[START]
  const end = map[END]
  if (!pad || !start || !end)
    throw new Error('Table de phonèmes sans symbole de début, de fin ou de remplissage.')
  const ids = [...start, ...pad]
  for (const phoneme of phonemes) {
    const known = map[phoneme]
    if (known) ids.push(...known, ...pad)
  }
  ids.push(...end)
  return ids
}
