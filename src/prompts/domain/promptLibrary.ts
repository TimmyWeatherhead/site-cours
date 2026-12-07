/**
 * The prompt library (page « Prompts »): every prompt that built the site and
 * its courses, in groups, so that a visitor reads, copies and reuses them.
 *
 * Format of `prompts.md` (a `##` title per group, then one line per key):
 *   ## Agents IA
 *   - description : Les agents spécialisés de Claude Code.
 *   - en-tête : garder
 *   - prompt : [Agent prof](.claude/agents/prof.md)
 * Text before the first `##` is free. Reading is tolerant: a wrong line gives
 * a warning on its line and is skipped; a group without prompt is skipped.
 * The file paths are returned as written; the build reads them.
 */
import { slugify } from '../../catalog/domain/slug.ts'
import { FRONT_MATTER_VALUES, PROMPT_KEYS } from './promptRules.ts'

export interface PromptLink {
  readonly title: string
  /** Path of the file from the root of the content directory, as written. */
  readonly path: string
  /** 1-based line of the link in prompts.md. */
  readonly line: number
}

export interface PromptGroup {
  /** Slug of the name, e.g. `agents-ia`. */
  readonly id: string
  readonly name: string
  readonly description: string | null
  /** Whether the files are copied with their front matter (agents of Claude Code). */
  readonly keepFrontMatter: boolean
  readonly prompts: readonly PromptLink[]
}

export type PromptLibraryWarningCode =
  'unknown-prompt-key' | 'invalid-prompt-line' | 'invalid-prompt-link' | 'empty-prompt-group'

export interface PromptLibraryWarning {
  readonly code: PromptLibraryWarningCode
  readonly line: number
  readonly detail: string
}

const GROUP_TITLE = /^##[ \t]+(.+?)[ \t]*$/
const KEY_LINE = /^[-*][ \t]+([^:]+?)[ \t]*:[ \t]*(.+?)[ \t]*$/
const LIST_LINE = /^[-*][ \t]/
const MARKDOWN_LINK = /^\[([^\]]+)\]\(([^)\s]+)\)$/

type Key = keyof typeof PROMPT_KEYS

/** A word compared without accents or case (« En-tete » = « en-tête »). */
function plain(word: string): string {
  return word
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
}

const KEY_BY_WORD = new Map(
  (Object.entries(PROMPT_KEYS) as [Key, string][]).map(([key, word]) => [plain(word), key]),
)

export function readPromptLibrary(text: string): {
  groups: PromptGroup[]
  warnings: PromptLibraryWarning[]
} {
  const groups: PromptGroup[] = []
  const warnings: PromptLibraryWarning[] = []
  let current: {
    name: string
    line: number
    description: string | null
    keep: boolean
    prompts: PromptLink[]
  } | null = null

  const close = () => {
    if (current === null) return
    if (current.prompts.length === 0) {
      warnings.push({ code: 'empty-prompt-group', line: current.line, detail: current.name })
      return
    }
    groups.push({
      id: slugify(current.name),
      name: current.name,
      description: current.description,
      keepFrontMatter: current.keep,
      prompts: current.prompts,
    })
  }

  text
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .forEach((raw, index) => {
      const line = index + 1
      const title = GROUP_TITLE.exec(raw)
      if (title) {
        close()
        current = { name: title[1] ?? '', line, description: null, keep: false, prompts: [] }
        return
      }
      if (current === null || raw.trim() === '') return
      const keyed = KEY_LINE.exec(raw)
      if (!keyed) {
        if (LIST_LINE.test(raw)) warnings.push({ code: 'invalid-prompt-line', line, detail: raw })
        return
      }
      const word = keyed[1] ?? ''
      const value = keyed[2] ?? ''
      const key = KEY_BY_WORD.get(plain(word))
      if (key === undefined) {
        warnings.push({ code: 'unknown-prompt-key', line, detail: word })
      } else if (key === 'description') {
        current.description = value
      } else if (key === 'frontMatter') {
        current.keep = plain(value) === plain(FRONT_MATTER_VALUES.keep)
      } else {
        const link = MARKDOWN_LINK.exec(value)
        if (link === null) warnings.push({ code: 'invalid-prompt-link', line, detail: value })
        else current.prompts.push({ title: link[1] ?? '', path: link[2] ?? '', line })
      }
    })
  close()
  return { groups, warnings }
}
