/**
 * Code written in the text (`chat.se_deplacer()`, `__init__`) said as a
 * teacher says it: « chat point se déplacer », « init ». The words are those
 * of config/reading-aloud.json, "code". Code blocks are never read.
 */
export interface CodeWords {
  readonly dot: string
  readonly assign: string
  readonly equals: string
  /** Said for an underscore at the start of a name (`_attribut`). */
  readonly leadingUnderscore: string
  /** Said for two underscores (`__attribut`, `_Classe__attribut`). */
  readonly doubleUnderscore: string
  /** Said before the arguments of a call (`Animal("Félix")`). */
  readonly argumentsOpen: string
  readonly symbols: Readonly<Record<string, string>>
}

export function codeSpeech(code: string, words: CodeWords): string {
  const said = code
    .replace(/([\w)])\.(?=\w)/g, `$1 ${words.dot} `)
    // __init__, __new__: the name of a special method, said without its underscores.
    .replace(/__(\w+?)__/g, ' $1 ')
    .replace(
      /(^|[^\w])(_{1,2})(?=\w)/g,
      (_, before: string, marks: string) =>
        `${before} ${marks.length > 1 ? words.doubleUnderscore : words.leadingUnderscore} `,
    )
    .replace(/(\w)__(?=\w)/g, `$1 ${words.doubleUnderscore} `)
    .replace(/(\w)_(?=\w)/g, '$1 ')
    .replace(/\*{1,2}(?=\w)/g, '')
    .replace(/\(\s*\)/g, ' ')
    .replace(/\(/g, ` ${words.argumentsOpen} `)
    .replace(/\)/g, ' ')
    .replace(/==/g, ` ${words.equals} `)
    .replace(/(?<![<>!=])=(?!=)/g, ` ${words.assign} `)
  let spoken = ''
  for (const part of said.split(/(<=|>=|!=|[^\p{L}\p{N}\s])/u)) {
    const word = words.symbols[part]
    spoken += word === undefined ? part : ` ${word} `
  }
  return spoken
    .replace(/\s+([,;])/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}
