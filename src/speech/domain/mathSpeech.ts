/**
 * A formula read aloud: the MathML written by KaTeX beside each formula,
 * turned into French words (config/voices.json, "math"): x² is « x au
 * carré », a fraction « a sur b », a root « racine carrée de ». The words
 * are settings, not code. A node is anything with a tag name, children and
 * text: a DOM element in the site, a plain object in tests.
 */
export interface MathWords {
  readonly operators: Readonly<Record<string, string>>
  readonly squared: string
  readonly cubed: string
  readonly power: string
  readonly subscript: string
  readonly fraction: string
  readonly squareRoot: string
  readonly root: string
  readonly formula: string
}

export interface MathNode {
  readonly localName: string
  readonly children: ArrayLike<MathNode>
  readonly textContent: string | null
}

const SQUARE = '2'
const CUBE = '3'

export function mathSpeech(node: MathNode, words: MathWords): string {
  return speak(node, words).replace(/\s+/g, ' ').trim()
}

function speak(node: MathNode, words: MathWords): string {
  const parts = Array.from(node.children)
  const [first, second] = parts
  const say = (child: MathNode | undefined) => (child ? speak(child, words) : '')
  switch (node.localName) {
    case 'annotation':
    case 'annotation-xml':
      return ''
    case 'mi':
    case 'mn':
    case 'mtext':
      return ` ${node.textContent ?? ''} `
    case 'mo': {
      const symbol = (node.textContent ?? '').trim()
      return ` ${words.operators[symbol] ?? symbol} `
    }
    case 'msup': {
      const exponent = (second?.textContent ?? '').trim()
      if (exponent === SQUARE) return `${say(first)} ${words.squared} `
      if (exponent === CUBE) return `${say(first)} ${words.cubed} `
      return `${say(first)} ${words.power} ${say(second)} `
    }
    case 'msub':
      return `${say(first)} ${words.subscript} ${say(second)} `
    case 'msubsup':
      return `${say(first)} ${words.subscript} ${say(second)} ${words.power} ${say(parts[2])} `
    case 'mfrac':
      return ` ${say(first)} ${words.fraction} ${say(second)} `
    case 'msqrt':
      return ` ${words.squareRoot} ${parts.map(say).join(' ')} `
    case 'mroot':
      return ` ${words.root} ${say(second)} ${say(first)} `
    default:
      return parts.length > 0 ? parts.map(say).join(' ') : ` ${node.textContent ?? ''} `
  }
}
