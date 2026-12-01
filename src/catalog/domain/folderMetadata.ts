/**
 * Metadata of a folder of the content directory, read from its `index.md`.
 *
 * Contract (documented field names, the only place where they live):
 *   nom: Modélisation UML     display name, instead of the one derived from the folder
 *   ordre: 2                  position among its siblings
 *   description: Texte court.
 * The root `index.md` may also declare `niveaux` (see levels.ts), read elsewhere.
 *
 * Every field is optional. Reading is tolerant: a wrong value or an unknown
 * field gives a warning and is ignored, the other fields are kept.
 */
import type { FrontMatterValue } from './frontMatter'

export interface FolderMetadata {
  readonly name?: string
  readonly order?: number
  readonly description?: string
}

export type FolderMetadataWarningCode = 'invalid-value' | 'unknown-field'

export interface FolderMetadataWarning {
  readonly code: FolderMetadataWarningCode
  /** Name of the field concerned. */
  readonly detail: string
}

const NAME = 'nom'
const ORDER = 'ordre'
const DESCRIPTION = 'description'
/** Fields of the root index.md read by other parts of the catalog. */
const ROOT_ONLY_FIELDS = ['niveaux']

export function readFolderMetadata(
  fields: ReadonlyMap<string, FrontMatterValue>,
  { isRoot = false }: { isRoot?: boolean } = {},
): { metadata: FolderMetadata; warnings: FolderMetadataWarning[] } {
  const warnings: FolderMetadataWarning[] = []
  const invalid = (field: string) => {
    warnings.push({ code: 'invalid-value', detail: field })
    return undefined
  }
  const text = (field: string): string | undefined => {
    const value = fields.get(field)
    if (value === undefined) return undefined
    return typeof value === 'object' ? invalid(field) : String(value)
  }

  const order = fields.get(ORDER)
  const metadata: FolderMetadata = {
    ...optional('name', text(NAME)),
    ...optional('order', order === undefined || typeof order === 'number' ? order : invalid(ORDER)),
    ...optional('description', text(DESCRIPTION)),
  }

  const known = [NAME, ORDER, DESCRIPTION, ...(isRoot ? ROOT_ONLY_FIELDS : [])]
  for (const field of fields.keys()) {
    if (!known.includes(field)) warnings.push({ code: 'unknown-field', detail: field })
  }
  return { metadata, warnings }
}

/** `{ key: value }` when the value is defined, `{}` otherwise (strict optional properties). */
function optional<K extends string, V>(key: K, value: V | undefined): { [P in K]?: V } {
  return value === undefined ? {} : ({ [key]: value } as { [P in K]?: V })
}
