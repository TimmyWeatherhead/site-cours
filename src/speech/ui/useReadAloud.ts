/**
 * The reading aloud of the course on screen, shared by the bar « $ écouter »
 * (ListenBar.vue), the floating player (ListenDock.vue) and the play buttons
 * of the boxes « Facile à lire » (easyReadButtons.ts): one reader for the
 * visit, the voices of config/voices.json, the words of
 * config/reading-aloud.json, the choice of the reader kept in the browser.
 * The sentence heard is lit up and kept at its height on the screen; a
 * scroll by hand pauses the reading (followReading.ts).
 */
import { computed, ref, shallowRef, watch } from 'vue'
import readingAloudJson from '../../../config/reading-aloud.json'
import voicesJson from '../../../config/voices.json'
import { createReadAloud, type HeardSentence, type ReadAloud } from '../application/readAloud.ts'
import {
  readListeningChoice,
  saveListeningChoice,
  type ListeningChoice,
} from '../application/listeningPreferences.ts'
import { readSpokenWords } from '../domain/spokenWords.ts'
import { readVoiceCatalog, type Voice } from '../domain/voice.ts'
import { createWebAudioOutput } from '../infrastructure/webAudioOutput.ts'
import { createWorkerSpeechEngine } from '../infrastructure/workerSpeechEngine.ts'
import { followDistance, lightUp, onManualScroll } from './followReading.ts'
import { EASY_READ, speakableBlocks, type SpeakableBlock } from './speakableBlocks.ts'
import { licenceText } from './voiceLabels.ts'

/** Class of the piece of the course being heard (speech.css). */
export const SPEAKING_CLASS = 'speaking'

const { catalog } = readVoiceCatalog(voicesJson)
const { words } = readSpokenWords(readingAloudJson)
const storage = typeof localStorage === 'undefined' ? undefined : localStorage

let reader: ReadAloud | undefined
const choice = ref<ListeningChoice | undefined>(
  storage ? readListeningChoice(storage, catalog.voices, catalog.speeds) : undefined,
)
const downloadShare = ref<number | undefined>(undefined)
const blocks = shallowRef<readonly SpeakableBlock[]>([])
/** The blocks of the box « Facile à lire » being read. */
let asideBlocks: readonly SpeakableBlock[] = []
let marked: HTMLElement | undefined
let lastSentence: HeardSentence | undefined
/** The last sentence of the course heard: lit up again when an aside ends. */
let lastCourseSentence: HeardSentence | undefined

const blockOf = (sentence: HeardSentence) =>
  (sentence.aside ? asideBlocks : blocks.value)[sentence.block]

/** The block heard gets its frame; -1: the reading stopped. */
function mark(index: number) {
  marked?.classList.remove(SPEAKING_CLASS)
  marked = undefined
  if (index < 0) {
    lightUp(undefined)
    lastSentence = undefined
    lastCourseSentence = undefined
  }
}

/** Lights up the sentence heard and brings it to its height on the screen. */
function follow(sentence: HeardSentence) {
  lastSentence = sentence
  if (!sentence.aside) lastCourseSentence = sentence
  const block = blockOf(sentence)
  if (!block) return
  if (marked !== block.element) {
    marked?.classList.remove(SPEAKING_CLASS)
    marked = block.element
    marked.classList.add(SPEAKING_CLASS)
  }
  const range = block.rangeOf(sentence.start, sentence.end)
  lightUp(range)
  const box = (range ?? block.element).getBoundingClientRect()
  const distance = followDistance(box.top, window.innerHeight, words.follow)
  if (distance === 0) return
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  window.scrollBy({ top: distance, behavior: reduced ? 'auto' : 'smooth' })
}

function sharedReader(): ReadAloud {
  if (reader) return reader
  reader = createReadAloud({
    engine: createWorkerSpeechEngine(
      import.meta.env.BASE_URL,
      catalog.revision,
      catalog.phonemizerRunsPerLoad,
    ),
    output: createWebAudioOutput(),
    maxSentenceLength: catalog.maxSentenceLength,
    sentencePause: words.pauses.sentence,
  })
  reader.onBlock(mark)
  reader.onSentence(follow)
  // Back from a box « Facile à lire »: the course sentence where it stopped is lit again.
  watch(reader.inAside, (aside) => {
    const sentence = lastCourseSentence
    if (aside || !sentence) return
    lastSentence = sentence
    lightUp(blockOf(sentence)?.rangeOf(sentence.start, sentence.end))
  })
  reader.onDownload((share) => (downloadShare.value = share))
  const shared = reader
  if (typeof window !== 'undefined')
    onManualScroll(words.follow, () => {
      if (shared.state.value.status === 'playing') shared.pause()
    })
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
      blocks.value = speakableBlocks(article, words, { leaveOut: EASY_READ })
      current.start(
        blocks.value.map(({ text, pause }) => ({ text, pause })),
        choice.value.voice,
        choice.value.speed,
        from,
      )
    },
    /** Reads a box « Facile à lire »; the course then goes on where it was. */
    listenAside(box: HTMLElement) {
      if (!choice.value) return
      downloadShare.value = undefined
      asideBlocks = speakableBlocks(box, words)
      current.aside(
        asideBlocks.map(({ text, pause }) => ({ text, pause })),
        choice.value.voice,
        choice.value.speed,
      )
    },
    inAside: current.inAside,
    choose(voice: Voice, speed: number) {
      choice.value = { voice, speed }
      if (storage) saveListeningChoice(storage, choice.value)
      current.change(voice, speed)
    },
    pause: () => current.pause(),
    /** Goes on, and brings the sentence back to its place if the page was scrolled. */
    resume() {
      current.resume()
      if (lastSentence) follow(lastSentence)
    },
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
      mark(-1)
    },
  }
}
