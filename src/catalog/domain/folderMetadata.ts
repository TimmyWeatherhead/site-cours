/**
 * Metadata of a folder of the content directory, read from its `index.md`.
 *
 * Contract (documented field names, the only place where they live):
 *   nom: Modélisation UML     display name, instead of the one derived from the folder
 *   ordre: 2                  position among its siblings
 *   description: Texte court.
 * The root `index.md` may also declare `niveaux` (see levels.ts), `auteur` and
 * `licence` (see credits.ts), read elsewhere.
 *
 * Every field is optional. Reading is tolerant: a wrong value or an unknown
 * field gives a warning and is ignored, the other fields are kept.
 */
import { GRADES_FIELD } from '../../reading/domain/readingRules.ts'
import { CREDIT_FIELDS } from './credits.ts'
import type { FrontMatterValue } from './frontMatter.ts'
import { optional } from './optional.ts'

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
const ROOT_ONLY_FIELDS: readonly string[] = ['niveaux', GRADES_FIELD, ...CREDIT_FIELDS]
/** Every field of the front matter of an index.md that the site reads (root included). */
export const FOLDER_FIELDS: readonly string[] = [NAME, ORDER, DESCRIPTION, ...ROOT_ONLY_FIELDS]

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
