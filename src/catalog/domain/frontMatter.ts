/**
 * Tolerant reader for the restricted YAML front matter of the course files.
 *
 * Supported syntax, one entry per line:
 *   key: text          (surrounding quotes are optional and removed)
 *   key: 12            (a whole number becomes a number)
 *   key: [a, b, c]     (flat list of texts)
 *   # comment          (also after a value, when preceded by a space)
 *
 * The reader knows no field names: it never fails, it returns what it could read
 * and a warning for each line it had to skip. Giving a meaning to the fields
 * (titre, niveau...) is the job of the code that uses it.
 */

export type FrontMatterValue = string | number | readonly string[]

export type FrontMatterWarningCode =
  'unclosed-front-matter' | 'invalid-line' | 'empty-value' | 'duplicate-key' | 'unclosed-list'

export interface FrontMatterWarning {
  readonly code: FrontMatterWarningCode
  /** 1-based line number in the file. */
  readonly line: number
  /** The key or the offending text, to help the author find the problem. */
  readonly detail: string
}

export interface FrontMatter {
  /** Fields in the order of the file. */
  readonly fields: ReadonlyMap<string, FrontMatterValue>
  /** The text after the front matter (the whole text when there is none). */
  readonly body: string
  readonly warnings: readonly FrontMatterWarning[]
}

const DELIMITER = /^---[ \t]*$/
const ENTRY = /^([A-Za-z_][\w-]*)[ \t]*:(.*)$/
const INTEGER = /^-?\d+$/
const TRAILING_COMMENT = /[ \t]+#.*$/
const LEADING_BYTE_ORDER_MARK = /^\uFEFF/

export function readFrontMatter(text: string): FrontMatter {
  const lines = text.replace(LEADING_BYTE_ORDER_MARK, '').replace(/\r\n?/g, '\n').split('\n')

  if (!DELIMITER.test(lines[0] ?? '')) {
    return { fields: new Map(), body: lines.join('\n'), warnings: [] }
  }
  const end = lines.findIndex((line, index) => index > 0 && DELIMITER.test(line))
  if (end === -1) {
    return {
      fields: new Map(),
      body: lines.join('\n'),
      warnings: [{ code: 'unclosed-front-matter', line: 1, detail: '' }],
    }
  }

  const fields = new Map<string, FrontMatterValue>()
  const warnings: FrontMatterWarning[] = []

  lines.slice(1, end).forEach((raw, index) => {
    const line = index + 2
    const content = raw.trim()
    if (content === '' || content.startsWith('#')) return

    const entry = ENTRY.exec(content)
    if (!entry) {
      warnings.push({ code: 'invalid-line', line, detail: content })
      return
    }
    const key = entry[1] ?? ''
    const rawValue = (entry[2] ?? '').replace(TRAILING_COMMENT, '').trim()

    if (rawValue === '') {
      warnings.push({ code: 'empty-value', line, detail: key })
      return
    }
    if (fields.has(key)) {
      warnings.push({ code: 'duplicate-key', line, detail: key })
      return
    }
    if (rawValue.startsWith('[') && !rawValue.endsWith(']')) {
      warnings.push({ code: 'unclosed-list', line, detail: key })
    }
    fields.set(key, parseValue(rawValue))
  })

  return { fields, body: lines.slice(end + 1).join('\n'), warnings }
}

function parseValue(raw: string): FrontMatterValue {
  if (raw.startsWith('[') && raw.endsWith(']')) {
    return raw
      .slice(1, -1)
      .split(',')
      .map((item) => unquote(item.trim()))
      .filter((item) => item !== '')
  }
  if (INTEGER.test(raw)) return Number(raw)
  return unquote(raw)
}

function unquote(value: string): string {
  const quoted = /^(["'])(.*)\1$/.exec(value)
  return quoted ? (quoted[2] ?? '') : value
}
