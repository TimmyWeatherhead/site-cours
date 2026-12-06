/**
 * Checks and fetches the voices of the reading aloud (config/voices.json).
 *
 *   node tools/voices.ts check                     licences and index (no model downloaded)
 *   node tools/voices.ts fetch <folder>            downloads the models used, MD5 checked
 *   node tools/voices.ts pitch <folder> [--survey] measures the voices (models in <folder>)
 *
 * Run by ci.yml on each pull request and by deploy.yml before each
 * publication (fetch into dist/voix). Any problem stops with exit code 1:
 * the site online stays as it was, and the message says what to fix.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import { readVoiceCatalog, type VoiceModel } from '../src/speech/domain/voice.ts'
import { loadNodeVoice } from '../src/speech/infrastructure/build/nodeSpeech.ts'
import {
  checkIndex,
  checkLicences,
  fetchModels,
  measureVoices,
  pitchProblems,
  readIndex,
  type Disk,
  type Fetcher,
} from '../src/speech/infrastructure/build/voiceTasks.ts'
import { modelConfigFile, modelFile } from '../src/speech/infrastructure/voiceFiles.ts'

const REGISTRY = 'config/voices.json'
const [command, folder] = process.argv.slice(2).filter((option) => !option.startsWith('--'))
const survey = process.argv.includes('--survey')

const fail = (problems: readonly string[]) => {
  for (const problem of problems) console.error(`✗ ${problem}`)
  process.exit(1)
}

const { catalog, problems } = readVoiceCatalog(JSON.parse(await readFile(REGISTRY, 'utf8')))
if (problems.length > 0) fail(problems.map((problem) => `${REGISTRY} : ${problem}`))

const fetcher: Fetcher = {
  async text(url) {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${url} : ${response.status}`)
    return response.text()
  },
  async bytes(url) {
    const response = await fetch(url)
    if (!response.ok) throw new Error(`${url} : ${response.status}`)
    return new Uint8Array(await response.arrayBuffer())
  },
}

if (command === 'check') {
  const findings = await checkLicences(catalog, fetcher)
  const index = await readIndex(catalog, fetcher)
  const all = [...findings.map((finding) => finding.message), ...checkIndex(catalog, index)]
  if (all.length > 0) fail(all)
  for (const model of catalog.models)
    console.log(`✓ ${model.id} : ${model.licence}, entraînée de zéro`)
  console.log(`✓ ${catalog.voices.length} voix, révision ${catalog.revision}`)
} else if (command === 'fetch' && folder) {
  const target = resolve(folder)
  await mkdir(target, { recursive: true })
  const disk: Disk = {
    read: (name) =>
      readFile(join(target, name)).then(
        (bytes) => new Uint8Array(bytes),
        () => undefined,
      ),
    write: (name, bytes) => writeFile(join(target, name), bytes),
  }
  const index = await readIndex(catalog, fetcher)
  const all = [...checkIndex(catalog, index), ...(await fetchModels(catalog, index, fetcher, disk))]
  if (all.length > 0) fail(all)
  console.log(`✓ modèles des voix dans ${folder}, empreintes vérifiées`)
} else if (command === 'pitch' && folder) {
  const loadSpeaker = async (model: VoiceModel) => {
    const configJson: unknown = JSON.parse(
      await readFile(join(folder, modelConfigFile(model.id)), 'utf8'),
    )
    const voice = await loadNodeVoice(
      await readFile(join(folder, modelFile(model.id))),
      configJson,
      catalog.phonemizerRunsPerLoad,
    )
    const readers = Object.keys((configJson as { speaker_id_map?: object }).speaker_id_map ?? {})
    return {
      readers,
      speak: (text: string, speaker: string | undefined) =>
        voice.speak(text, { speed: 1, ...(speaker ? { speaker } : {}) }),
    }
  }
  const lines = await measureVoices(catalog, loadSpeaker, survey)
  console.log('voix\tlecteur\thauteur (Hz)\tnetteté (dB)\tmesuré\tdéclaré')
  for (const line of lines)
    console.log(
      [
        line.voice ?? line.model,
        line.speaker ?? '-',
        Math.round(line.hertz ?? 0),
        (line.clarity ?? 0).toFixed(1),
        line.measured,
        line.declared ?? '',
      ].join('\t'),
    )
  const all = pitchProblems(lines)
  if (all.length > 0) fail(all)
} else {
  fail(['Utilisation : node tools/voices.ts check | fetch <dossier> | pitch <dossier> [--survey]'])
}
