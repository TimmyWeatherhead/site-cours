/**
 * A formula read aloud as a teacher reads it: the MathML written by KaTeX
 * beside each formula becomes French words (config/reading-aloud.json,
 * "math"). x² is « x au carré », (x+1)² « x plus 1, le tout au carré »,
 * f′(x) « f prime de x », a fraction of several terms « a plus b, le tout
 * sur, c, », a sum « la somme, pour k égale 1, jusqu'à n, de ». The commas
 * are the pauses of the voice. A node is anything with a tag name, children
 * and text: a DOM element in the site, a plain object in tests.
 */
import { unitAfter } from './plainSpeech.ts'
import { fill, type MathWords } from './spokenWords.ts'

export interface MathNode {
  readonly localName: string
  readonly children: ArrayLike<MathNode>
  readonly textContent: string | null
  /** The attributes of the element (the width of a space); absent in some tests. */
  getAttribute?(name: string): string | null
}

const SQUARE = '2'
const CUBE = '3'
const PRIMES: Readonly<Record<string, 'prime' | 'second'>> = {
  '′': 'prime',
  "'": 'prime',
  '″': 'second',
  '′′': 'second',
}
const OPENING: Readonly<Record<string, string>> = {
  '(': ')',
  '[': ']',
  '{': '}',
  '|': '|',
  '∣': '∣',
}
const ABSOLUTE = new Set(['|', '∣'])
const SUM = '∑'
const INTEGRALS = new Set(['∫', '∬', '∭', '∮'])
/** The invisible « function application » KaTeX writes after cos, ln, lim. */
const APPLY = '\u2061'
/** The degree sign, written ° or ^\\circ. */
const DEGREES = new Set(['°', '∘'])
/** A space of \\quad (1em) or more sets two formulas side by side. */
const GAP_FROM_EM = 1
/** Nodes that only wrap others. */
const WRAPPERS = new Set(['math', 'semantics', 'mrow', 'mstyle', 'mpadded', 'menclose', 'mtd'])

export function mathSpeech(node: MathNode, words: MathWords): string {
  return tidy(new Reader(words).node(node))
}

/** One space between words, none before a comma, no comma at the ends. */
function tidy(spoken: string): string {
  return spoken
    .replace(/\s+/g, ' ')
    .replace(/\s+([,;.])/g, '$1')
    .replace(/([,;])(?:\s*[,;])+/g, '$1')
    .replace(/^[\s,;]+|[\s,;]+$/g, '')
    .trim()
}

const textOf = (node: MathNode | undefined) => (node?.textContent ?? '').trim()
const kids = (node: MathNode) => Array.from(node.children)

/** The node itself, or the only node it wraps. */
function unwrap(node: MathNode): MathNode {
  let current = node
  for (;;) {
    const inner = kids(current).filter((child) => textOf(child) !== '' || kids(child).length > 0)
    if (!WRAPPERS.has(current.localName) || inner.length !== 1 || !inner[0]) return current
    current = inner[0]
  }
}

/** Several terms (x + 1), not a single letter, number or block. */
function isLong(node: MathNode): boolean {
  const inner = unwrap(node)
  if (!WRAPPERS.has(inner.localName)) return false
  return kids(inner).some((child) => child.localName === 'mo' && textOf(child) !== APPLY)
}

class Reader {
  private readonly words: MathWords

  constructor(words: MathWords) {
    this.words = words
  }

  node(node: MathNode | undefined): string {
    if (!node) return ''
    const [first, second, third] = kids(node)
    switch (node.localName) {
      case 'annotation':
      case 'annotation-xml':
        return ''
      case 'mi':
      case 'mn':
        // \boldsymbol{…} puts whole formulas inside one mi.
        return kids(node).length > 0 ? this.row(kids(node)) : this.symbol(textOf(node))
      case 'mtext':
        return textOf(node)
      case 'mo':
        return this.operator(textOf(node))
      case 'msup':
        if (first?.localName === 'mn' && DEGREES.has(textOf(second)))
          return `${this.node(first)} ${this.unit('°', first)}`
        return this.power(this.node(first), second)
      case 'mspace':
        return Number.parseFloat(node.getAttribute?.('width') ?? '') >= GAP_FROM_EM
          ? this.words.gap
          : ''
      case 'msub':
      case 'munder':
        return this.below(first, second)
      case 'msubsup':
      case 'munderover':
        return this.belowAbove(first, second, third)
      case 'mover':
        return this.above(first, second)
      case 'mfrac':
        return fill(
          isLong(first ?? node) || isLong(second ?? node)
            ? this.words.longFraction
            : this.words.fraction,
          {
            a: this.node(first),
            b: this.node(second),
          },
        )
      case 'msqrt':
        return fill(
          kids(node).length > 1 || isLong(first ?? node)
            ? this.words.longSquareRoot
            : this.words.squareRoot,
          {
            x: this.row(kids(node)),
          },
        )
      case 'mroot':
        return fill(this.words.root, { n: this.node(second), x: this.node(first) })
      case 'mtable':
        return this.table(node)
      default:
        return kids(node).length > 0 ? this.row(kids(node)) : textOf(node)
    }
  }

  /** A letter or a number; cos, max… are said in full only where they apply to something. */
  private symbol(symbol: string): string {
    return this.words.letters[symbol] ?? this.words.operators[symbol] ?? symbol
  }

  /** A unit after a number, singular below 2: « 0,24 degré ». */
  private unit(symbol: string, number: MathNode): string {
    const forms = this.words.units[symbol]
    return forms ? unitAfter(textOf(number), forms) : this.symbol(symbol)
  }

  private functionName(node: MathNode): string {
    const name = textOf(node)
    return this.words.functions[name] ?? this.node(node)
  }

  private operator(symbol: string): string {
    return this.words.operators[symbol] ?? this.words.letters[symbol] ?? symbol
  }

  private power(base: string, exponent: MathNode | undefined): string {
    const raised = textOf(exponent)
    const prime = PRIMES[raised]
    if (prime) return fill(this.words[prime], { x: base })
    if (raised === SQUARE) return fill(this.words.squared, { x: base })
    if (raised === CUBE) return fill(this.words.cubed, { x: base })
    return fill(this.words.power, { x: base, n: this.node(exponent) })
  }

  private below(base: MathNode | undefined, under: MathNode | undefined): string {
    const operator = textOf(unwrap(base ?? { localName: '', children: [], textContent: '' }))
    if (this.isLimit(base)) return fill(this.words.limit, { under: this.node(under) })
    if (operator === SUM) return fill(this.words.sumFrom, { from: this.node(under) })
    if (INTEGRALS.has(operator)) return fill(this.words.integralFrom, { from: this.node(under) })
    return fill(this.words.subscript, { x: this.node(base), n: this.node(under) })
  }

  private belowAbove(
    base: MathNode | undefined,
    under: MathNode | undefined,
    over: MathNode | undefined,
  ) {
    const operator = textOf(base)
    const inside = this.bracketed(base)
    if (inside)
      return fill(this.words.between, {
        x: this.row(inside),
        from: this.node(under),
        to: this.node(over),
      })
    if (operator === SUM)
      return fill(this.words.sum, { from: this.node(under), to: this.node(over) })
    if (INTEGRALS.has(operator))
      return fill(this.words.integral, { from: this.node(under), to: this.node(over) })
    return this.power(this.below(base, under), over)
  }

  /** What a \\left[ … \\right] holds, if the node is one. */
  private bracketed(node: MathNode | undefined): MathNode[] | undefined {
    const inner = node ? kids(unwrap(node)) : []
    const first = inner[0]
    const last = inner[inner.length - 1]
    return inner.length > 2 && first && last && textOf(first) === '[' && textOf(last) === ']'
      ? inner.slice(1, -1)
      : undefined
  }

  private above(base: MathNode | undefined, mark: MathNode | undefined): string {
    const accent = this.words.accents[textOf(mark)]
    return accent ? fill(accent, { x: this.node(base) }) : this.node(base)
  }

  private isLimit(node: MathNode | undefined): boolean {
    const name = node ? textOf(kids(unwrap(node))[0] ?? unwrap(node)) : ''
    return name === 'lim'
  }

  private table(node: MathNode): string {
    return fill(this.words.table, { rows: this.rows(node) })
  }

  private rows(node: MathNode): string {
    return kids(node)
      .map((row) =>
        fill(this.words.tableRow, {
          cells: kids(row)
            .map((cell) => this.node(cell))
            .join(', '),
        }),
      )
      .join(this.words.tableRowJoin)
  }

  /**
   * A row of symbols, where brackets group: (x+1)² — KaTeX hangs the square
   * on the closing bracket —, f(x), cos(2x), |x|.
   */
  row(children: readonly MathNode[]): string {
    const spoken: string[] = []
    for (let index = 0; index < children.length; index++) {
      const child = children[index]
      if (!child || (child.localName === 'mo' && textOf(child) === APPLY)) continue
      const open = this.opening(child)
      if (open !== undefined) {
        const close = this.closing(children, index, open)
        const inside = children.slice(index + 1, close)
        const closer = children[close]
        const group = this.row(inside)
        const long = inside.filter((node) => node.localName === 'mo').length > 0
        const previous = children
          .slice(0, index)
          .reverse()
          .find((node) => textOf(node) !== APPLY)
        const matrix = inside.length === 1 && inside[0]?.localName === 'mtable'
        let said: string
        if (ABSOLUTE.has(open)) said = fill(this.words.absolute, { x: group })
        else if (matrix) said = fill(this.words.matrix, { rows: this.rows(inside[0] ?? child) })
        else if (previous && this.isFunction(previous)) {
          spoken.pop()
          said = fill(long ? this.words.longApply : this.words.apply, {
            f: previous.localName === 'mi' ? this.functionName(previous) : this.node(previous),
            x: group,
          })
        } else said = long ? `, ${group},` : group
        if (closer && closer.localName === 'msubsup') {
          const [, from, to] = kids(closer)
          said = fill(this.words.between, {
            x: group,
            from: this.node(from),
            to: this.node(to),
          })
        } else if (closer && closer.localName === 'msup')
          said = this.power(long ? fill(this.words.grouped, { x: group }) : said, kids(closer)[1])
        spoken.push(said)
        index = close
        continue
      }
      // cos x, ln 2: the function takes the next symbol.
      if (this.isNamedFunction(child) && textOf(children[index + 1]) === APPLY) {
        const argument = children[index + 2]
        if (argument && this.opening(argument) === undefined && argument.localName !== 'msup') {
          spoken.push(
            fill(this.words.apply, { f: this.functionName(child), x: this.node(argument) }),
          )
          index += 2
          continue
        }
      }
      const before = children[index - 1]
      if (before?.localName === 'mn' && textOf(child) in this.words.units) {
        spoken.push(this.unit(textOf(child), before))
        continue
      }
      if (this.isLimit(child) && child.localName === 'mrow') {
        spoken.push(this.words.functions.lim ?? '')
        continue
      }
      spoken.push(this.node(child))
    }
    return spoken.join(' ')
  }

  private opening(node: MathNode): string | undefined {
    const symbol = textOf(node)
    return node.localName === 'mo' && symbol in OPENING ? symbol : undefined
  }

  /** Index of the bracket closing the one at `from` (the end of the row if none). */
  private closing(children: readonly MathNode[], from: number, open: string): number {
    const close = OPENING[open]
    let depth = 0
    for (let index = from + 1; index < children.length; index++) {
      const node = children[index]
      if (!node) continue
      const symbol = textOf(node.localName === 'mo' ? node : kids(node)[0])
      const isBracket = ['mo', 'msup', 'msubsup'].includes(node.localName)
      if (!isBracket) continue
      if (symbol === close && depth === 0) return index
      if (symbol === open && open !== close) depth++
      else if (symbol === close) depth--
    }
    return children.length
  }

  private isNamedFunction(node: MathNode): boolean {
    return node.localName === 'mi' && textOf(node) in this.words.functions
  }

  /** f, f′, cos: a bracket after it holds what the function is applied to. */
  private isFunction(node: MathNode): boolean {
    if (node.localName === 'mi')
      return this.words.functionLetters.includes(textOf(node)) || this.isNamedFunction(node)
    if (node.localName === 'msup')
      return textOf(kids(node)[1]) in PRIMES && this.isFunction(kids(node)[0] ?? node)
    return false
  }
}
