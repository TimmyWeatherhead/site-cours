/**
 * The registry of the voices of the site (config/voices.json, reserved to the
 * admin): where the voice models come from (one pinned revision of the Piper
 * voices, so that a file cannot change under the same name), the licences
 * accepted, each model with its declared licence and credit, and the voices
 * shown to the reader (a model, and for a model of several readers, which
 * one). A model refused after checking is listed under "excluded", with why.
 * A wrong entry is reported, never guessed: the publication then fails.
 */
import type { LicencePolicy } from './licence.ts'
import type { PitchBands } from './pitch.ts'

export const VOICE_GENDERS = ['femme', 'homme', 'autre'] as const
export type VoiceGender = (typeof VOICE_GENDERS)[number]

export interface VoiceModel {
  readonly id: string
  /** Path of the .onnx file in the voice repository (its .onnx.json is beside it). */
  readonly path: string
  /** Path of the model card in the voice repository. */
  readonly card: string
  /** SPDX identifier, checked against the model card at each publication. */
  readonly licence: string
  /** Who to credit, shown in the player and the legal notice. */
  readonly credit: string
}

export interface Voice {
  readonly id: string
  readonly label: string
  readonly gender: VoiceGender
  readonly model: string
  /** Name of the reader in a model of several readers. */
  readonly speaker?: string
  /**
   * Below 1, a deeper voice: computed faster and played slower by this
   * factor, it keeps its pace but its pitch and its resonances go down.
   */
  readonly timbre?: number
}

export interface ExcludedModel {
  readonly model: string
  readonly reason: string
}

/** A piece of the speech engine, credited in the legal notice. */
export interface EnginePart {
  readonly name: string
  readonly licence: string
  readonly url: string
}

export interface VoiceCatalog {
  readonly revision: string
  readonly policy: LicencePolicy
  readonly pitch: PitchBands
  /** Sentence read by each voice to measure its pitch. */
  readonly sample: string
  /** Paces offered to the reader, 1 being the natural pace of the voice. */
  readonly speeds: readonly number[]
  /** Longest piece of text given to the voice at once, in characters. */
  readonly maxSentenceLength: number
  /** eSpeak NG wears out (about a hundred texts): it is loaded again after this many. */
  readonly phonemizerRunsPerLoad: number
  readonly models: readonly VoiceModel[]
  readonly voices: readonly Voice[]
  readonly excluded: readonly ExcludedModel[]
  readonly engine: readonly EnginePart[]
  /** Address of a file of the voice repository, at the pinned revision. */
  fileUrl(path: string): string
}

export interface VoiceCatalogReading {
  readonly catalog: VoiceCatalog
  /** In French; empty when the registry is valid. */
  readonly problems: readonly string[]
}

const FULL_COMMIT = /^[0-9a-f]{40}$/
/** Beyond these, a voice sounds like a cartoon (too high) or a slowed tape (too low). */
const MIN_TIMBRE = 0.7
const MAX_TIMBRE = 1.3
type Fields = Record<string, unknown>

const isFields = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const text = (value: unknown): string => (typeof value === 'string' ? value : '')
const list = (value: unknown): Fields[] => (Array.isArray(value) ? value.filter(isFields) : [])
const number = (value: unknown): number => (typeof value === 'number' ? value : Number.NaN)

export function readVoiceCatalog(json: unknown): VoiceCatalogReading {
  const problems: string[] = []
  const root = isFields(json) ? json : {}
  const source = isFields(root.source) ? root.source : {}
  const revision = text(source.revision)
  const filesTemplate = text(source.files)
  if (!FULL_COMMIT.test(revision))
    problems.push(
      `source.revision : « ${revision} » n'est pas une révision complète (40 caractères hexadécimaux).`,
    )
  if (!filesTemplate.includes('{revision}') || !filesTemplate.includes('{path}'))
    problems.push("source.files : il faut {revision} et {path} dans l'adresse des fichiers.")

  const rawPolicy = isFields(root.policy) ? root.policy : {}
  const allowed = Array.isArray(rawPolicy.allowed)
    ? rawPolicy.allowed.map(text).filter(Boolean)
    : []
  const aliases = Object.fromEntries(
    Object.entries(isFields(rawPolicy.aliases) ? rawPolicy.aliases : {}).map(([key, value]) => [
      key,
      text(value),
    ]),
  )
  if (allowed.length === 0) problems.push('policy.allowed : aucune licence acceptée.')

  const rawPitch = isFields(root.pitch) ? root.pitch : {}
  const pitch: PitchBands = {
    lowestHz: number(rawPitch.lowestHz),
    highestHz: number(rawPitch.highestHz),
    maleBelowHz: number(rawPitch.maleBelowHz),
    femaleAboveHz: number(rawPitch.femaleAboveHz),
  }
  if (
    !(pitch.lowestHz > 0 && pitch.lowestHz < pitch.maleBelowHz) ||
    !(pitch.maleBelowHz <= pitch.femaleAboveHz && pitch.femaleAboveHz < pitch.highestHz)
  )
    problems.push('pitch : il faut lowestHz < maleBelowHz ≤ femaleAboveHz < highestHz.')
  const sample = text(root.sample)
  if (!sample) problems.push('sample : aucune phrase pour mesurer la hauteur des voix.')
  const speeds = Array.isArray(root.speeds) ? root.speeds.map(number) : []
  if (!speeds.includes(1) || speeds.some((speed) => !(speed > 0)))
    problems.push('speeds : des vitesses positives, dont 1 (la vitesse naturelle).')
  const maxSentenceLength = number(root.maxSentenceLength)
  if (!(maxSentenceLength > 0))
    problems.push('maxSentenceLength : un nombre de caractères positif.')
  const phonemizerRunsPerLoad = number(root.phonemizerRunsPerLoad)
  if (!(Number.isInteger(phonemizerRunsPerLoad) && phonemizerRunsPerLoad > 0))
    problems.push('phonemizerRunsPerLoad : un nombre entier de textes, positif.')

  const excluded: ExcludedModel[] = list(root.excluded).map((entry) => ({
    model: text(entry.model),
    reason: text(entry.reason),
  }))
  const models: VoiceModel[] = list(root.models).map((entry) => ({
    id: text(entry.id),
    path: text(entry.path),
    card: text(entry.card),
    licence: text(entry.licence),
    credit: text(entry.credit),
  }))
  for (const model of models) {
    if (!model.id || !model.path.endsWith('.onnx') || !model.card || !model.credit)
      problems.push(`models : « ${model.id} » doit avoir id, path (.onnx), card et credit.`)
    if (!allowed.includes(model.licence))
      problems.push(
        `models : « ${model.id} » déclare ${model.licence || 'aucune licence'}, hors des licences acceptées.`,
      )
    if (excluded.some((entry) => entry.model === model.id))
      problems.push(`models : « ${model.id} » est aussi dans la liste des modèles exclus.`)
  }

  const voices: Voice[] = list(root.voices).map((entry) => ({
    id: text(entry.id),
    label: text(entry.label),
    gender: text(entry.gender) as VoiceGender,
    model: text(entry.model),
    ...(typeof entry.speaker === 'string' ? { speaker: entry.speaker } : {}),
    ...(entry.timbre === undefined ? {} : { timbre: number(entry.timbre) }),
  }))
  const seen = new Set<string>()
  for (const voice of voices) {
    if (!voice.id || !voice.label) problems.push('voices : chaque voix a un id et un label.')
    if (seen.has(voice.id)) problems.push(`voices : l'id « ${voice.id} » est donné deux fois.`)
    seen.add(voice.id)
    if (!VOICE_GENDERS.includes(voice.gender))
      problems.push(
        `voices : « ${voice.id} » a le genre « ${voice.gender} », attendu ${VOICE_GENDERS.join(', ')}.`,
      )
    if (voice.timbre !== undefined && !(voice.timbre >= MIN_TIMBRE && voice.timbre <= MAX_TIMBRE))
      problems.push(
        `voices : « ${voice.id} » a le timbre ${voice.timbre}, attendu entre ${MIN_TIMBRE} et ${MAX_TIMBRE}.`,
      )
    if (!models.some((model) => model.id === voice.model))
      problems.push(
        `voices : « ${voice.id} » utilise le modèle « ${voice.model} », absent de models.`,
      )
  }
  if (voices.length === 0) problems.push('voices : aucune voix.')

  const engine: EnginePart[] = list(root.engine).map((entry) => ({
    name: text(entry.name),
    licence: text(entry.licence),
    url: text(entry.url),
  }))
  if (
    engine.length === 0 ||
    engine.some((part) => !part.name || !part.licence || !part.url.startsWith('https://'))
  )
    problems.push('engine : chaque partie du moteur a un nom, une licence et une adresse https.')

  return {
    catalog: {
      revision,
      policy: { allowed, aliases },
      pitch,
      sample,
      speeds,
      maxSentenceLength,
      phonemizerRunsPerLoad,
      models,
      voices,
      excluded,
      engine,
      fileUrl: (path) => filesTemplate.replace('{revision}', revision).replace('{path}', path),
    },
    problems: [...new Set(problems)],
  }
}

export interface VoiceGroup {
  readonly gender: VoiceGender
  readonly voices: readonly Voice[]
}

/** Women, men, then the other voices; a group without voice is left out. */
export function voicesByGender(voices: readonly Voice[]): VoiceGroup[] {
  return VOICE_GENDERS.map((gender) => ({
    gender,
    voices: voices.filter((voice) => voice.gender === gender),
  })).filter((group) => group.voices.length > 0)
}
