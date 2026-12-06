/** Messages between the page (workerSpeechEngine.ts) and the speech worker (speechWorker.ts). */
export type SpeechRequest =
  | {
      readonly id: number
      readonly type: 'load'
      /** Addresses of the model, its configuration and the engine folder (ending with `/`). */
      readonly modelUrl: string
      readonly configUrl: string
      readonly engineUrl: string
      /** eSpeak NG is loaded again after this many texts (it wears out). */
      readonly phonemizerRunsPerLoad: number
    }
  | {
      readonly id: number
      readonly type: 'speak'
      readonly text: string
      readonly speaker?: string
      readonly speed: number
    }

export type SpeechReply =
  | { readonly id: number; readonly type: 'progress'; readonly share: number }
  | { readonly id: number; readonly type: 'loaded' }
  | {
      readonly id: number
      readonly type: 'spoken'
      readonly samples: Float32Array
      readonly sampleRate: number
    }
  | { readonly id: number; readonly type: 'failed'; readonly error: string }
