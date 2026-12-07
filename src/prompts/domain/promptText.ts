/**
 * The text of a prompt as the visitor copies it, and its summary for its card.
 *
 * A course page that is also a prompt (« Prompt de rédaction des cours de
 * maths ») has a front matter for the site only: it is dropped. An agent of
 * Claude Code needs its front matter (name, description, model, tools): its
 * group keeps it.
 */
import { readFrontMatter } from '../../catalog/domain/frontMatter.ts'
import { SUMMARY_FIELDS } from './promptRules.ts'

const LEADING_BLANK_LINES = /^(?:[ \t]*\n)+/

export function publishedPromptText(file: string, keepFrontMatter: boolean): string {
  const text = file.replace(/\r\n?/g, '\n')
  if (keepFrontMatter) return text
  return readFrontMatter(text).body.replace(LEADING_BLANK_LINES, '')
}

/** Number of lines of a text, its last line break not counted. */
export function lineCount(text: string): number {
  return text.replace(/\n$/, '').split('\n').length
}

/** The `resume` or `description` of the front matter, else the first paragraph after the title. */
export function promptSummary(file: string): string | null {
  const { fields, body } = readFrontMatter(file)
  for (const field of SUMMARY_FIELDS) {
    const value = fields.get(field)
    if (typeof value === 'string' && value.trim() !== '') return unquoted(value.trim())
  }
  const paragraph = body
    .replace(/\r\n?/g, '\n')
    .split(/\n[ \t]*\n/)
    .map((block) => block.trim())
    .find((block) => block !== '' && !/^(?:#|>|---|```|[-*] |\|)/.test(block))
  return paragraph === undefined ? null : plainText(paragraph)
}

function unquoted(value: string): string {
  return value.replace(/^(["'])(.*)\1$/s, '$2')
}

/** Markdown of a paragraph as plain text on one line: no emphasis, links kept as their text. */
function plainText(markdown: string): string {
  return markdown
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/(\*\*|__|\*|_|`)(.+?)\1/g, '$2')
    .replace(/\s+/g, ' ')
    .trim()
}
