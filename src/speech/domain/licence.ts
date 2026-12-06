/**
 * Whether a voice may be used by the site: its licence must be free, the
 * one declared in the registry (config/voices.json), and the whole voice must
 * come from data under that licence. A voice "fine-tuned" from another one
 * keeps something of the other one, whose licence is not proven by the card:
 * it is refused. Facts are read in the model card published with each Piper
 * voice; nothing is guessed, an unknown wording is refused.
 */

export interface LicencePolicy {
  /** SPDX identifiers of the licences the site accepts for a voice. */
  readonly allowed: readonly string[]
  /** Wordings found in model cards, with their SPDX identifier. */
  readonly aliases: Readonly<Record<string, string>>
}

export type Training =
  { readonly kind: 'scratch' } | { readonly kind: 'finetuned'; readonly from: string }

export interface ModelCardFacts {
  readonly licence?: string
  readonly datasetUrl?: string
  readonly training?: Training
}

export type LicenceFindingCode =
  | 'licence-absente'
  | 'licence-inconnue'
  | 'licence-non-libre'
  | 'licence-changee'
  | 'voix-de-base'
  | 'entrainement-inconnu'

export interface LicenceFinding {
  readonly code: LicenceFindingCode
  /** In French: shown in the logs of the publication. */
  readonly message: string
}

export interface CheckedModel {
  readonly id: string
  /** SPDX identifier declared in the registry. */
  readonly licence: string
}

const LICENCE_LINE = /^\s*\*\s*License:\s*(.+?)\s*$/im
const URL_LINE = /^\s*\*\s*URL:\s*(\S+)\s*$/im
const TRAINING_SECTION = /^##\s*Training\s*$([\s\S]*?)(?=^##\s|(?![\s\S]))/im
const FROM_SCRATCH = /trained from scratch/i
const FINETUNED = /fine-?tuned\b(?:\s+for\s+.+?)?\s+from\s+(?:the\s+)?(.+?)\.?\s*$/im

export function readModelCard(text: string): ModelCardFacts {
  const licence = LICENCE_LINE.exec(text)?.[1]
  const datasetUrl = URL_LINE.exec(text)?.[1]
  const trainingText = TRAINING_SECTION.exec(text)?.[1] ?? ''
  const finetuned = FINETUNED.exec(trainingText)?.[1]
  const training: Training | undefined = finetuned
    ? { kind: 'finetuned', from: finetuned }
    : FROM_SCRATCH.test(trainingText)
      ? { kind: 'scratch' }
      : undefined
  return {
    ...(licence ? { licence } : {}),
    ...(datasetUrl ? { datasetUrl } : {}),
    ...(training ? { training } : {}),
  }
}

/** Creative Commons addresses: /licenses/<kind>/<version>/ and /publicdomain/zero/1.0/. */
const CC_ADDRESS =
  /creativecommons\.org\/(?:licenses\/([a-z-]+)\/(\d\.\d)|publicdomain\/zero\/(1\.0))/i

const simplified = (text: string) => text.trim().replace(/\s+/g, ' ').toLowerCase()

/** The SPDX identifier of a wording, or undefined when it cannot be read for sure. */
export function normalizeLicence(wording: string, policy: LicencePolicy): string | undefined {
  const wanted = simplified(wording)
  for (const [alias, spdx] of Object.entries(policy.aliases))
    if (simplified(alias) === wanted) return spdx
  const known = new Set([...policy.allowed, ...Object.values(policy.aliases)])
  for (const spdx of known) if (simplified(spdx) === wanted) return spdx
  const address = CC_ADDRESS.exec(wording)
  if (address?.[3]) return `CC0-${address[3]}`
  if (address?.[1] && address[2]) return `CC-${address[1].toUpperCase()}-${address[2]}`
  return undefined
}

export function checkVoiceModel(
  model: CheckedModel,
  cardText: string,
  policy: LicencePolicy,
): LicenceFinding[] {
  const facts = readModelCard(cardText)
  const findings: LicenceFinding[] = []
  const name = `Voix ${model.id}`
  if (!facts.licence) {
    findings.push({
      code: 'licence-absente',
      message: `${name} : la fiche ne donne aucune licence.`,
    })
  } else {
    const spdx = normalizeLicence(facts.licence, policy)
    if (!spdx)
      findings.push({
        code: 'licence-inconnue',
        message: `${name} : licence « ${facts.licence} » illisible, à vérifier à la main.`,
      })
    else if (!policy.allowed.includes(spdx))
      findings.push({
        code: 'licence-non-libre',
        message: `${name} : licence ${spdx}, absente des licences libres acceptées.`,
      })
    else if (spdx !== model.licence)
      findings.push({
        code: 'licence-changee',
        message: `${name} : la fiche dit ${spdx}, le registre dit ${model.licence}.`,
      })
  }
  if (facts.training?.kind === 'finetuned')
    findings.push({
      code: 'voix-de-base',
      message: `${name} : affinée à partir de « ${facts.training.from} », dont la licence n'est pas prouvée.`,
    })
  else if (!facts.training)
    findings.push({
      code: 'entrainement-inconnu',
      message: `${name} : la fiche ne dit pas si la voix a été entraînée de zéro.`,
    })
  return findings
}
