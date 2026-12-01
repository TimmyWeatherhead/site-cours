import { describe, expect, it } from 'vitest'
import { courseRouteOf, prepareCourseHtml } from '../courseHtml.ts'

describe('prepareCourseHtml', () => {
  it('points the images of the course to the content folder of the site', () => {
    expect(
      prepareCourseHtml('<p><img src="media/informatique/uml/a.svg" alt="A"></p>', '/site-cours/'),
    ).toBe('<p><img src="/site-cours/content/media/informatique/uml/a.svg" alt="A"></p>')
  })

  it('leaves external and absolute images alone', () => {
    const html = '<img src="https://x.org/a.png" alt=""><img src="/a.png" alt="">'
    expect(prepareCourseHtml(html, '/site-cours/')).toBe(html)
  })

  it('puts the base of the site in front of links to other courses', () => {
    expect(
      prepareCourseHtml('<a href="/cours/informatique/uml/uml2#acteurs">UML</a>', '/site-cours/'),
    ).toBe('<a href="/site-cours/cours/informatique/uml/uml2#acteurs">UML</a>')
  })

  it('leaves other links alone', () => {
    const html = '<a href="https://python.org">Python</a><a href="#les-classes">plus haut</a>'
    expect(prepareCourseHtml(html, '/site-cours/')).toBe(html)
  })
})

describe('courseRouteOf', () => {
  it('gives the route of a link to a course, without the base of the site', () => {
    expect(courseRouteOf('/site-cours/cours/informatique/uml/uml2#acteurs', '/site-cours/')).toBe(
      '/cours/informatique/uml/uml2#acteurs',
    )
  })

  it('answers undefined for any other link', () => {
    expect(courseRouteOf('https://python.org', '/')).toBeUndefined()
    expect(courseRouteOf('#les-classes', '/')).toBeUndefined()
    expect(courseRouteOf('/autre/page', '/')).toBeUndefined()
  })
})
