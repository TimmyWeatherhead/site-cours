/**
 * Normalizes Markdown course files that went through Pandoc or an AI copy-paste,
 * and reports problems that cannot be fixed automatically.
 *
 * Everything here is a pure function (no file system access) so it is easy to test.
 */

const FENCE_OPEN = /^(\s*)(`{3,}|~{3,})(.*)$/
const TOC_ITEM = /^\s*[-*+]\s+\[.*\]\(#[^)]*\)\s*$/
const TOC_TITLE = /^#{1,6}\s*(sommaire|table des mati[èe]res|contents?)\s*$/i
const DIV_MARKER = /^\s*:{3,}.*$/
const HEADING = /^(#{1,6})[ \t]+(.+?)[ \t]*$/
const HEADING_NUMBER = /^(?:\d+(?:\.\d+)*\.|\d+(?:\.\d+)+)[ \t]+/
const HEADING_ATTRIBUTES = /[ \t]*\{[#.][^}]*\}[ \t]*$/
const INLINE_CODE = /(`[^`]*`)/
const PANDOC_ESCAPES = /\\(['"@])/g
const IMAGE = /!\[([^\]]*)\]\(([^)\s]+)[^)]*\)/g
const ASSISTANT_LEFTOVER = /(je peux (?:t'|vous )?aider|n'hésite pas à me|si tu veux, je peux)/i

const normalizeNewlines = (text) => text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
const hasTitle = (frontMatter) => /^titre:/m.test(frontMatter)

/** File names that are never courses: README.md, and index.md, reserved for folder metadata. */
const NON_COURSE_FILE_NAMES = new Set(['readme.md', 'index.md'])

/** Tells whether a file name can hold a course (a Markdown file that is not a reserved name). */
export function isCourseFileName(fileName) {
  const name = fileName.toLowerCase()
  return name.endsWith('.md') && !NON_COURSE_FILE_NAMES.has(name)
}

/** Splits a leading YAML front matter block from the rest of the document. */
export function splitFrontMatter(text) {
  const match = /^---[ \t]*\n[\s\S]*?\n---[ \t]*(?:\n|$)/.exec(text)
  if (!match) return { frontMatter: '', body: text }
  return { frontMatter: match[0], body: text.slice(match[0].length) }
}

/** Splits lines into plain text blocks and fenced code blocks. `line` is a 0-based index. */
function splitBlocks(lines) {
  const blocks = []
  let text = []
  let textStart = 0
  let i = 0
  while (i < lines.length) {
    const open = FENCE_OPEN.exec(lines[i])
    const isFence = open !== null && !(open[2].startsWith('`') && (open[3] ?? '').includes('`'))
    if (!isFence) {
      if (text.length === 0) textStart = i
      text.push(lines[i])
      i++
      continue
    }
    if (text.length > 0) {
      blocks.push({ type: 'text', line: textStart, lines: text })
      text = []
    }
    const [, indent = '', marker = '', info = ''] = open
    const closing = new RegExp(`^\\s*${marker[0]}{${marker.length},}\\s*$`)
    const start = i
    const body = []
    let closed = false
    i++
    while (i < lines.length) {
      const current = lines[i] ?? ''
      i++
      if (closing.test(current)) {
        closed = true
        break
      }
      body.push(current)
    }
    blocks.push({ type: 'fence', line: start, indent, marker, info, body, closed })
  }
  if (text.length > 0) blocks.push({ type: 'text', line: textStart, lines: text })
  return blocks
}

function removeTableOfContents(lines) {
  let i = 0
  while (i < lines.length && (lines[i] ?? '').trim() === '') i++
  if (i < lines.length && TOC_TITLE.test((lines[i] ?? '').trim())) {
    i++
    while (i < lines.length && (lines[i] ?? '').trim() === '') i++
  }
  if (i >= lines.length || !TOC_ITEM.test(lines[i] ?? '')) return { lines, removed: false }
  while (i < lines.length && ((lines[i] ?? '').trim() === '' || TOC_ITEM.test(lines[i] ?? ''))) i++
  return { lines: lines.slice(i), removed: true }
}

function unescapeProse(text, stats) {
  return text
    .split(INLINE_CODE)
    .map((part, index) => {
      if (index % 2 === 1) return part
      return part.replace(PANDOC_ESCAPES, (_, char) => {
        stats.unescaped++
        return char
      })
    })
    .join('')
}

function cleanHeading(match, state, stats) {
  let level = (match[1] ?? '#').length
  let title = (match[2] ?? '').replace(HEADING_ATTRIBUTES, '')
  const withoutNumber = title.replace(HEADING_NUMBER, '')
  if (withoutNumber !== title && withoutNumber.length > 0) {
    title = withoutNumber
    stats.headingsRenumbered++
  }
  if (level === 1) {
    if (state.seenH1 && !state.titleInFrontMatter) {
      level = 2
      state.shift = 1
      stats.headingsDemoted++
    } else {
      state.seenH1 = true
    }
  } else if (state.shift > 0) {
    level = Math.min(level + state.shift, 6)
    stats.headingsDemoted++
  }
  return `${'#'.repeat(level)} ${unescapeProse(title, stats)}`
}

function normalizeInfo(info) {
  const trimmed = info.trim()
  if (trimmed === '') return ''
  const attributes = /^\{(.*)\}$/.exec(trimmed)
  const tokens = (attributes ? (attributes[1] ?? '') : trimmed)
    .split(/\s+/)
    .map((token) => token.replace(/^\./, ''))
    .filter(Boolean)
  const [language = '', ...rest] = tokens
  const kept = attributes ? rest.filter((token) => token === 'run') : rest
  return [language.toLowerCase(), ...kept].join(' ')
}

function renderFence(block, stats) {
  const { indent, marker, info, body, closed } = block
  const hasNestedFence = body.some((line) => /^\s*`{3,}/.test(line))
  const fence = marker.startsWith('`') && !hasNestedFence ? '```' : marker
  const normalizedInfo = normalizeInfo(info)
  if (fence !== marker || normalizedInfo !== info) stats.fences++
  const lines = [`${indent}${fence}${normalizedInfo}`, ...body]
  if (closed) lines.push(`${indent}${fence}`)
  return lines
}

function renderText(lines, state, stats) {
  const output = []
  for (const line of lines) {
    if (DIV_MARKER.test(line)) {
      stats.divMarkers++
      continue
    }
    const heading = HEADING.exec(line)
    output.push(heading ? cleanHeading(heading, state, stats) : unescapeProse(line, stats))
  }
  return output
}

/**
 * Cleans one Markdown document.
 * @param {string} input
 * @returns {{ text: string, changed: boolean, stats: Record<string, number> }}
 */
export function cleanMarkdown(input) {
  const stats = {
    tableOfContents: 0,
    divMarkers: 0,
    unescaped: 0,
    fences: 0,
    headingsRenumbered: 0,
    headingsDemoted: 0,
  }
  const { frontMatter, body } = splitFrontMatter(normalizeNewlines(input))

  const toc = removeTableOfContents(body.split('\n'))
  if (toc.removed) stats.tableOfContents = 1
  const lines = toc.lines
  while (lines.length > 0 && (lines[0] ?? '').trim() === '') lines.shift()

  const state = { seenH1: false, shift: 0, titleInFrontMatter: hasTitle(frontMatter) }
  const rendered = splitBlocks(lines).flatMap((block) =>
    block.type === 'fence' ? renderFence(block, stats) : renderText(block.lines, state, stats),
  )

  const head = frontMatter ? `${frontMatter.trimEnd()}\n\n` : ''
  const text = `${head}${rendered.join('\n').trimEnd()}\n`
  return { text, changed: text !== input, stats }
}

/**
 * Finds problems that cannot be fixed automatically. Line numbers are 1-based.
 * @param {string} input
 * @returns {{ line: number, severity: 'error' | 'warning', code: string, message: string }[]}
 */
export function lintMarkdown(input) {
  const { frontMatter, body } = splitFrontMatter(normalizeNewlines(input))
  const titled = hasTitle(frontMatter)
  const offset = frontMatter === '' ? 0 : frontMatter.split('\n').length - 1
  const issues = []
  const add = (line, severity, code, message) =>
    issues.push({ line: line + offset + 1, severity, code, message })

  let h1Count = 0
  let previousLevel = 0
  for (const block of splitBlocks(body.split('\n'))) {
    if (block.type === 'fence') {
      if (!block.closed) add(block.line, 'error', 'unclosed-fence', 'Code fence is never closed.')
      if (block.info.trim() === '') {
        add(block.line, 'warning', 'fence-without-language', 'Code fence has no language.')
      }
      continue
    }
    block.lines.forEach((text, index) => {
      const line = block.line + index
      const heading = HEADING.exec(text)
      if (heading) {
        const level = (heading[1] ?? '#').length
        if (level === 1) h1Count++
        if (level === 1 && h1Count > 1 && !titled) {
          add(line, 'error', 'multiple-h1', 'Only one level-1 heading (the title) is allowed.')
        }
        if (previousLevel > 0 && level > previousLevel + 1) {
          add(
            line,
            'warning',
            'heading-level-skip',
            `Heading jumps from level ${previousLevel} to ${level}.`,
          )
        }
        previousLevel = level
      }
      for (const image of text.matchAll(IMAGE)) {
        const alt = (image[1] ?? '').trim()
        if (alt === '' || /\.(png|jpe?g|gif|svg|webp)$/i.test(alt)) {
          add(line, 'warning', 'image-alt', 'Image alternative text is empty or is a file name.')
        }
      }
      if (ASSISTANT_LEFTOVER.test(text)) {
        add(
          line,
          'warning',
          'assistant-leftover',
          'Looks like a leftover from an AI assistant reply.',
        )
      }
    })
  }
  if (h1Count === 0 && !titled) {
    add(
      0,
      'error',
      'missing-title',
      'No title: add a level-1 heading or a "titre" in the front matter.',
    )
  }
  return issues.sort((a, b) => a.line - b.line)
}

/** Lists images referenced with a relative path (outside code fences). */
export function extractLocalImages(input) {
  const { body } = splitFrontMatter(normalizeNewlines(input))
  const images = []
  for (const block of splitBlocks(body.split('\n'))) {
    if (block.type !== 'text') continue
    block.lines.forEach((text, index) => {
      for (const image of text.matchAll(IMAGE)) {
        const source = image[2] ?? ''
        if (!/^([a-z][a-z0-9+.-]*:|\/\/|#)/i.test(source)) {
          images.push({ line: block.line + index + 1, source })
        }
      }
    })
  }
  return images
}
