/**
 * The speech engine of the page: asks the speech worker (speechWorker.ts)
 * for each sentence. The worker is created at the first reading only.
 */
import type { Speech, SpeechEngine } from '../application/readAloud.ts'
import type { Voice } from '../domain/voice.ts'
import type { SpeechReply, SpeechRequest } from './speechProtocol.ts'

/** A request before it gets its number. */
type Unnumbered<T> = T extends unknown ? Omit<T, 'id'> : never
import { ENGINE_FOLDER, VOICES_FOLDER, modelConfigFile, modelFile } from './voiceFiles.ts'

/** The part of a Worker used here, replaced in tests. */
export interface SpeechWorker {
  postMessage(message: SpeechRequest): void
  addEventListener(type: 'message', listener: (event: MessageEvent<SpeechReply>) => void): void
}

/**
 * @param revision pinned revision of the voices: part of the address of a
 * model, so the copy kept offline is replaced when the registry moves on.
 * @param phonemizerRunsPerLoad eSpeak NG is loaded again after this many texts.
 */
export function createWorkerSpeechEngine(
  siteBase: string,
  revision: string,
  phonemizerRunsPerLoad: number,
  createWorker: () => SpeechWorker = () =>
    new Worker(new URL('./speechWorker.ts', import.meta.url), { type: 'module' }),
): SpeechEngine {
  let worker: SpeechWorker | undefined
  let nextId = 0
  const waiting = new Map<number, (reply: SpeechReply) => void>()

  function ask(request: Unnumbered<SpeechRequest>, onReply: (reply: SpeechReply) => void) {
    if (!worker) {
      worker = createWorker()
      worker.addEventListener('message', ({ data }) => waiting.get(data.id)?.(data))
    }
    const id = ++nextId
    waiting.set(id, onReply)
    worker.postMessage({ ...request, id } as SpeechRequest)
    return id
  }

  return {
    load(voice: Voice, progress?: (share: number) => void) {
      return new Promise<void>((resolve, reject) => {
        const id = ask(
          {
            type: 'load',
            modelUrl: `${siteBase}${VOICES_FOLDER}/${modelFile(voice.model)}?v=${revision}`,
            configUrl: `${siteBase}${VOICES_FOLDER}/${modelConfigFile(voice.model)}?v=${revision}`,
            engineUrl: `${siteBase}${ENGINE_FOLDER}/`,
            phonemizerRunsPerLoad,
          },
          (reply) => {
            if (reply.type === 'progress') return progress?.(reply.share)
            waiting.delete(id)
            if (reply.type === 'loaded') resolve()
            else reject(new Error(reply.type === 'failed' ? reply.error : reply.type))
          },
        )
      })
    },
    speak(text: string, voice: Voice, speed: number) {
      return new Promise<Speech>((resolve, reject) => {
        const id = ask(
          { type: 'speak', text, speed, ...(voice.speaker ? { speaker: voice.speaker } : {}) },
          (reply) => {
            if (reply.type === 'progress') return
            waiting.delete(id)
            if (reply.type === 'spoken')
              resolve({ samples: reply.samples, sampleRate: reply.sampleRate })
            else reject(new Error(reply.type === 'failed' ? reply.error : reply.type))
          },
        )
      })
    },
  }
}
