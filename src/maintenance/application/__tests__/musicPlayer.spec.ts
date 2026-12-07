import { describe, expect, it, vi } from 'vitest'
import { SOUND } from '../../domain/maintenanceRules.ts'
import type { Score, Tuning } from '../../domain/score.ts'
import { createMusicPlayer, type AudioContextLike } from '../musicPlayer.ts'

const tuning: Tuning = { referenceMidi: 69, referenceHz: 440, notesPerOctave: 12 }
const score: Score = {
  id: 'essai',
  title: 'Essai',
  composer: 'Personne',
  stepSeconds: 0.5,
  stepsPerBar: 2,
  steps: 2,
  notes: [
    [0, 69, 1],
    [1, 81, 1],
  ],
}
const other: Score = { ...score, id: 'autre', notes: [[0, 57, 2]] }
const always = () => score

function fakeContext() {
  const oscillators: { frequency: number; start: number }[] = []
  const stops: number[] = []
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn<() => void>(),
    linearRampToValueAtTime: vi.fn<() => void>(),
    exponentialRampToValueAtTime: vi.fn<() => void>(),
  })
  const context = {
    currentTime: 10,
    destination: {},
    close: vi.fn<() => Promise<void>>(async () => {}),
    createGain: () => ({ gain: param(), connect: vi.fn<() => void>() }),
    createOscillator: () => {
      const oscillator = {
        type: 'sine',
        frequency: param(),
        connect: vi.fn<() => void>(),
        start: (when: number) =>
          oscillators.push({ frequency: oscillator.frequency.value, start: when }),
        stop: (when: number) => stops.push(when),
      }
      return oscillator
    },
  }
  return {
    context: context as unknown as AudioContextLike & { currentTime: number },
    oscillators,
    stops,
  }
}

describe('createMusicPlayer', () => {
  it('plays each note of the score at its time, with its octave above', () => {
    const { context, oscillators } = fakeContext()
    const player = createMusicPlayer({ createContext: () => context, next: always, tuning })
    player.start()
    expect(player.playing).toBe(true)
    expect(oscillators).toEqual([
      { frequency: 440, start: 10.1 },
      { frequency: 880, start: 10.1 },
      { frequency: 880, start: 10.6 },
      { frequency: 1760, start: 10.6 },
    ])
  })

  it('tells which notes were heard, and how long ago', () => {
    const { context } = fakeContext()
    const player = createMusicPlayer({ createContext: () => context, next: always, tuning })
    expect(player.heardNotes()).toEqual([])
    player.start()
    context.currentTime = 10.7
    const heard = player.heardNotes()
    expect(heard.map((note) => note.midi)).toEqual([69, 81])
    expect(heard[0]?.age).toBeCloseTo(0.6, 9)
    expect(heard[1]?.bar).toBe(0)
  })

  it('starts the next score when one ends, after a short silence, and goes silent when stopped', () => {
    const { context, oscillators } = fakeContext()
    const next = vi.fn<(previous?: string) => Score>((previous) =>
      previous === undefined ? score : other,
    )
    const player = createMusicPlayer({ createContext: () => context, next, tuning })
    player.start()
    expect(player.current?.id).toBe('essai')
    context.currentTime = 11.2 + SOUND.pieceGap
    player.keepPlaying()
    expect(next).toHaveBeenLastCalledWith('essai')
    expect(oscillators).toHaveLength(6)
    expect(oscillators[4]?.frequency).toBe(220)
    expect(oscillators[4]?.start).toBeCloseTo(11.1 + SOUND.pieceGap, 9)
    player.stop()
    expect(player.playing).toBe(false)
    expect(player.current).toBeUndefined()
    expect(context.close).toHaveBeenCalled()
    expect(player.heardNotes()).toEqual([])
  })

  it('schedules the notes a little ahead only, not the whole score at once', () => {
    const { context, oscillators } = fakeContext()
    const long: Score = {
      ...score,
      steps: 40,
      notes: Array.from({ length: 40 }, (_, step) => [step, 60, 1] as const),
    }
    const player = createMusicPlayer({ createContext: () => context, next: () => long, tuning })
    player.start()
    const ahead = oscillators.length / 2
    expect(ahead).toBeLessThan(40)
    expect(ahead).toBeGreaterThanOrEqual(SOUND.lookAhead / long.stepSeconds)
  })

  it('holds a long note longer than a short one', () => {
    const { context, stops } = fakeContext()
    const player = createMusicPlayer({ createContext: () => context, next: () => other, tuning })
    player.start()
    const shortPlayer = createMusicPlayer({ createContext: () => context, next: always, tuning })
    shortPlayer.start()
    expect(stops[0]).toBeGreaterThan(stops[2] ?? Infinity)
  })
})
