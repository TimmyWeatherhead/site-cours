import { describe, expect, it, vi } from 'vitest'
import type { Score, Tuning } from '../../domain/score.ts'
import { createMusicPlayer, type AudioContextLike } from '../musicPlayer.ts'

const tuning: Tuning = { referenceMidi: 69, referenceHz: 440, notesPerOctave: 12 }
const score: Score = {
  id: 'essai',
  title: 'Essai',
  composer: 'Personne',
  stepSeconds: 0.5,
  pattern: [0, 1],
  repeats: 1,
  bars: [[69, 81]],
}

function fakeContext() {
  const oscillators: { frequency: number; start: number }[] = []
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
        stop: vi.fn<() => void>(),
      }
      return oscillator
    },
  }
  return { context: context as unknown as AudioContextLike & { currentTime: number }, oscillators }
}

describe('createMusicPlayer', () => {
  it('plays each note of the score at its time, with its octave above', () => {
    const { context, oscillators } = fakeContext()
    const player = createMusicPlayer({ createContext: () => context, score, tuning })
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
    const player = createMusicPlayer({ createContext: () => context, score, tuning })
    expect(player.heardNotes()).toEqual([])
    player.start()
    context.currentTime = 10.7
    const heard = player.heardNotes()
    expect(heard.map((note) => note.midi)).toEqual([69, 81])
    expect(heard[0]?.age).toBeCloseTo(0.6, 9)
    expect(heard[1]?.bar).toBe(0)
  })

  it('starts the score again when it ends, and goes silent when stopped', () => {
    const { context, oscillators } = fakeContext()
    const player = createMusicPlayer({ createContext: () => context, score, tuning })
    player.start()
    context.currentTime = 11.2
    player.keepPlaying()
    expect(oscillators).toHaveLength(8)
    expect(oscillators[4]?.start).toBeCloseTo(11.1, 9)
    player.stop()
    expect(player.playing).toBe(false)
    expect(context.close).toHaveBeenCalled()
    expect(player.heardNotes()).toEqual([])
  })
})
