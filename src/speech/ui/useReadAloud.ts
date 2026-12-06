/**
 * The reading aloud of the course on screen, shared by the bar « $ écouter »
 * (ListenBar.vue) and the floating player (ListenDock.vue): one reader for
 * the visit, the voices of config/voices.json, the choice of the reader kept
 * in the browser, and the piece heard marked on the page.
 */
import { computed, ref, shallowRef } from 'vue'
import voicesJson from '../../../config/voices.json'
import { createReadAloud, type ReadAloud } from '../application/readAloud.ts'
import {
  readListeningChoice,
  saveListeningChoice,
  type ListeningChoice,
} from '../application/listeningPreferences.ts'
import { readVoiceCatalog, type Voice } from '../domain/voice.ts'
import { createWebAudioOutput } from '../infrastructure/webAudioOutput.ts'
import { createWorkerSpeechEngine } from '../infrastructure/workerSpeechEngine.ts'
import { speakableBlocks, type SpeakableBlock } from './speakableBlocks.ts'
import { licenceText } from './voiceLabels.ts'

/** Class of the piece of the course being heard (speech.css). */
export const SPEAKING_CLASS = 'speaking'

const { catalog } = readVoiceCatalog(voicesJson)
const storage = typeof localStorage === 'undefined' ? undefined : localStorage

let reader: ReadAloud | undefined
const choice = ref<ListeningChoice | undefined>(
  storage ? readListeningChoice(storage, catalog.voices, catalog.speeds) : undefined,
)
const downloadShare = ref<number | undefined>(undefined)
const blocks = shallowRef<readonly SpeakableBlock[]>([])
let marked: HTMLElement | undefined

function mark(index: number) {
  marked?.classList.remove(SPEAKING_CLASS)
  marked = blocks.value[index]?.element
  if (!marked) return
  marked.classList.add(SPEAKING_CLASS)
  const box = marked.getBoundingClientRect()
  if (box.top < 0 || box.bottom > window.innerHeight) {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    marked.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' })
  }
}

function sharedReader(): ReadAloud {
  if (reader) return reader
  reader = createReadAloud({
    engine: createWorkerSpeechEngine(import.meta.env.BASE_URL, catalog.revision),
    output: createWebAudioOutput(),
    maxSentenceLength: catalog.maxSentenceLength,
  })
  reader.onBlock(mark)
  reader.onDownload((share) => (downloadShare.value = share))
  return reader
}

export function useReadAloud() {
  const current = sharedReader()
  const modelOf = (voice: Voice) => catalog.models.find((entry) => entry.id === voice.model)
  /** « CC BY 4.0 », shown beside the voice. */
  const licence = (voice: Voice) => {
    const model = modelOf(voice)
    return model ? licenceText(model.licence) : ''
  }
  /** Who to credit for the voice, as its licence asks. */
  const credit = (voice: Voice) => modelOf(voice)?.credit ?? ''
  return {
    catalog,
    state: current.state,
    loading: current.loading,
    failed: current.failed,
    downloadShare,
    choice: computed(() => choice.value),
    licence,
    credit,
    /** Reads the course from its first piece, or from the piece clicked. */
    listen(article: HTMLElement, from = 0) {
      if (!choice.value) return
      downloadShare.value = undefined
      blocks.value = speakableBlocks(article, catalog.math)
      current.start(
        blocks.value.map((block) => block.text),
        choice.value.voice,
        choice.value.speed,
        from,
      )
    },
    choose(voice: Voice, speed: number) {
      choice.value = { voice, speed }
      if (storage) saveListeningChoice(storage, choice.value)
      current.change(voice, speed)
    },
    pause: () => current.pause(),
    resume: () => current.resume(),
    next: () => current.next(),
    previous: () => current.previous(),
    seek: (index: number) => current.seek(index),
    /** The heading the piece belongs to, shown while the bar is dragged. */
    sectionAt(index: number): string {
      for (let block = Math.min(index, blocks.value.length - 1); block >= 0; block--) {
        const piece = blocks.value[block]
        if (piece && /^h[1-6]$/.test(piece.element.localName)) return piece.text
      }
      return ''
    },
    stop() {
      current.stop()
      marked?.classList.remove(SPEAKING_CLASS)
      marked = undefined
    },
  }
}
