import { describe, expect, it } from 'vitest'
import { MUSIC_COUNT, ROTATION_COMPOSERS } from '../maintenanceRules.ts'
import type { SourcedScore } from '../score.ts'
import catalogue from '../scores.json'

const scores = catalogue.scores as unknown as SourcedScore[]
const MIDI_PIANO = { lowest: 21, highest: 108 }

describe('scores.json', () => {
  it('offers the 15 pieces of the public domain, each once', () => {
    expect(scores).toHaveLength(MUSIC_COUNT)
    expect(new Set(scores.map((score) => score.id)).size).toBe(MUSIC_COUNT)
  })

  it('names the source of each score: its Mutopia page, its typesetter and its licence', () => {
    for (const score of scores) {
      expect(score.source.url).toMatch(
        /^https:\/\/www\.mutopiaproject\.org\/cgibin\/piece-info\.cgi\?id=\d+$/,
      )
      expect(score.source.typesetter).not.toBe('')
      expect(score.source.license).toMatch(/^(Domaine public|CC BY(-SA)? \d\.\d)$/)
    }
  })

  it('plays by default a piece of Bach, then of Satie, then of Debussy', () => {
    const byId = new Map(scores.map((score) => [score.id, score]))
    const composers = catalogue.rotation.map((id) => byId.get(id)?.composer ?? '')
    expect(composers).toHaveLength(ROTATION_COMPOSERS.length)
    ROTATION_COMPOSERS.forEach((name, index) => expect(composers[index]).toContain(name))
  })

  it('keeps every note on a piano keyboard, in time order, inside its excerpt', () => {
    for (const score of scores) {
      let previous = 0
      for (const [step, midi, length] of score.notes) {
        expect(midi).toBeGreaterThanOrEqual(MIDI_PIANO.lowest)
        expect(midi).toBeLessThanOrEqual(MIDI_PIANO.highest)
        expect(length).toBeGreaterThan(0)
        expect(step).toBeGreaterThanOrEqual(previous)
        expect(step + length).toBeLessThanOrEqual(score.steps)
        previous = step
      }
    }
  })
})
