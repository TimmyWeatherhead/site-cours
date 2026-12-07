/**
 * The prompt library written by the build (`prompts.json`): each group of
 * prompts.md with, for each prompt, its summary, the text the visitor copies,
 * its file in the course repository and its course page when it is also a
 * course. The « Prompts » page reads it alone.
 *
 * A prompt whose text holds a secret is never published (the rules of the
 * secrets are those of config/secret-patterns.json); neither is a missing
 * file. Each gives a warning in the build report.
 */
import { slugify } from '../../catalog/domain/slug.ts'
import type { PromptGroup } from '../domain/promptLibrary.ts'
import { lineCount, promptSummary, publishedPromptText } from '../domain/promptText.ts'

export const PROMPTS_DOCUMENT_FILE = 'prompts.json'
const SCHEMA_VERSION = 1

export interface PromptDocument {
  /** Unique in its group, e.g. `agent-prof`: the anchor of its card. */
  readonly id: string
  readonly title: string
  readonly summary: string | null
  /** Path of the file in the course repository. */
  readonly source: string
  /** Id of the course page that shows the same file, when it is a course. */
  readonly courseId: string | null
  /** The text to copy. */
  readonly text: string
  readonly lines: number
}

export interface PromptGroupDocument {
  readonly id: string
  readonly name: string
  readonly description: string | null
  readonly prompts: readonly PromptDocument[]
}

export interface PromptsDocument {
  readonly schemaVersion: number
  readonly groups: readonly PromptGroupDocument[]
}

export type PromptBuildWarningCode = 'secret-in-prompt' | 'missing-prompt-file'

export interface PromptsDocumentInput {
  readonly groups: readonly PromptGroup[]
  /** Text of a file of the content directory, undefined when it does not exist. */
  readonly readText: (path: string) => Promise<string | undefined>
  /** Id of the published course of a file, if it is one. */
  readonly courseIdOf: (path: string) => string | undefined
  /** Why a text holds a secret, one reason per secret found; none when it is clean. */
  readonly findSecrets: (text: string) => readonly string[]
}

export async function toPromptsDocument(input: PromptsDocumentInput): Promise<{
  document: PromptsDocument
  warnings: { code: PromptBuildWarningCode; line: number; detail: string }[]
}> {
  const warnings: { code: PromptBuildWarningCode; line: number; detail: string }[] = []
  const groups: PromptGroupDocument[] = []
  for (const group of input.groups) {
    const prompts: PromptDocument[] = []
    const used = new Set<string>()
    for (const link of group.prompts) {
      const file = await input.readText(link.path)
      if (file === undefined) {
        warnings.push({ code: 'missing-prompt-file', line: link.line, detail: link.path })
        continue
      }
      const secrets = input.findSecrets(file)
      if (secrets.length > 0) {
        for (const reason of secrets) {
          warnings.push({
            code: 'secret-in-prompt',
            line: link.line,
            detail: `${link.path} : ${reason}`,
          })
        }
        continue
      }
      const text = publishedPromptText(file, group.keepFrontMatter)
      prompts.push({
        id: uniqueId(slugify(link.title), used),
        title: link.title,
        summary: promptSummary(file),
        source: link.path,
        courseId: input.courseIdOf(link.path) ?? null,
        text,
        lines: lineCount(text),
      })
    }
    if (prompts.length > 0) {
      groups.push({ id: group.id, name: group.name, description: group.description, prompts })
    }
  }
  return { document: { schemaVersion: SCHEMA_VERSION, groups }, warnings }
}

function uniqueId(base: string, used: Set<string>): string {
  let id = base
  for (let rank = 2; used.has(id); rank += 1) id = `${base}-${rank}`
  used.add(id)
  return id
}
