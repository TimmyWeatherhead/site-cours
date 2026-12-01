import { describe, expect, it } from 'vitest'
import { readFrontMatter } from '../frontMatter.ts'

const doc = (...lines: string[]) => lines.join('\n')

describe('readFrontMatter', () => {
  it('returns no fields and the whole text as body when there is no front matter', () => {
    const result = readFrontMatter('# Hello\n')
    expect(result.fields.size).toBe(0)
    expect(result.body).toBe('# Hello\n')
    expect(result.warnings).toEqual([])
  })

  it('reads text, integer and flat list values', () => {
    const result = readFrontMatter(
      doc('---', 'titre: La POO', 'ordre: 2', 'tags: [python, poo]', '---', '# Corps'),
    )
    expect(result.fields.get('titre')).toBe('La POO')
    expect(result.fields.get('ordre')).toBe(2)
    expect(result.fields.get('tags')).toEqual(['python', 'poo'])
    expect(result.body).toBe('# Corps')
    expect(result.warnings).toEqual([])
  })

  it('keeps a value that only looks partly numeric as text', () => {
    const result = readFrontMatter(doc('---', 'ordre: 2b', 'version: 1.5', '---'))
    expect(result.fields.get('ordre')).toBe('2b')
    expect(result.fields.get('version')).toBe('1.5')
  })

  it('reads an empty list and drops empty list items', () => {
    const result = readFrontMatter(doc('---', 'a: []', 'b: [x, , y,]', '---'))
    expect(result.fields.get('a')).toEqual([])
    expect(result.fields.get('b')).toEqual(['x', 'y'])
  })

  it('removes matching quotes around a value or a list item', () => {
    const result = readFrontMatter(
      doc('---', `titre: "Bonjour : monde"`, `tags: ['a b', "c"]`, '---'),
    )
    expect(result.fields.get('titre')).toBe('Bonjour : monde')
    expect(result.fields.get('tags')).toEqual(['a b', 'c'])
  })

  it('ignores comments and blank lines', () => {
    const result = readFrontMatter(
      doc('---', '# a comment', '', 'titre: POO   # obligatoire', 'url: a#b', '---'),
    )
    expect([...result.fields.keys()]).toEqual(['titre', 'url'])
    expect(result.fields.get('titre')).toBe('POO')
    expect(result.fields.get('url')).toBe('a#b')
    expect(result.warnings).toEqual([])
  })

  it('accepts CRLF line endings and a byte order mark', () => {
    const result = readFrontMatter('\uFEFF---\r\ntitre: POO\r\n---\r\nCorps\r\n')
    expect(result.fields.get('titre')).toBe('POO')
    expect(result.body).toBe('Corps\n')
  })

  it('warns about a line that is not "key: value" and skips it', () => {
    const result = readFrontMatter(doc('---', 'titre: POO', 'just text', '---'))
    expect(result.fields.get('titre')).toBe('POO')
    expect(result.warnings).toEqual([{ code: 'invalid-line', line: 3, detail: 'just text' }])
  })

  it('warns about an empty value and skips the key', () => {
    const result = readFrontMatter(doc('---', 'resume:', '---'))
    expect(result.fields.has('resume')).toBe(false)
    expect(result.warnings).toEqual([{ code: 'empty-value', line: 2, detail: 'resume' }])
  })

  it('keeps the first value of a duplicated key and warns', () => {
    const result = readFrontMatter(doc('---', 'ordre: 1', 'ordre: 2', '---'))
    expect(result.fields.get('ordre')).toBe(1)
    expect(result.warnings).toEqual([{ code: 'duplicate-key', line: 3, detail: 'ordre' }])
  })

  it('warns about an unclosed list and reads it as text', () => {
    const result = readFrontMatter(doc('---', 'tags: [a, b', '---'))
    expect(result.fields.get('tags')).toBe('[a, b')
    expect(result.warnings).toEqual([{ code: 'unclosed-list', line: 2, detail: 'tags' }])
  })

  it('treats an unclosed front matter as body and warns', () => {
    const text = doc('---', 'titre: POO', '# Corps')
    const result = readFrontMatter(text)
    expect(result.fields.size).toBe(0)
    expect(result.body).toBe(text)
    expect(result.warnings).toEqual([{ code: 'unclosed-front-matter', line: 1, detail: '' }])
  })
})
