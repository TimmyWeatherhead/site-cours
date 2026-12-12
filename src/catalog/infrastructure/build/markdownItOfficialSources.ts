/**
 * Links the official texts of a course: in the « > **Programme officiel** ·
 * … » line, a small link icon follows each citation known by the registry
 * and opens the official text in a new tab. The icon is written at build
 * time, so the link works without JavaScript and in the pre-built pages.
 *
 * A « Programme officiel » line that cites no known text gets a warning,
 * since its reader would have no link.
 */
import type { MarkdownIt, Token } from 'markdown-it'
import type { RenderWarning } from '../../application/ports/markdownRenderer.ts'
import { findCitations, type OfficialSource } from '../../../sources/domain/officialSources.ts'
import {
  NEW_TAB_NOTE,
  OPEN_TEXT_LABEL,
  PROGRAMME_LABEL,
} from '../../../sources/domain/officialSourceRules.ts'

const LINK_CLASS = 'official-source-link'
/** The chain link icon, drawn like the link of the glossary's standards. */
const ICON =
  '<svg aria-hidden="true" viewBox="0 0 24 24">' +
  '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/>' +
  '<path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>' +
  '</svg>'

export function linkOfficialSources(
  md: MarkdownIt,
  tokens: Token[],
  sources: readonly OfficialSource[],
  firstLine: number,
): RenderWarning[] {
  const warnings: RenderWarning[] = []
  let quoteDepth = 0
  for (const token of tokens) {
    if (token.type === 'blockquote_open') quoteDepth += 1
    if (token.type === 'blockquote_close') quoteDepth -= 1
    if (quoteDepth === 0 || token.type !== 'inline' || !isProgrammeLine(token)) continue

    const children = token.children ?? []
    let linked = 0
    token.children = children.flatMap((child) => {
      if (child.type !== 'text') return [child]
      const matches = findCitations(child.content, sources)
      linked += matches.length
      return matches.length === 0 ? [child] : splitAtCitations(md, child, matches)
    })
    if (linked === 0) {
      warnings.push({
        code: 'unlinked-official-source',
        line: firstLine + (token.map?.[0] ?? 0),
        detail: citedText(children),
      })
    }
  }
  return warnings
}

/** `**Programme officiel**` opens the paragraph (markdown-it may put an empty text first). */
function isProgrammeLine(token: Token): boolean {
  const [open, label, close] = withoutEmptyText(token.children ?? [])
  return (
    open?.type === 'strong_open' &&
    label?.type === 'text' &&
    label.content.trim() === PROGRAMME_LABEL &&
    close?.type === 'strong_close'
  )
}

function splitAtCitations(
  md: MarkdownIt,
  text: Token,
  matches: ReturnType<typeof findCitations>,
): Token[] {
  const parts: Token[] = []
  let from = 0
  for (const { end, source } of matches) {
    parts.push(textToken(text, text.content.slice(from, end)), linkToken(md, text, source))
    from = end
  }
  if (from < text.content.length) parts.push(textToken(text, text.content.slice(from)))
  return parts
}

function textToken(model: Token, content: string): Token {
  const token = new (
    model.constructor as new (type: string, tag: string, nesting: number) => Token
  )('text', '', 0)
  token.content = content
  return token
}

function linkToken(md: MarkdownIt, model: Token, source: OfficialSource): Token {
  const token = textToken(model, '')
  token.type = 'html_inline'
  const escape = md.utils.escapeHtml
  token.content =
    `<a class="${LINK_CLASS}" href="${escape(source.url)}" target="_blank" ` +
    `rel="noopener noreferrer" ` +
    `aria-label="${escape(`${OPEN_TEXT_LABEL} : ${source.citation} ${NEW_TAB_NOTE}`)}" ` +
    `title="${escape(`${OPEN_TEXT_LABEL} ${NEW_TAB_NOTE}`)}">${ICON}</a>`
  return token
}

/** The text of the line after its label, for the warning. */
function citedText(children: readonly Token[]): string {
  return withoutEmptyText(children)
    .slice(3)
    .map((child) => child.content)
    .join('')
    .replace(/^\s*·\s*/, '')
    .trim()
}

function withoutEmptyText(children: readonly Token[]): Token[] {
  return children.filter((child) => child.type !== 'text' || child.content !== '')
}
