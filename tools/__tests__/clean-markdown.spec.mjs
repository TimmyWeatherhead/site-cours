import { describe, expect, it } from 'vitest'
import {
  cleanMarkdown,
  extractLocalImages,
  isCourseFileName,
  lintMarkdown,
} from '../lib/clean-markdown.mjs'

const clean = (text) => cleanMarkdown(text).text
const codes = (text) => lintMarkdown(text).map((issue) => issue.code)

describe('cleanMarkdown', () => {
  it('removes a hand-written table of contents', () => {
    const input = '\n\n- [One](#one)\n  - [Two](#two)\n\n# Title\n\nText\n'
    expect(clean(input)).toBe('# Title\n\nText\n')
  })

  it('removes a table of contents introduced by its own heading', () => {
    const input = '## Sommaire\n\n- [One](#one)\n\n# Title\n'
    expect(clean(input)).toBe('# Title\n')
  })

  it('removes stray ::: lines', () => {
    expect(clean('# Title\n\nText\n:::\n\nMore\n')).toBe('# Title\n\nText\n\nMore\n')
  })

  it('unescapes Pandoc escapes in prose but not in code', () => {
    const input = "# Title\n\nl\\'objet et \\@property et `a\\'b`\n\n```python\nx = 'it\\'s'\n```\n"
    expect(clean(input)).toBe(
      "# Title\n\nl'objet et @property et `a\\'b`\n\n```python\nx = 'it\\'s'\n```\n",
    )
  })

  it('normalizes code fences', () => {
    const input = '# T\n\n``` python\nprint(1)\n```\n\n````Python\nprint(2)\n````\n'
    expect(clean(input)).toBe('# T\n\n```python\nprint(1)\n```\n\n```python\nprint(2)\n```\n')
  })

  it('handles Pandoc attribute fences and keeps the run flag', () => {
    expect(clean('# T\n\n```{.python .cell-code}\nx\n```\n')).toBe('# T\n\n```python\nx\n```\n')
    expect(clean('# T\n\n``` python run\nx\n```\n')).toBe('# T\n\n```python run\nx\n```\n')
  })

  it('keeps a long fence when it contains a nested fence', () => {
    const input = '# T\n\n````markdown\n```python\nx\n```\n````\n'
    expect(clean(input)).toBe(input)
  })

  it('does not treat comments inside code as headings', () => {
    const input = '# T\n\n```python\n# 1. Not a heading\n```\n'
    expect(clean(input)).toBe(input)
  })

  it('removes manual numbers and attributes from headings', () => {
    const input = '# 1. Title\n\n## 1.2. Section {#sec}\n\n### 1.2.1 Detail\n'
    expect(clean(input)).toBe('# Title\n\n## Section\n\n### Detail\n')
  })

  it('keeps headings that merely start with a number', () => {
    expect(clean('# T\n\n## 2024 en revue\n')).toBe('# T\n\n## 2024 en revue\n')
  })

  it('demotes a second level-1 heading and its children', () => {
    const input = '# Title\n\n## A\n\n# Other part\n\n## B\n'
    expect(clean(input)).toBe('# Title\n\n## A\n\n## Other part\n\n### B\n')
  })

  it('preserves front matter and adds a final newline', () => {
    const input = '---\ntitre: T\n---\n\n\n# Title\n\nText'
    expect(clean(input)).toBe('---\ntitre: T\n---\n\n# Title\n\nText\n')
  })

  it('converts Windows line endings', () => {
    expect(clean('# Title\r\n\r\nText\r\n')).toBe('# Title\n\nText\n')
  })

  it('is idempotent', () => {
    const input = "- [A](#a)\n\n# 1. T\n\n``` python\nx\n```\nl\\'a\n:::\n# Two\n## x\n"
    const once = clean(input)
    expect(clean(once)).toBe(once)
    expect(cleanMarkdown(once).changed).toBe(false)
  })
})

describe('lintMarkdown', () => {
  it('accepts a clean document', () => {
    expect(codes('# Title\n\n## Section\n\n```python\nx\n```\n')).toEqual([])
  })

  it('reports a missing title unless the front matter has one', () => {
    expect(codes('## Section\n')).toContain('missing-title')
    expect(codes('---\ntitre: T\n---\n\n## Section\n')).not.toContain('missing-title')
  })

  it('reports several level-1 headings', () => {
    expect(codes('# A\n\n# B\n')).toContain('multiple-h1')
  })

  it('reports skipped heading levels', () => {
    expect(codes('# A\n\n### C\n')).toContain('heading-level-skip')
  })

  it('reports unclosed fences and fences without language', () => {
    expect(codes('# A\n\n```python\nx\n')).toContain('unclosed-fence')
    expect(codes('# A\n\n```\nx\n```\n')).toContain('fence-without-language')
  })

  it('reports poor image alternative text', () => {
    expect(codes('# A\n\n![image.png](./a.png)\n')).toContain('image-alt')
    expect(codes('# A\n\n![Schéma](./a.png)\n')).not.toContain('image-alt')
  })

  it('reports leftovers from an AI assistant', () => {
    expect(codes("# A\n\nSi tu veux, je peux t'aider !\n")).toContain('assistant-leftover')
  })

  it('numbers lines starting at 1, front matter included', () => {
    const [issue] = lintMarkdown('---\nniveau: debutant\n---\n\n# A\n\n# B\n')
    expect(issue?.line).toBe(7)
  })
})

describe('extractLocalImages', () => {
  it('lists relative images only', () => {
    const text = '# A\n\n![a](./img/a.png)\n![b](https://x.org/b.png)\n\n```\n![c](c.png)\n```\n'
    expect(extractLocalImages(text)).toEqual([{ line: 3, source: './img/a.png' }])
  })
})

describe('title in the front matter', () => {
  const doc = '---\ntitre: Cours\n---\n\n# 1. Intro\n\n## 1.1. Un\n\n# 2. Suite\n\n## 2.1. Deux\n'

  it('keeps several level-1 headings as chapters', () => {
    expect(clean(doc)).toBe('---\ntitre: Cours\n---\n\n# Intro\n\n## Un\n\n# Suite\n\n## Deux\n')
  })

  it('does not report several level-1 headings or a missing title', () => {
    expect(codes(doc)).toEqual([])
    expect(codes('---\ntitre: Cours\n---\n\n## Only a section\n')).toEqual([])
  })

  it('strips a byte order mark so that the front matter is recognized', () => {
    expect(clean('\uFEFF---\ntitre: Cours\n---\n\n# A\n')).toBe('---\ntitre: Cours\n---\n\n# A\n')
  })
})

describe('isCourseFileName', () => {
  it('accepts Markdown files whatever their case', () => {
    expect(isCourseFileName('poo.md')).toBe(true)
    expect(isCourseFileName('Design-Patterns.MD')).toBe(true)
  })

  it('ignores other files', () => {
    expect(isCourseFileName('notes.ipynb')).toBe(false)
    expect(isCourseFileName('poo.md.bak')).toBe(false)
  })

  it('ignores README.md and the reserved index.md', () => {
    expect(isCourseFileName('README.md')).toBe(false)
    expect(isCourseFileName('index.md')).toBe(false)
    expect(isCourseFileName('Index.MD')).toBe(false)
  })
})
