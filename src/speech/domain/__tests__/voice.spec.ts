import { describe, expect, it } from 'vitest'
import { readVoiceCatalog, voicesByGender } from '../voice.ts'

const VALID = {
  $comment: 'notes',
  source: {
    repository: 'rhasspy/piper-voices',
    revision: '5ec43b186ef915a195d3ddbcfd9916e76c503c3f',
    files: 'https://huggingface.co/rhasspy/piper-voices/resolve/{revision}/{path}',
  },
  policy: { allowed: ['CC-BY-4.0'], aliases: { 'CC-BY 4.0': 'CC-BY-4.0' } },
  pitch: { lowestHz: 60, highestHz: 400, maleBelowHz: 155, femaleAboveHz: 175 },
  sample: 'Bonjour.',
  speeds: [0.75, 1, 1.5],
  maxSentenceLength: 300,
  models: [
    {
      id: 'fr_FR-mls-medium',
      path: 'fr/fr_FR/mls/medium/fr_FR-mls-medium.onnx',
      card: 'fr/fr_FR/mls/medium/MODEL_CARD',
      licence: 'CC-BY-4.0',
      credit: 'Multilingual LibriSpeech',
    },
  ],
  phonemizerRunsPerLoad: 50,
  voices: [
    { id: 'lea', label: 'Léa', gender: 'femme', model: 'fr_FR-mls-medium', speaker: '1840' },
    { id: 'paul', label: 'Paul', gender: 'homme', model: 'fr_FR-mls-medium', speaker: '123' },
    { id: 'zoe', label: 'Zoé', gender: 'femme', model: 'fr_FR-mls-medium', speaker: '3698' },
  ],
  excluded: [{ model: 'fr_FR-tom-medium', reason: 'AGPL' }],
  engine: [
    {
      name: 'eSpeak NG',
      licence: 'GPL-3.0-or-later',
      url: 'https://github.com/espeak-ng/espeak-ng',
    },
  ],
}

describe('readVoiceCatalog', () => {
  it('reads a valid registry', () => {
    const { catalog, problems } = readVoiceCatalog(VALID)
    expect(problems).toEqual([])
    expect(catalog.voices.map((voice) => voice.id)).toEqual(['lea', 'paul', 'zoe'])
    expect(catalog.models[0]?.licence).toBe('CC-BY-4.0')
    expect(catalog.speeds).toEqual([0.75, 1, 1.5])
  })

  it('accepts the registry of the site', async () => {
    const { readFileSync } = await import('node:fs')
    const json: unknown = JSON.parse(readFileSync('config/voices.json', 'utf8'))
    expect(readVoiceCatalog(json).problems).toEqual([])
  })

  it('gives the address of a file of the pinned revision', () => {
    const { catalog } = readVoiceCatalog(VALID)
    expect(catalog.fileUrl('fr/x/MODEL_CARD')).toBe(
      'https://huggingface.co/rhasspy/piper-voices/resolve/5ec43b186ef915a195d3ddbcfd9916e76c503c3f/fr/x/MODEL_CARD',
    )
  })

  it('refuses a revision that is not a full commit (a branch can move)', () => {
    const { problems } = readVoiceCatalog({
      ...VALID,
      source: { ...VALID.source, revision: 'main' },
    })
    expect(problems.join()).toContain('révision')
  })

  it('refuses a voice whose model is not in the registry', () => {
    const voices = [{ ...VALID.voices[0], model: 'fr_FR-siwis-medium' }]
    expect(readVoiceCatalog({ ...VALID, voices }).problems.join()).toContain('fr_FR-siwis-medium')
  })

  it('refuses a model whose declared licence is not allowed', () => {
    const models = [{ ...VALID.models[0], licence: 'CC-BY-NC-4.0' }]
    expect(readVoiceCatalog({ ...VALID, models }).problems.join()).toContain('CC-BY-NC-4.0')
  })

  it('refuses an unknown gender and two voices with the same id', () => {
    const voices = [{ ...VALID.voices[0], gender: 'robot' }, VALID.voices[0], VALID.voices[0]]
    const { problems } = readVoiceCatalog({ ...VALID, voices })
    expect(problems.join()).toContain('robot')
    expect(problems.join()).toContain('lea')
  })

  it('needs the natural pace among the speeds, and a positive length of sentence', () => {
    const { problems } = readVoiceCatalog({ ...VALID, speeds: [0.5, 2], maxSentenceLength: 0 })
    expect(problems.join()).toContain('speeds')
    expect(problems.join()).toContain('maxSentenceLength')
  })

  it('needs a credited engine', () => {
    const { problems } = readVoiceCatalog({ ...VALID, engine: [] })
    expect(problems.join()).toContain('engine')
  })

  it('reads the timbre of a deeper voice, within what still sounds natural', () => {
    const deep = {
      id: 'rock',
      label: 'Grave',
      gender: 'homme',
      model: 'fr_FR-mls-medium',
      speaker: '9',
      timbre: 0.88,
    }
    const { catalog, problems } = readVoiceCatalog({ ...VALID, voices: [...VALID.voices, deep] })
    expect(problems).toEqual([])
    expect(catalog.voices[catalog.voices.length - 1]?.timbre).toBe(0.88)
    const tape = readVoiceCatalog({ ...VALID, voices: [{ ...deep, timbre: 0.5 }] })
    expect(tape.problems.join()).toContain('timbre')
  })

  it('refuses a model also listed as excluded', () => {
    const excluded = [{ model: 'fr_FR-mls-medium', reason: 'x' }]
    expect(readVoiceCatalog({ ...VALID, excluded }).problems.join()).toContain('exclu')
  })
})

describe('voicesByGender', () => {
  it('groups the voices for the menu: women, men, then the others', () => {
    const { catalog } = readVoiceCatalog(VALID)
    const groups = voicesByGender(catalog.voices)
    expect(groups.map((group) => [group.gender, group.voices.map((voice) => voice.id)])).toEqual([
      ['femme', ['lea', 'zoe']],
      ['homme', ['paul']],
    ])
  })
})
