/**
 * The checks of the voices, run by tools/voices.ts at each publication and in
 * the CI of each pull request:
 * - licences: the model card of each model, at the pinned revision, must
 *   still say the declared free licence and that the voice was trained from
 *   scratch (domain/licence.ts);
 * - files: each model is in the index of the voice repository at that
 *   revision, and each file downloaded has the MD5 digest the index gives;
 * - genders: each voice reads a sample sentence; its measured pitch must
 *   match the gender written in the registry (domain/pitch.ts).
 * Network and disk are given as functions, replaced in tests.
 */
import { createHash } from 'node:crypto'
import { checkVoiceModel, type LicenceFinding } from '../../domain/licence.ts'
import { genderFromPitch, harmonicity, medianPitch } from '../../domain/pitch.ts'
import type { VoiceCatalog, VoiceGender, VoiceModel } from '../../domain/voice.ts'
import { modelConfigFile, modelFile } from '../voiceFiles.ts'

export const INDEX_FILE = 'voices.json'

export interface Fetcher {
  text(url: string): Promise<string>
  bytes(url: string): Promise<Uint8Array>
}

/** The index of the voice repository: model id → files with their digest, readers. */
export type PiperIndex = Record<
  string,
  { files?: Record<string, { md5_digest?: string }>; speaker_id_map?: Record<string, number> }
>

const usedModels = (catalog: VoiceCatalog): VoiceModel[] =>
  catalog.models.filter((model) => catalog.voices.some((voice) => voice.model === model.id))

export async function checkLicences(
  catalog: VoiceCatalog,
  fetcher: Fetcher,
): Promise<LicenceFinding[]> {
  const findings: LicenceFinding[] = []
  for (const model of catalog.models) {
    const card = await fetcher.text(catalog.fileUrl(model.card))
    findings.push(...checkVoiceModel(model, card, catalog.policy))
  }
  return findings
}

export async function readIndex(catalog: VoiceCatalog, fetcher: Fetcher): Promise<PiperIndex> {
  return JSON.parse(await fetcher.text(catalog.fileUrl(INDEX_FILE))) as PiperIndex
}

/** Models and readers of the registry missing from the index (a wrong path or name). */
export function checkIndex(catalog: VoiceCatalog, index: PiperIndex): string[] {
  const problems: string[] = []
  for (const model of catalog.models) {
    const entry = index[model.id]
    if (!entry?.files?.[model.path] || !entry.files[`${model.path}.json`])
      problems.push(`Modèle ${model.id} : ${model.path} absent de l'index à cette révision.`)
  }
  for (const voice of catalog.voices) {
    const readers = index[voice.model]?.speaker_id_map ?? {}
    if (voice.speaker !== undefined && !(voice.speaker in readers))
      problems.push(
        `Voix ${voice.id} : lecteur « ${voice.speaker} » absent du modèle ${voice.model}.`,
      )
  }
  return problems
}

export const md5 = (bytes: Uint8Array) => createHash('md5').update(bytes).digest('hex')

export interface Disk {
  read(name: string): Promise<Uint8Array | undefined>
  write(name: string, bytes: Uint8Array): Promise<void>
}

/** Downloads the models used by a voice, kept when already there with the right digest. */
export async function fetchModels(
  catalog: VoiceCatalog,
  index: PiperIndex,
  fetcher: Fetcher,
  disk: Disk,
): Promise<string[]> {
  const problems: string[] = []
  for (const model of usedModels(catalog)) {
    for (const [path, name] of [
      [model.path, modelFile(model.id)],
      [`${model.path}.json`, modelConfigFile(model.id)],
    ] as const) {
      const expected = index[model.id]?.files?.[path]?.md5_digest
      if (!expected) {
        problems.push(`${path} : aucune empreinte dans l'index.`)
        continue
      }
      const kept = await disk.read(name)
      if (kept && md5(kept) === expected) continue
      const bytes = await fetcher.bytes(catalog.fileUrl(path))
      if (md5(bytes) !== expected) {
        problems.push(`${path} : empreinte ${md5(bytes)}, l'index dit ${expected}.`)
        continue
      }
      await disk.write(name, bytes)
    }
  }
  return problems
}

export interface Speaker {
  speak(
    text: string,
    speaker: string | undefined,
  ): Promise<{ samples: Float32Array; sampleRate: number }>
}

export interface PitchLine {
  readonly model: string
  readonly speaker: string | undefined
  /** The voice of the site measured, with its timbre; none for a reader of a survey. */
  readonly voice?: string
  readonly hertz: number | undefined
  /** How clear (high) or husky (low) the voice is, in decibels. */
  readonly clarity: number | undefined
  readonly measured: VoiceGender
  /** Gender written in the registry, for a voice of the site. */
  readonly declared?: VoiceGender
}

/**
 * Measures each voice of the registry as the visitor hears it (a timbre
 * below 1 lowers it), and with `survey` every reader of the models used.
 */
export async function measureVoices(
  catalog: VoiceCatalog,
  loadSpeaker: (model: VoiceModel) => Promise<Speaker & { readers: readonly string[] }>,
  survey: boolean,
): Promise<PitchLine[]> {
  const lines: PitchLine[] = []
  for (const model of usedModels(catalog)) {
    const speaker = await loadSpeaker(model)
    const measure = async (reader: string | undefined, timbre = 1) => {
      const { samples, sampleRate } = await speaker.speak(catalog.sample, reader)
      // Played `timbre` times slower: every frequency is `timbre` times lower.
      const heard = sampleRate * timbre
      const hertz = medianPitch(samples, heard, catalog.pitch)
      return {
        model: model.id,
        speaker: reader,
        hertz,
        clarity: harmonicity(samples, heard, catalog.pitch),
        measured: genderFromPitch(hertz, catalog.pitch),
      }
    }
    for (const voice of catalog.voices.filter((entry) => entry.model === model.id))
      lines.push({
        ...(await measure(voice.speaker, voice.timbre)),
        voice: voice.id,
        declared: voice.gender,
      })
    if (survey)
      for (const reader of speaker.readers.length > 0 ? speaker.readers : [undefined])
        lines.push(await measure(reader))
  }
  return lines
}

/** A voice whose measured gender is not the declared one; "autre" accepts any. */
export function pitchProblems(lines: readonly PitchLine[]): string[] {
  return lines
    .filter((line) => line.declared && line.declared !== 'autre' && line.declared !== line.measured)
    .map(
      (line) =>
        `Voix ${line.voice ?? line.model}/${line.speaker ?? '-'} : déclarée ${line.declared}, mesurée ${line.measured} (${Math.round(line.hertz ?? 0)} Hz).`,
    )
}
