/** Plays the sound of each sentence with Web Audio; pausing suspends the audio context. */
import type { AudioOutput, Speech } from '../application/readAloud.ts'

export function createWebAudioOutput(): AudioOutput {
  let context: AudioContext | undefined
  let current:
    { source: AudioBufferSourceNode; finish: (how: 'ended' | 'stopped') => void } | undefined

  return {
    play(speech: Speech) {
      context ??= new AudioContext()
      if (context.state === 'suspended') void context.resume()
      const audio = context
      return new Promise((resolve) => {
        if (speech.samples.length === 0) return resolve('ended')
        const buffer = audio.createBuffer(1, speech.samples.length, speech.sampleRate)
        buffer.copyToChannel(Float32Array.from(speech.samples), 0)
        const source = audio.createBufferSource()
        source.buffer = buffer
        source.connect(audio.destination)
        const playing = {
          source,
          finish: (how: 'ended' | 'stopped') => {
            if (current === playing) current = undefined
            resolve(how)
          },
        }
        current = playing
        source.addEventListener('ended', () => playing.finish('ended'))
        source.start()
      })
    },
    pause() {
      void context?.suspend()
    },
    resume() {
      void context?.resume()
    },
    stop() {
      const playing = current
      current = undefined
      if (!playing) return
      playing.source.stop()
      playing.finish('stopped')
    },
  }
}
