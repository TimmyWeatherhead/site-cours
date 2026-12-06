/**
 * A table explained, not read cell after cell: how big it is, what its
 * columns are, then each line as a sentence that names each value by its
 * column (« Ligne 2, acier : masse volumique : 7 850, module : 210 »). The
 * words are those of config/reading-aloud.json, "table".
 */
import { fill, type TableWords } from './spokenWords.ts'

export interface TableContent {
  readonly caption?: string
  /** Titles of the columns, when the table has a heading line. */
  readonly headers?: readonly string[]
  readonly rows: readonly (readonly string[])[]
}

export interface TableSpeech {
  /** Size, caption and columns. */
  readonly intro: string
  /** One sentence per line of the table, in order. */
  readonly rows: readonly string[]
}

export function tableSpeech(table: TableContent, words: TableWords): TableSpeech {
  const columns = Math.max(table.headers?.length ?? 0, ...table.rows.map((row) => row.length))
  const headers = table.headers?.filter(Boolean) ?? []
  const intro = [
    fill(table.rows.length === 1 ? words.introOneRow : words.intro, {
      rows: table.rows.length,
      columns,
    }),
    table.caption ? fill(words.caption, { caption: table.caption }) : '',
    headers.length > 0 ? fill(words.headers, { headers: headers.join(', ') }) : '',
  ]
  const value = (cell: string | undefined) => (cell ? cell : words.empty)
  const rows = table.rows.map((row, index) => {
    if (!table.headers || table.headers.length === 0)
      return fill(words.rowWithoutHeaders, { n: index + 1, cells: row.map(value).join(', ') })
    const pairs = row
      .slice(1)
      .map((cell, column) =>
        fill(words.pair, { header: table.headers?.[column + 1] ?? '', value: value(cell) }),
      )
    return fill(words.row, { n: index + 1, first: value(row[0]), pairs: pairs.join(', ') })
  })
  return { intro: intro.filter(Boolean).join(' '), rows }
}
