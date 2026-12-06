/** Words shown for the voices (French interface). */
import type { VoiceGender } from '../domain/voice.ts'

export const GENDER_BUTTONS: Readonly<Record<VoiceGender, { icon: string; text: string }>> = {
  femme: { icon: '♀', text: 'Femme' },
  homme: { icon: '♂', text: 'Homme' },
  autre: { icon: '⚙', text: 'Autres' },
}

export const GENDER_GROUPS: Readonly<Record<VoiceGender, string>> = {
  femme: 'Femme',
  homme: 'Homme',
  autre: 'Autres voix synthétiques',
}

/** 1 → « 1× », 1.25 → « 1,25× ». */
export const speedText = (speed: number) => `${speed.toLocaleString('fr-FR')}×`

/** An SPDX identifier as people write it: CC-BY-SA-4.0 → « CC BY-SA 4.0 », CC0-1.0 → « CC0 ». */
export function licenceText(spdx: string): string {
  const creativeCommons = /^CC-([A-Z-]+)-(\d\.\d)$/.exec(spdx)
  if (creativeCommons) return `CC ${creativeCommons[1]} ${creativeCommons[2]}`
  if (spdx.startsWith('CC0-')) return 'CC0'
  return spdx
}
