/**
 * The real engine (ONNX Runtime Web and eSpeak NG from node_modules) with a
 * tiny stand-in model, fixtures/tiny-piper.onnx (288 bytes, written with the
 * Python package onnx): its "sound" is each phoneme id times the length scale,
 * plus the reader number. So the test sees what the model was given.
 */
// @vitest-environment node
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { loadNodeVoice } from '../nodeSpeech.ts'

const MODEL = readFileSync(new URL('../../__tests__/fixtures/tiny-piper.onnx', import.meta.url))
const PHONEMES = 'bɔ̃ʒuʁ '
const CONFIG = {
  audio: { sample_rate: 22050 },
  espeak: { voice: 'fr' },
  inference: { noise_scale: 0.333, length_scale: 1, noise_w: 0.333 },
  phoneme_id_map: {
    _: [0],
    '^': [1],
    $: [2],
    ...Object.fromEntries([...PHONEMES].map((phoneme, index) => [phoneme, [10 + index]])),
  },
  speaker_id_map: { '1840': 0, '123': 5 },
}

describe('loadNodeVoice', () => {
  it('phonemizes French with eSpeak NG and runs the model with the reader asked', async () => {
    const voice = await loadNodeVoice(MODEL, CONFIG)
    const speech = await voice.speak('Bonjour', { speaker: '123', speed: 1 })
    // ^ _ b _ ɔ _ ̃ _ ʒ _ u _ ʁ _ $ (the stress mark is not in the table): ids + 5.
    expect([...speech.samples]).toEqual(
      [1, 0, 10, 0, 11, 0, 12, 0, 13, 0, 14, 0, 15, 0, 2].map((id) => id + 5),
    )
    expect(speech.sampleRate).toBe(22050)
  })

  it('reads twice as fast when asked', async () => {
    const voice = await loadNodeVoice(MODEL, CONFIG)
    const speech = await voice.speak('Bonjour', { speaker: '1840', speed: 2 })
    expect(speech.samples[2]).toBe(5)
  })
})
