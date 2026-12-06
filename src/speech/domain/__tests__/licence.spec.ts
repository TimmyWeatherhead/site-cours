import { describe, expect, it } from 'vitest'
import { checkVoiceModel, normalizeLicence, readModelCard, type LicencePolicy } from '../licence.ts'

const POLICY: LicencePolicy = {
  allowed: ['CC0-1.0', 'CC-BY-4.0', 'CC-BY-SA-4.0'],
  aliases: { 'CC-BY 4.0': 'CC-BY-4.0', CC0: 'CC0-1.0', AGPLv3: 'AGPL-3.0' },
}

const MLS_CARD = `# Model card for mls (medium)

* Language: fr_FR (French, France)
* Speakers: 125
* Quality: medium
* Samplerate: 22,050Hz

## Dataset

* URL: http://openslr.org/94/
* License: CC-BY 4.0

## Training

Trained from scratch
`

const card = (licence: string, training: string) =>
  `# Model card\n\n## Dataset\n\n* URL: https://example.org/\n* License: ${licence}\n\n## Training\n\n${training}\n`

describe('readModelCard', () => {
  it('reads the licence, the dataset and how the voice was trained', () => {
    expect(readModelCard(MLS_CARD)).toEqual({
      licence: 'CC-BY 4.0',
      datasetUrl: 'http://openslr.org/94/',
      training: { kind: 'scratch' },
    })
  })

  it('names the voice a fine-tuned voice comes from', () => {
    const facts = readModelCard(card('CC0', 'Finetuned from U.S. English Ryan voice (low quality)'))
    expect(facts.training).toEqual({
      kind: 'finetuned',
      from: 'U.S. English Ryan voice (low quality)',
    })
  })

  it('leaves out what the card does not say', () => {
    expect(readModelCard('# Model card\n')).toEqual({})
  })
})

describe('normalizeLicence', () => {
  it('turns the wording of a card into an SPDX identifier', () => {
    expect(normalizeLicence('CC-BY 4.0', POLICY)).toBe('CC-BY-4.0')
    expect(normalizeLicence('  cc0 ', POLICY)).toBe('CC0-1.0')
  })

  it('reads a Creative Commons address', () => {
    expect(normalizeLicence('http://creativecommons.org/licenses/by-sa/4.0/', POLICY)).toBe(
      'CC-BY-SA-4.0',
    )
    expect(normalizeLicence('https://creativecommons.org/publicdomain/zero/1.0/', POLICY)).toBe(
      'CC0-1.0',
    )
  })

  it('keeps an SPDX identifier as it is', () => {
    expect(normalizeLicence('CC-BY-SA-4.0', POLICY)).toBe('CC-BY-SA-4.0')
  })

  it('does not guess an unknown wording', () => {
    expect(normalizeLicence('free for research', POLICY)).toBeUndefined()
  })
})

describe('checkVoiceModel', () => {
  const model = { id: 'fr_FR-mls-medium', licence: 'CC-BY-4.0' }

  it('accepts a free voice trained from scratch whose licence is the declared one', () => {
    expect(checkVoiceModel(model, MLS_CARD, POLICY)).toEqual([])
  })

  it('refuses a card without licence', () => {
    const findings = checkVoiceModel(
      model,
      '# Model card\n\n## Training\n\nTrained from scratch\n',
      POLICY,
    )
    expect(findings.map((finding) => finding.code)).toEqual(['licence-absente'])
  })

  it('refuses a wording it cannot read', () => {
    const findings = checkVoiceModel(model, card('see website', 'Trained from scratch'), POLICY)
    expect(findings.map((finding) => finding.code)).toEqual(['licence-inconnue'])
  })

  it('refuses a licence that is not free for this site', () => {
    const findings = checkVoiceModel(
      { id: 'fr_FR-tom-medium', licence: 'AGPL-3.0' },
      card('AGPLv3', 'Trained from scratch'),
      POLICY,
    )
    expect(findings.map((finding) => finding.code)).toEqual(['licence-non-libre'])
  })

  it('refuses a licence other than the declared one (the card changed)', () => {
    const findings = checkVoiceModel(model, card('CC0', 'Trained from scratch'), POLICY)
    expect(findings.map((finding) => finding.code)).toEqual(['licence-changee'])
  })

  it('refuses a voice fine-tuned from another one, whose own licence is not proven', () => {
    const findings = checkVoiceModel(
      model,
      card('CC-BY 4.0', 'Finetuned from U.S. English lessac voice (medium quality)'),
      POLICY,
    )
    expect(findings.map((finding) => finding.code)).toEqual(['voix-de-base'])
    expect(findings[0]?.message).toContain('lessac')
  })

  it('refuses a card that does not say how the voice was trained', () => {
    const findings = checkVoiceModel(model, card('CC-BY 4.0', 'Requires Piper 1.5'), POLICY)
    expect(findings.map((finding) => finding.code)).toEqual(['entrainement-inconnu'])
  })

  it('writes every message in French, with the name of the voice', () => {
    const findings = checkVoiceModel(model, card('AGPLv3', 'Finetuned from x'), POLICY)
    expect(findings).toHaveLength(2)
    for (const finding of findings) expect(finding.message).toContain('fr_FR-mls-medium')
  })
})
