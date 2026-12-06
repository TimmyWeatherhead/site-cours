// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { readVoiceCatalog } from '../../../domain/voice.ts'
import {
  checkIndex,
  checkLicences,
  fetchModels,
  md5,
  measureVoices,
  pitchProblems,
  type Disk,
  type Fetcher,
  type PiperIndex,
} from '../voiceTasks.ts'

const REVISION = 'a'.repeat(40)
const { catalog } = readVoiceCatalog({
  source: { revision: REVISION, files: 'https://h/{revision}/{path}' },
  policy: { allowed: ['CC-BY-4.0'], aliases: { 'CC-BY 4.0': 'CC-BY-4.0' } },
  pitch: { lowestHz: 60, highestHz: 400, maleBelowHz: 155, femaleAboveHz: 170 },
  sample: 'Bonjour.',
  speeds: [1],
  maxSentenceLength: 300,
  models: [{ id: 'm', path: 'fr/m.onnx', card: 'fr/CARD', licence: 'CC-BY-4.0', credit: 'MLS' }],
  voices: [
    { id: 'f', label: 'F', gender: 'femme', model: 'm', speaker: '1' },
    { id: 'h', label: 'H', gender: 'homme', model: 'm', speaker: '2' },
  ],
})

const MODEL = new Uint8Array([1, 2, 3])
const CONFIG = new Uint8Array([4])
const INDEX: PiperIndex = {
  m: {
    files: {
      'fr/m.onnx': { md5_digest: md5(MODEL) },
      'fr/m.onnx.json': { md5_digest: md5(CONFIG) },
    },
    speaker_id_map: { '1': 0, '2': 1, '3': 2 },
  },
}

function fakeFetcher(files: Record<string, string | Uint8Array>) {
  const asked: string[] = []
  const fetcher: Fetcher = {
    async text(url) {
      asked.push(url)
      const file = files[url]
      if (typeof file !== 'string') throw new Error(`404 ${url}`)
      return file
    },
    async bytes(url) {
      asked.push(url)
      const file = files[url]
      if (!(file instanceof Uint8Array)) throw new Error(`404 ${url}`)
      return file
    },
  }
  return { fetcher, asked }
}

function memoryDisk(start: Record<string, Uint8Array> = {}) {
  const files = { ...start }
  const disk: Disk = {
    read: async (name) => files[name],
    write: async (name, bytes) => void (files[name] = bytes),
  }
  return { disk, files }
}

describe('checkLicences', () => {
  it('reads the card of each model at the pinned revision', async () => {
    const card = '## Dataset\n* License: CC-BY 4.0\n## Training\nTrained from scratch\n'
    const { fetcher, asked } = fakeFetcher({ [`https://h/${REVISION}/fr/CARD`]: card })
    expect(await checkLicences(catalog, fetcher)).toEqual([])
    expect(asked).toEqual([`https://h/${REVISION}/fr/CARD`])
  })

  it('reports a card that changed', async () => {
    const card = '## Dataset\n* License: CC-BY 4.0\n## Training\nFinetuned from lessac\n'
    const { fetcher } = fakeFetcher({ [`https://h/${REVISION}/fr/CARD`]: card })
    expect((await checkLicences(catalog, fetcher)).map((finding) => finding.code)).toEqual([
      'voix-de-base',
    ])
  })
})

describe('checkIndex', () => {
  it('accepts models and readers present at the revision', () => {
    expect(checkIndex(catalog, INDEX)).toEqual([])
  })

  it('reports a missing model and a missing reader', () => {
    expect(checkIndex(catalog, { m: { files: {}, speaker_id_map: { '1': 0 } } })).toEqual([
      "Modèle m : fr/m.onnx absent de l'index à cette révision.",
      'Voix h : lecteur « 2 » absent du modèle m.',
    ])
  })
})

describe('fetchModels', () => {
  const files = {
    [`https://h/${REVISION}/fr/m.onnx`]: MODEL,
    [`https://h/${REVISION}/fr/m.onnx.json`]: CONFIG,
  }

  it('downloads the model and its configuration under the names served by the site', async () => {
    const { fetcher } = fakeFetcher(files)
    const { disk, files: written } = memoryDisk()
    expect(await fetchModels(catalog, INDEX, fetcher, disk)).toEqual([])
    expect(Object.keys(written)).toEqual(['m.onnx', 'm.onnx.json'])
  })

  it('keeps a file already there with the right digest', async () => {
    const { fetcher, asked } = fakeFetcher(files)
    const { disk } = memoryDisk({ 'm.onnx': MODEL, 'm.onnx.json': CONFIG })
    await fetchModels(catalog, INDEX, fetcher, disk)
    expect(asked).toEqual([])
  })

  it('refuses a file whose digest is not the one of the index', async () => {
    const { fetcher } = fakeFetcher({
      ...files,
      [`https://h/${REVISION}/fr/m.onnx`]: new Uint8Array([9]),
    })
    const { disk, files: written } = memoryDisk()
    const problems = await fetchModels(catalog, INDEX, fetcher, disk)
    expect(problems[0]).toContain('fr/m.onnx : empreinte')
    expect(written['m.onnx']).toBeUndefined()
  })
})

describe('measureVoices and pitchProblems', () => {
  const RATE = 16_000
  const tone = (hz: number) =>
    Float32Array.from({ length: RATE }, (_, i) => Math.sin((2 * Math.PI * hz * i) / RATE))
  const pitches: Record<string, number> = { '1': 220, '2': 220, '3': 110 }
  const loadSpeaker = async () => ({
    readers: ['1', '2', '3'],
    speak: async (_text: string, reader: string | undefined) => ({
      samples: tone(pitches[reader ?? ''] ?? 0),
      sampleRate: RATE,
    }),
  })

  it('reports a voice declared as a man that sounds like a woman', async () => {
    const lines = await measureVoices(catalog, loadSpeaker, false)
    expect(lines.map((line) => [line.voice, line.speaker, line.measured, line.declared])).toEqual([
      ['f', '1', 'femme', 'femme'],
      ['h', '2', 'femme', 'homme'],
    ])
    expect(pitchProblems(lines)).toHaveLength(1)
    expect(pitchProblems(lines)[0]).toContain('déclarée homme, mesurée femme')
  })

  it('measures a voice with its timbre, as the visitor hears it', async () => {
    const deep = {
      ...catalog,
      voices: [
        {
          id: 'grave',
          label: 'G',
          gender: 'homme' as const,
          model: 'm',
          speaker: '3',
          timbre: 0.8,
        },
      ],
    }
    const [line] = await measureVoices(deep, loadSpeaker, false)
    expect(line?.hertz).toBeCloseTo(88, -1)
    expect(line?.clarity).toBeGreaterThan(0)
  })

  it('measures every reader of a model for a survey, after the voices of the site', async () => {
    const lines = await measureVoices(catalog, loadSpeaker, true)
    expect(
      lines.filter((line) => !line.voice).map((line) => [line.speaker, line.measured]),
    ).toEqual([
      ['1', 'femme'],
      ['2', 'femme'],
      ['3', 'homme'],
    ])
  })
})
