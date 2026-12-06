import { describe, expect, it } from 'vitest'
import {
  LISTENING_STORAGE_KEY,
  readListeningChoice,
  saveListeningChoice,
} from '../listeningPreferences.ts'
import type { Voice } from '../../domain/voice.ts'

const LEA: Voice = { id: 'lea', label: 'Léa', gender: 'femme', model: 'm' }
const PAUL: Voice = { id: 'paul', label: 'Paul', gender: 'homme', model: 'm' }

const storage = (saved?: string) => {
  const items = new Map<string, string>(saved === undefined ? [] : [[LISTENING_STORAGE_KEY, saved]])
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    items,
  }
}

describe('listening preferences', () => {
  it('starts with the first voice at the natural pace', () => {
    expect(readListeningChoice(storage(), [LEA, PAUL], [0.75, 1])).toEqual({ voice: LEA, speed: 1 })
  })

  it('gives back the voice and speed saved', () => {
    const kept = storage()
    saveListeningChoice(kept, { voice: PAUL, speed: 0.75 })
    expect(readListeningChoice(kept, [LEA, PAUL], [0.75, 1])).toEqual({ voice: PAUL, speed: 0.75 })
  })

  it('falls back on the defaults for a voice or speed no longer offered, or a damaged save', () => {
    expect(readListeningChoice(storage('{"voice":"x","speed":9}'), [LEA], [1])).toEqual({
      voice: LEA,
      speed: 1,
    })
    expect(readListeningChoice(storage('{oops'), [LEA], [1])).toEqual({ voice: LEA, speed: 1 })
  })

  it('has nothing to offer without voices', () => {
    expect(readListeningChoice(storage(), [], [1])).toBeUndefined()
  })
})
