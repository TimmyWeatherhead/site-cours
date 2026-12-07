/**
 * A Mermaid diagram described in words from its source, as a teacher
 * describes a board: how many boxes and in which direction, then where each
 * arrow goes (« « Mesure » mène à « Décision » et à « Contrôle » »). Class
 * diagrams say who inherits from whom, sequence diagrams who sends what to
 * whom. Any other kind is described by its title (accTitle, accDescr), the
 * text the image already gives. Words: config/reading-aloud.json, "drawing".
 */
import { fill, type DrawingWords } from './spokenWords.ts'

interface Edge {
  readonly from: string
  readonly to: string
  readonly label?: string
  readonly dotted: boolean
}

/** A box: id, then its shape around its text ([..], (..), {..}, ((..)), [[..]]…). */
const NODE =
  /([A-Za-z_][\w-]*)\s*(\[\[|\[\(|\[\/|\[\\|\(\[|\(\(|\{\{|\[|\(|\{|>)\s*("(?:[^"]*)"|[^\])}]*?)\s*(\]\]|\)\]|\/\]|\\\]|\]\)|\)\)|\}\}|\]|\)|\})/g
const ARROW = /\s*(<?(?:-\.+->|-\.+-|={2,}>|={3,}|-{2,}>|-{3,}|--[ox]|~~~))\s*(?:\|([^|]*)\|)?\s*/
const SKIPPED_LINE =
  /^(?:%%|classDef\b|class\b|style\b|linkStyle\b|click\b|subgraph\b|end\b|direction\b|accTitle\b|accDescr\b)/

/** Text of a box or label: quotes, line breaks and markup removed. */
function plain(text: string): string {
  return text
    .replace(/^"|"$/g, '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/[*_`]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function diagramTitle(source: string): string {
  const title = /^\s*accTitle\s*:\s*(.+)$/m.exec(source)?.[1]?.trim()
  const description = /^\s*accDescr\s*:\s*(.+)$/m.exec(source)?.[1]?.trim()
  return [title, description].filter(Boolean).join(' : ')
}

/**
 * What is said for a diagram: its title when it has one, then its boxes and
 * arrows; `alt` (the text of its image) when the source says nothing more.
 */
export function diagramSpeech(source: string, alt: string, words: DrawingWords): string {
  const lines = source.split('\n').map((line) => line.trim())
  const kind = lines.find((line) => line && !line.startsWith('%%'))?.split(/\s+/) ?? []
  const title = diagramTitle(source) || (alt === words.defaultTitle ? '' : alt)
  const said = title ? [fill(words.diagram, { title })] : []
  const body = lines.slice(lines.findIndex((line) => line && !line.startsWith('%%')) + 1)
  switch (kind[0]) {
    case 'flowchart':
    case 'graph':
      return [...said, ...flowchart(body, kind[1] ?? '', words)].join(' ')
    case 'classDiagram':
      return [...said, ...classDiagram(body, words)].join(' ')
    case 'sequenceDiagram':
      return [...said, ...sequenceDiagram(body, words)].join(' ')
    default:
      return said.join(' ') || fill(words.diagram, { title: alt })
  }
}

function flowchart(lines: readonly string[], direction: string, words: DrawingWords): string[] {
  const labels = new Map<string, string>()
  const edges: Edge[] = []
  for (const raw of lines) {
    if (!raw || SKIPPED_LINE.test(raw)) continue
    const line = raw
      .replace(NODE, (_, id: string, _open: string, text: string) => {
        labels.set(id, plain(text) || labels.get(id) || id)
        return id
      })
      .replace(/(?:^|\s)(--|==)\s+([^-=>|]+?)\s+(-->|==>|---)/g, ' $3|$2| ')
      .replace(/-\.\s+([^.]+?)\s+\.->/g, '-.->|$1|')
    const parts = line.split(ARROW)
    // parts: boxes, arrow, label, boxes, arrow, label, boxes…
    for (let index = 0; index + 3 < parts.length; index += 3) {
      const arrow = parts[index + 1] ?? ''
      if (arrow === '~~~') continue
      const label = parts[index + 2] ? plain(parts[index + 2] ?? '') : undefined
      for (const from of ids(parts[index] ?? ''))
        for (const to of ids(parts[index + 3] ?? ''))
          edges.push({ from, to, dotted: arrow.includes('.'), ...(label ? { label } : {}) })
    }
    for (const id of ids(parts.length === 1 ? (parts[0] ?? '') : ''))
      if (!labels.has(id)) labels.set(id, id)
  }
  for (const edge of edges)
    for (const id of [edge.from, edge.to]) if (!labels.has(id)) labels.set(id, id)
  const name = (id: string) => labels.get(id) ?? id
  const said = [
    fill(words.flowchartIntro, {
      count: labels.size,
      direction: words.directions[direction] ?? '',
    }).replace(/,\s*\./, '.'),
  ]
  const plainGroups = new Map<string, string[]>()
  const ordered: Array<{ from: string; text?: string }> = []
  for (const edge of edges) {
    const to = fill(words.target, { to: name(edge.to) })
    if (edge.dotted)
      ordered.push({ from: edge.from, text: fill(words.dotted, { from: name(edge.from), to }) })
    else if (edge.label)
      ordered.push({
        from: edge.from,
        text: fill(words.leadsToLabelled, { from: name(edge.from), label: edge.label, to }),
      })
    else {
      const group = plainGroups.get(edge.from)
      if (group) group.push(to)
      else {
        plainGroups.set(edge.from, [to])
        ordered.push({ from: edge.from })
      }
    }
  }
  for (const entry of ordered)
    said.push(
      entry.text ??
        fill(words.leadsTo, {
          from: name(entry.from),
          to: (plainGroups.get(entry.from) ?? []).join(words.and),
        }),
    )
  return said
}

/** Ids of the boxes of one side of an arrow: « A & B », « C:::style ». */
function ids(part: string): string[] {
  return part
    .split('&')
    .map((id) => id.replace(/:::[\w-]+/, '').trim())
    .filter((id) => /^[A-Za-z_][\w-]*$/.test(id))
}

const CLASS_RELATION =
  /^([\w.]+)\s*(?:"[^"]*"\s*)?(<\|--|--\|>|\.\.\|>|<\|\.\.|\*--|--\*|o--|--o|-->|<--|\.\.>|<\.\.|--|\.\.)\s*(?:"[^"]*"\s*)?([\w.]+)/

function classDiagram(lines: readonly string[], words: DrawingWords): string[] {
  const classes: string[] = []
  const relations: string[] = []
  const add = (name: string) => {
    if (!classes.includes(name)) classes.push(name)
  }
  for (const line of lines) {
    const declared = /^class\s+([\w.]+)/.exec(line)
    if (declared?.[1]) add(declared[1])
    const relation = CLASS_RELATION.exec(line)
    if (!relation) continue
    const [, left = '', arrow = '', right = ''] = relation
    add(left)
    add(right)
    if (arrow === '<|--' || arrow === '<|..')
      relations.push(fill(words.inherits, { child: right, parent: left }))
    else if (arrow === '--|>' || arrow === '..|>')
      relations.push(fill(words.inherits, { child: left, parent: right }))
    else if (arrow === '*--') relations.push(fill(words.composes, { whole: left, part: right }))
    else if (arrow === '--*') relations.push(fill(words.composes, { whole: right, part: left }))
    else if (arrow === 'o--') relations.push(fill(words.aggregates, { whole: left, part: right }))
    else if (arrow === '--o') relations.push(fill(words.aggregates, { whole: right, part: left }))
    else relations.push(fill(words.uses, { from: left, to: right }))
  }
  return classes.length > 0
    ? [fill(words.classIntro, { classes: classes.join(', ') }), ...relations]
    : relations
}

function sequenceDiagram(lines: readonly string[], words: DrawingWords): string[] {
  const names = new Map<string, string>()
  const said: string[] = []
  for (const line of lines) {
    const participant = /^(?:participant|actor)\s+(\S+)(?:\s+as\s+(.+))?$/.exec(line)
    if (participant?.[1]) {
      names.set(participant[1], plain(participant[2] ?? participant[1]))
      continue
    }
    const message = /^([^-\s]+)\s*-{1,2}(?:>>|>|x|\))\s*\+?-?([^:\s]+)\s*:\s*(.*)$/.exec(line)
    if (!message) continue
    const [, from = '', to = '', text = ''] = message
    said.push(
      fill(words.message, {
        from: names.get(from) ?? from,
        to: names.get(to) ?? to,
        text: plain(text),
      }),
    )
  }
  return said
}
