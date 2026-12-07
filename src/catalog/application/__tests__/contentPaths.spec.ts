import { describe, expect, it } from 'vitest'
import {
  linkedCourseId,
  resolveCourseLink,
  resolveImage,
  chapterAddress,
  chapterAnchor,
  subjectAddress,
} from '../contentPaths.ts'

const location = { subject: 'informatique', chapter: 'python' }

describe('resolveImage', () => {
  it('maps an image next to the course to the media folder of its chapter', () => {
    expect(resolveImage('informatique/python/poo.md', location, './img/poo-classe.svg')).toEqual({
      sourceFile: 'informatique/python/img/poo-classe.svg',
      publishedPath: 'media/informatique/python/poo-classe.svg',
    })
  })

  it('follows ../ and decodes spaces written as %20', () => {
    expect(resolveImage('informatique/python/poo.md', location, '../uml/img/a%20b.png')).toEqual({
      sourceFile: 'informatique/uml/img/a b.png',
      publishedPath: 'media/informatique/python/a b.png',
    })
  })

  it('leaves external, absolute and data images alone', () => {
    for (const source of [
      'https://x.org/a.png',
      '/a.png',
      'data:image/png;base64,AA',
      '//x.org/a.png',
    ]) {
      expect(resolveImage('informatique/python/poo.md', location, source)).toBeUndefined()
    }
  })

  it('places a course of another location in its own chapter folder', () => {
    expect(
      resolveImage('maths/poo.md', { subject: 'maths', chapter: 'maths' }, 'img/x.svg')
        ?.publishedPath,
    ).toBe('media/maths/maths/x.svg')
  })
})

describe('resolveCourseLink', () => {
  const ids = new Map([
    ['informatique/python/poo.md', 'informatique/python/poo'],
    ['informatique/uml/uml2.md', 'informatique/uml/uml2'],
  ])

  it('turns a relative link to another course into the route of that course', () => {
    expect(resolveCourseLink('informatique/python/poo.md', '../uml/uml2.md', ids)).toEqual({
      href: '/cours/informatique/uml/uml2',
    })
  })

  it('keeps the anchor', () => {
    expect(resolveCourseLink('informatique/python/poo.md', '../uml/uml2.md#acteurs', ids)).toEqual({
      href: '/cours/informatique/uml/uml2#acteurs',
    })
  })

  it('reports a link to a course that does not exist', () => {
    expect(resolveCourseLink('informatique/python/poo.md', 'absent.md', ids)).toBe('unresolved')
  })

  it('ignores external links, anchors and links to other files', () => {
    for (const href of ['https://x.org/a.md', '#section', 'mailto:a@b.c', 'img/a.png', '/a.md']) {
      expect(resolveCourseLink('informatique/python/poo.md', href, ids)).toBeUndefined()
    }
  })
})

describe('linkedCourseId', () => {
  const ids = new Map([['maths/fil-1/integrales.md', 'maths/fil-1/integrales']])

  it('gives the id of the course a relative link leads to, without its anchor', () => {
    expect(linkedCourseId('maths/fil-1/derivees.md', 'integrales.md#aire', ids)).toBe(
      'maths/fil-1/integrales',
    )
    expect(linkedCourseId('maths/fil-2/aire.md', '../fil-1/integrales.md', ids)).toBe(
      'maths/fil-1/integrales',
    )
  })

  it('gives nothing for an absolute link, an image or an unknown course', () => {
    expect(linkedCourseId('maths/a.md', 'https://exemple.fr/x.md', ids)).toBeUndefined()
    expect(linkedCourseId('maths/a.md', 'img/x.png', ids)).toBeUndefined()
    expect(linkedCourseId('maths/a.md', 'inconnu.md', ids)).toBeUndefined()
  })
})

describe('subjectAddress', () => {
  it('leads to the list of the courses of a subject', () => {
    expect(subjectAddress('informatique')).toBe('/matiere/informatique')
  })
})

describe('chapterAddress', () => {
  it('leads to the chapter, on the page of its subject', () => {
    expect(chapterAddress('informatique', 'python')).toBe('/matiere/informatique#chapitre-python')
  })

  it('uses the same anchor as the title of the chapter on that page', () => {
    expect(chapterAddress('mathematiques', 'algebre')).toBe(
      `/matiere/mathematiques#${chapterAnchor('algebre')}`,
    )
  })
})
