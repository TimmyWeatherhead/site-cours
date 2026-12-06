import { describe, expect, it } from 'vitest'
import type { SpeechReply, SpeechRequest } from '../speechProtocol.ts'
import { createWorkerSpeechEngine, type SpeechWorker } from '../workerSpeechEngine.ts'
import type { Voice } from '../../domain/voice.ts'

const VOICE: Voice = {
  id: 'lea',
  label: 'Léa',
  gender: 'femme',
  model: 'fr_FR-mls-medium',
  speaker: '1840',
}

/** A worker that answers with the replies the test gives for each request. */
function fakeWorker(answer: (request: SpeechRequest) => SpeechReply[]) {
  const requests: SpeechRequest[] = []
  let listener: ((event: MessageEvent<SpeechReply>) => void) | undefined
  const worker: SpeechWorker = {
    postMessage(request) {
      requests.push(request)
      queueMicrotask(() => {
        for (const data of answer(request)) listener?.({ data } as MessageEvent<SpeechReply>)
      })
    },
    addEventListener(_type, added) {
      listener = added
    },
  }
  return { worker, requests }
}

describe('createWorkerSpeechEngine', () => {
  it('asks for the model and its configuration at the pinned revision, and the engine, all served by the site', async () => {
    const { worker, requests } = fakeWorker(({ id }) => [{ id, type: 'loaded' }])
    const engine = createWorkerSpeechEngine('/site-cours/', 'abc', 50, () => worker)
    await engine.load(VOICE)
    expect(requests[0]).toEqual({
      id: 1,
      type: 'load',
      modelUrl: '/site-cours/voix/fr_FR-mls-medium.onnx?v=abc',
      configUrl: '/site-cours/voix/fr_FR-mls-medium.onnx.json?v=abc',
      engineUrl: '/site-cours/voix/moteur/',
      phonemizerRunsPerLoad: 50,
    })
  })

  it('passes on how far the download is', async () => {
    const { worker } = fakeWorker(({ id }) => [
      { id, type: 'progress', share: 0.25 },
      { id, type: 'loaded' },
    ])
    const shares: number[] = []
    await createWorkerSpeechEngine('/', 'abc', 50, () => worker).load(VOICE, (share) =>
      shares.push(share),
    )
    expect(shares).toEqual([0.25])
  })

  it('returns the sound of a sentence, read by the reader of the voice', async () => {
    const samples = new Float32Array([0.5])
    const { worker, requests } = fakeWorker(({ id }) => [
      { id, type: 'spoken', samples, sampleRate: 22050 },
    ])
    const speech = await createWorkerSpeechEngine('/', 'abc', 50, () => worker).speak(
      'Bonjour.',
      VOICE,
      1.5,
    )
    expect(speech).toEqual({ samples, sampleRate: 22050 })
    expect(requests[0]).toMatchObject({
      type: 'speak',
      text: 'Bonjour.',
      speaker: '1840',
      speed: 1.5,
    })
  })

  it('rejects when the worker fails', async () => {
    const { worker } = fakeWorker(({ id }) => [{ id, type: 'failed', error: 'réseau' }])
    await expect(
      createWorkerSpeechEngine('/', 'abc', 50, () => worker).load(VOICE),
    ).rejects.toThrow('réseau')
  })
})
