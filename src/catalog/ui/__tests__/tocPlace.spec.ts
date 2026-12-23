import { describe, expect, it } from 'vitest'
import { makeTocPlace } from '../tocPlace.ts'

const THREAD = '<blockquote><p><strong>Fil rouge 1</strong></p></blockquote>'
const PROGRAMME =
  '<blockquote><p><strong>Programme officiel</strong> · Programme du BUT</p></blockquote>'

function articleOf(html: string): HTMLElement {
  const article = document.createElement('article')
  article.innerHTML = html
  return article
}

describe('place of the table of contents in the text', () => {
  it('is just under the box of the « Programme officiel »', () => {
    const article = articleOf(`${THREAD}${PROGRAMME}<p>À la fin</p><h2>1</h2>`)
    const place = makeTocPlace(article)
    expect(place).toBe(article.children[2])
    expect(place?.nextElementSibling?.textContent).toBe('À la fin')
  })

  it('is made once, however often the page is laid out again', () => {
    const article = articleOf(PROGRAMME)
    expect(makeTocPlace(article)).toBe(makeTocPlace(article))
    expect(article.children).toHaveLength(2)
  })

  it('does not exist for a course that names no official programme in its opening', () => {
    expect(makeTocPlace(articleOf(`${THREAD}<h2>1</h2>`))).toBeUndefined()
    expect(makeTocPlace(articleOf(`${THREAD}<h2>1</h2>${PROGRAMME}`))).toBeUndefined()
  })
})
