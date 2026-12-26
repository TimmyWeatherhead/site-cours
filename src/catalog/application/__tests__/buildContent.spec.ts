import { describe, expect, it } from 'vitest'
import { buildContent, type BuildContentInput } from '../buildContent.ts'
import type { CourseDocument, SearchIndexDocument } from '../contentDocuments.ts'
import type { ContentWriter } from '../ports/contentWriter.ts'
import type { CourseSource } from '../ports/courseSource.ts'
import type {
  ImageReference,
  MarkdownRenderer,
  RenderContext,
  RenderWarning,
} from '../ports/markdownRenderer.ts'

/** Content directory in memory: path relative to the root → text. */
function fakeSource(files: Record<string, string>): CourseSource {
  return {
    listFiles: () => Promise.resolve(Object.keys(files)),
    readText: (path) => Promise.resolve(files[path] ?? ''),
    exists: (path) => Promise.resolve(path in files),
  }
}

function fakeWriter() {
  const json = new Map<string, unknown>()
  const copies: { from: string; to: string }[] = []
  const writer: ContentWriter = {
    writeJson: (path, value) => {
      json.set(path, value)
      return Promise.resolve()
    },
    copyFile: (from, to) => {
      copies.push({ from, to })
      return Promise.resolve()
    },
  }
  return { writer, json, copies }
}

/**
 * Renders one line per Markdown line, rewrites `![alt](src)` and `[text](href)`
 * through the context, and reports an `empty-alt-text` like the real one.
 */
const fakeRenderer: MarkdownRenderer = {
  render(body: string, firstLine = 1, context: RenderContext = {}) {
    const images: ImageReference[] = []
    const warnings: RenderWarning[] = []
    const html = body
      .split('\n')
      .map((text, index) => {
        const line = firstLine + index
        return text
          .replace(/!\[([^\]]*)\]\(([^)]*)\)/g, (_all, alt: string, source: string) => {
            if (alt === '') warnings.push({ code: 'empty-alt-text', line, detail: source })
            const published = context.resolveImage?.(source)
            if (published === undefined) return `<img src="${source}">`
            images.push({ source, line })
            return `<img src="${published}">`
          })
          .replace(/(?<!!)\[([^\]]*)\]\(([^)]*)\)/g, (_all, label: string, href: string) => {
            const target = context.resolveLink?.(href)
            if (target === 'unresolved') {
              warnings.push({ code: 'unresolved-link', line, detail: href })
              return `<a href="${href}">${label}</a>`
            }
            return `<a href="${target ?? href}">${label}</a>`
          })
      })
      .join('\n')
    return {
      html,
      toc: [],
      images,
      warnings,
      sections: [{ anchor: null, heading: null, text: body.trim(), code: '' }],
    }
  },
}

async function build(files: Record<string, string>, extra: Partial<BuildContentInput> = {}) {
  const output = fakeWriter()
  const result = await buildContent({
    source: fakeSource(files),
    renderer: fakeRenderer,
    writer: output.writer,
    generatedAt: '2026-12-01T10:00:00.000Z',
    ...extra,
  })
  return { ...result, ...output }
}

const course = (title: string, extra = '') => `---\ntitre: ${title}\n${extra}---\nCorps\n`

describe('buildContent', () => {
  it('writes catalog.json and one file per course, named after the course id', async () => {
    const { json, warnings } = await build({
      'index.md':
        '---\nnom: Cours\ndescription: Cours de révision.\nniveaux: [Débutant, Avancé]\nauteur: Timmy Weatherhead\nlicence: CC BY-SA 4.0\n---\n',
      'informatique/index.md': '---\nnom: Informatique\n---\n',
      'informatique/python/index.md': '---\nnom: Python\n---\n',
      'informatique/python/poo.md': course('POO', 'niveau: Débutant\n'),
    })

    expect(warnings).toEqual([])
    expect([...json.keys()]).toEqual([
      'courses/informatique/python/poo.json',
      'catalog.json',
      'search-index.json',
      'reading.json',
    ])
    expect(json.get('catalog.json')).toMatchObject({
      generatedAt: '2026-12-01T10:00:00.000Z',
      name: 'Cours',
      description: 'Cours de révision.',
      author: 'Timmy Weatherhead',
      licence: 'CC BY-SA 4.0',
      levels: [
        { id: 'debutant', label: 'Débutant' },
        { id: 'avance', label: 'Avancé' },
      ],
      subjects: [
        {
          id: 'informatique',
          name: 'Informatique',
          chapters: [
            {
              id: 'python',
              name: 'Python',
              courses: [{ id: 'informatique/python/poo', title: 'POO' }],
            },
          ],
        },
      ],
    })
    const document = json.get('courses/informatique/python/poo.json') as CourseDocument
    expect(document).toMatchObject({ id: 'informatique/python/poo', html: 'Corps\n' })
  })

  it('dates each course by the last change of its file, when the source knows it', async () => {
    const files = {
      'informatique/python/poo.md': course('POO'),
    }
    const { writer, json } = fakeWriter()
    await buildContent({
      source: {
        ...fakeSource(files),
        lastModified: (path) =>
          Promise.resolve(
            path === 'informatique/python/poo.md' ? '2026-12-01T08:23:37+01:00' : null,
          ),
      },
      renderer: fakeRenderer,
      writer,
      generatedAt: '2026-12-01T10:00:00.000Z',
    })
    const document = json.get('courses/informatique/python/poo.json') as CourseDocument
    expect(document.updatedAt).toBe('2026-12-01T08:23:37+01:00')
    expect(document.readingMinutes).toBe(1)
  })

  it('gives every warning its file, from reading, assembling and rendering', async () => {
    const { warnings } = await build({
      'index.md': '---\nniveaux: [Débutant]\ncouleur: bleu\n---\n',
      'informatique/python/index.md': '---\nordre: premier\n---\n',
      'informatique/python/poo.md': course('POO', 'niveau: Expert\n') + '![](img/x.png)\n',
      'informatique/python/notes.md': 'Pas de front matter\n',
    })

    expect(warnings).toEqual([
      { file: 'index.md', code: 'unknown-field', line: 1, detail: 'couleur' },
      { file: 'informatique/python/index.md', code: 'invalid-value', line: 1, detail: 'ordre' },
      { file: 'informatique/python/notes.md', code: 'not-a-course', line: 1, detail: 'notes.md' },
      { file: 'informatique/python/poo.md', code: 'unknown-level', line: 3, detail: 'expert' },
      { file: 'informatique', code: 'derived-name', line: 1, detail: 'Informatique' },
      { file: 'informatique/python', code: 'derived-name', line: 1, detail: 'Python' },
      { file: 'informatique/python/poo.md', code: 'empty-alt-text', line: 6, detail: 'img/x.png' },
      { file: 'informatique/python/poo.md', code: 'missing-image', line: 6, detail: 'img/x.png' },
    ])
  })

  it('writes the search index of the published courses, in catalog order, without drafts', async () => {
    const { json } = await build({
      'informatique/python/index.md': '---\nnom: Python\n---\n',
      'informatique/python/zeta.md': course('Alpha') + 'Texte alpha\n',
      'informatique/python/alpha.md': course('Zeta') + 'Texte zeta\n',
      'informatique/python/brouillon.md': course('Brouillon', 'brouillon: oui\n'),
    })

    const index = json.get('search-index.json') as SearchIndexDocument
    expect(index.courses).toEqual([
      {
        id: 'informatique/python/zeta',
        sections: [{ anchor: null, heading: null, text: 'Corps\nTexte alpha', code: '' }],
      },
      {
        id: 'informatique/python/alpha',
        sections: [{ anchor: null, heading: null, text: 'Corps\nTexte zeta', code: '' }],
      },
    ])
  })

  it('ignores readme.md and files that are not Markdown', async () => {
    const { json, warnings } = await build({
      'README.md': '# Mes cours',
      'informatique/python/readme.md': '# Python',
      'informatique/python/img/x.png': 'PNG',
      'informatique/python/poo.md': course('POO'),
    })

    expect(warnings.filter((warning) => warning.code !== 'derived-name')).toEqual([])
    expect([...json.keys()]).toEqual([
      'courses/informatique/python/poo.json',
      'catalog.json',
      'search-index.json',
      'reading.json',
    ])
  })

  it('copies each image once to the media folder of its chapter and rewrites it', async () => {
    const { json, copies, warnings } = await build({
      'informatique/python/img/classe.svg': '<svg/>',
      'informatique/python/poo.md': course('POO') + '![Classe](img/classe.svg)\n',
      'informatique/python/poo2.md': course('POO 2') + '![Classe](./img/classe.svg)\n',
    })

    expect(warnings.filter((warning) => warning.code !== 'derived-name')).toEqual([])
    expect(copies).toEqual([
      {
        from: 'informatique/python/img/classe.svg',
        to: 'media/informatique/python/classe.svg',
      },
    ])
    expect((json.get('courses/informatique/python/poo.json') as CourseDocument).html).toContain(
      '<img src="media/informatique/python/classe.svg">',
    )
  })

  it('reports two different images published under the same name, and keeps the first', async () => {
    const { copies, warnings } = await build({
      'informatique/python/a/schema.png': 'A',
      'informatique/python/b/schema.png': 'B',
      'informatique/python/poo.md': course('POO') + '![A](a/schema.png)\n![B](b/schema.png)\n',
    })

    expect(copies).toEqual([
      { from: 'informatique/python/a/schema.png', to: 'media/informatique/python/schema.png' },
    ])
    expect(warnings).toContainEqual({
      file: 'informatique/python/poo.md',
      code: 'duplicate-image-name',
      line: 6,
      detail: 'b/schema.png',
    })
  })

  it('rewrites links to other courses with their id, and reports links to unknown files', async () => {
    const { json, warnings } = await build({
      'informatique/python/poo.md': course('POO') + '[UML](../uml/uml1.md#acteurs) [X](x.md)\n',
      'informatique/uml/uml1.md': course('UML'),
    })

    expect((json.get('courses/informatique/python/poo.json') as CourseDocument).html).toBe(
      'Corps\n<a href="/cours/informatique/uml/uml1#acteurs">UML</a> <a href="x.md">X</a>\n',
    )
    expect(warnings).toContainEqual({
      file: 'informatique/python/poo.md',
      code: 'unresolved-link',
      line: 5,
      detail: 'x.md',
    })
  })

  it('uses the id given by the catalog when two courses share a name', async () => {
    const { json } = await build({
      'informatique/python/poo.md': course('POO'),
      'informatique/python/sous/poo.md': course('POO bis'),
    })

    expect([...json.keys()]).toContain('courses/informatique/python/poo-2.json')
  })

  it('checks a draft but neither writes it nor copies its images nor links to it', async () => {
    const { json, copies, warnings } = await build({
      'informatique/python/img/x.png': 'PNG',
      'informatique/python/brouillon.md':
        course('Brouillon', 'brouillon: oui\n') + '![](img/x.png)\n',
      'informatique/python/poo.md': course('POO') + '[B](brouillon.md)\n',
    })

    expect([...json.keys()]).toEqual([
      'courses/informatique/python/poo.json',
      'catalog.json',
      'search-index.json',
      'reading.json',
    ])
    expect(copies).toEqual([])
    expect(warnings).toContainEqual({
      file: 'informatique/python/brouillon.md',
      code: 'empty-alt-text',
      line: 6,
      detail: 'img/x.png',
    })
    expect(warnings).toContainEqual({
      file: 'informatique/python/poo.md',
      code: 'unresolved-link',
      line: 5,
      detail: 'brouillon.md',
    })
  })

  it('leaves a course at the root out of the site and does not render it', async () => {
    const { json, warnings } = await build({ 'poo.md': course('POO') + '![](x.png)\n' })

    expect([...json.keys()]).toEqual(['catalog.json', 'search-index.json', 'reading.json'])
    expect(warnings).toEqual([
      { file: 'poo.md', code: 'course-at-root', line: 1, detail: 'poo.md' },
    ])
  })

  it('writes the publication: the commit of the site and each course with its date', async () => {
    const { json } = await build(
      {
        'maths/fil/index.md': '---\nnom: Fil\n---\n',
        'maths/fil/integrales.md': course('Intégrales'),
        'maths/parcours/index.md': '---\nnom: Parcours\n---\n',
        'maths/parcours/progression.md': course('Progression'),
      },
      { site: { commit: 'abc123', date: '2026-12-06T10:00:00Z' } },
    )
    expect(json.get('version.json')).toMatchObject({
      schemaVersion: 1,
      site: { commit: 'abc123', date: '2026-12-06T10:00:00Z' },
      courses: [
        { id: 'maths/fil/integrales', title: 'Intégrales', updatedAt: null, path: false },
        { id: 'maths/parcours/progression', title: 'Progression', updatedAt: null, path: true },
      ],
    })
  })

  it('writes the reading guide: years, prerequisites of each course and glossary', async () => {
    const { json, warnings } = await build({
      'index.md': '---\nnom: Cours\nclasses: [Seconde, Terminale, BAC+1]\n---\n',
      'glossaire.md':
        '# Glossaire\n\n## Pente\n- apprise en : Seconde\n- Seconde : La montée pour 1.\n',
      'maths/fil/index.md': '---\nnom: Fil\n---\n',
      'maths/fil/integrales.md': course('Intégrales', 'classe: terminale\n'),
      'maths/fil/derivees.md':
        '---\ntitre: Dérivées\nclasse: BAC+1\n---\n> **Vient de** : [intégrales](integrales.md) · **Sert à** : [x](x.md)\n',
      'maths/fil/sans.md': course('Sans', 'classe: master\n'),
    })

    expect(json.get('reading.json')).toMatchObject({
      grades: [
        { id: 'seconde', name: 'Seconde', rank: 0 },
        { id: 'terminale', name: 'Terminale', rank: 1 },
        { id: 'bac-1', name: 'BAC+1', rank: 2 },
      ],
      courses: {
        'maths/fil/derivees': {
          title: 'Dérivées',
          gradeRank: 2,
          prerequisites: ['maths/fil/integrales'],
        },
        'maths/fil/integrales': { title: 'Intégrales', gradeRank: 1, prerequisites: [] },
        'maths/fil/sans': { gradeRank: null },
      },
      glossary: [{ id: 'pente', learnedAt: 'seconde' }],
    })
    expect(warnings).toContainEqual({
      file: 'maths/fil/sans.md',
      code: 'unknown-grade',
      line: 1,
      detail: 'master',
    })
    expect(warnings.some((warning) => warning.file === 'glossaire.md')).toBe(false)
  })

  it('writes the career guide from metiers.md, and reports a link to no course', async () => {
    const { json, warnings } = await build({
      'index.md': '---\nnom: Cours\nclasses: [Seconde, Terminale]\n---\n',
      'metiers.md':
        '# Profils\n\n## Fonction : Méthodes\n- famille : Industrie\n- cours : [I](maths/fil/integrales.md)\n- cours : [X](maths/fil/x.md)\n\n## Poste : Technicien\n- classe visée : Terminale\n',
      'maths/index.md': '---\nnom: Mathématiques\n---\n',
      'maths/fil/index.md': '---\nnom: Fil\n---\n',
      'maths/fil/integrales.md': course('Intégrales', 'classe: terminale\n'),
    })

    expect(json.get('careers.json')).toMatchObject({
      subjects: [{ id: 'maths', name: 'Mathématiques' }],
      families: [
        { name: 'Industrie', functions: [{ id: 'methodes', courses: ['maths/fil/integrales'] }] },
      ],
      posts: [{ id: 'technicien', targetGrade: 'terminale' }],
      courses: {
        'maths/fil/integrales': {
          title: 'Intégrales',
          gradeRank: 1,
          prerequisites: [],
          subject: 'maths',
        },
      },
    })
    expect(warnings).toContainEqual({
      file: 'metiers.md',
      code: 'unknown-career-course',
      line: 1,
      detail: 'maths/fil/x.md',
    })
    expect(warnings.some((warning) => warning.code === 'not-a-course')).toBe(false)
  })
  it('adds a new course to the careers of its header, and lists the tips and memos', async () => {
    const { json, warnings } = await build({
      'index.md': '---\nnom: Cours\nclasses: [Seconde]\n---\n',
      'metiers.md':
        '## Fonction : Méthodes\n- famille : Industrie\n- à venir : RDM\n\n## Poste : Technicien\n- description : Prépare.\n',
      'maths/fil/neuf.md': course('Neuf', 'classe: Seconde\nmetiers: [Méthodes, Astronaute]\n'),
      'maths/tips/memo-neuf.md': course('Mémo neuf', 'classe: Seconde\n'),
    })

    expect(json.get('careers.json')).toMatchObject({
      families: [{ functions: [{ id: 'methodes', courses: ['maths/fil/neuf'] }] }],
      sheets: [{ id: 'maths/tips/memo-neuf', title: 'Mémo neuf', subject: 'maths', gradeRank: 0 }],
    })
    expect(warnings).toContainEqual({
      file: 'maths/fil/neuf.md',
      code: 'unknown-career',
      line: 1,
      detail: 'Astronaute',
    })
  })

  it('never publishes prompts.md, the register of the prompts of the courses repository', async () => {
    const { json, warnings } = await build({
      'index.md': '---\nnom: Cours\n---\n',
      'prompts.md':
        '# Prompts\n\n## Agents IA\n- description : Agents.\n- prompt : [Agent prof](.claude/agents/prof.md)\n',
      '.claude/agents/prof.md': '---\nname: prof\ndescription: Réécrit.\n---\n# Agent prof\n',
    })

    expect(json.has('prompts.json')).toBe(false)
    expect(warnings.some((warning) => warning.file === 'prompts.md')).toBe(false)
  })

  it('gives the renderer the official texts of the registry, to link them', async () => {
    const contexts: RenderContext[] = []
    const renderer: MarkdownRenderer = {
      render: (body, firstLine, context = {}) => {
        contexts.push(context)
        return fakeRenderer.render(body, firstLine, context)
      },
    }
    const { warnings } = await build(
      {
        'tools/official-sources.json': JSON.stringify({
          authorities: [{ id: 'france', domains: ['education.gouv.fr'] }],
          texts: [
            {
              id: 'cycle4-2026',
              authority: 'france',
              citation: 'Programme du cycle 4',
              url: 'https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A',
              status: 'en vigueur',
            },
            { id: 'ailleurs', authority: 'france', citation: 'Autre', url: 'https://example.com' },
          ],
        }),
        'maths/index.md': '---\nnom: Mathématiques\n---\n',
        'maths/fil/index.md': '---\nnom: Fil\n---\n',
        'maths/fil/cours.md': course('Cours'),
      },
      { renderer },
    )

    expect(contexts[0]?.officialSources).toEqual([
      {
        id: 'cycle4-2026',
        citation: 'Programme du cycle 4',
        url: 'https://www.education.gouv.fr/bo/2026/Hebdo10/MENE2602912A',
        status: 'en vigueur',
      },
    ])
    expect(warnings).toContainEqual({
      file: 'tools/official-sources.json',
      code: 'unofficial-source-site',
      line: 1,
      detail: 'ailleurs',
    })
  })

  it('links no official text when the content directory has no registry', async () => {
    const contexts: RenderContext[] = []
    const renderer: MarkdownRenderer = {
      render: (body, firstLine, context = {}) => {
        contexts.push(context)
        return fakeRenderer.render(body, firstLine, context)
      },
    }
    await build(
      {
        'maths/index.md': '---\nnom: Mathématiques\n---\n',
        'maths/fil/index.md': '---\nnom: Fil\n---\n',
        'maths/fil/cours.md': course('Cours'),
      },
      { renderer },
    )
    expect(contexts[0]?.officialSources).toBeUndefined()
  })

  it('shows each published course to the other indexes, then writes their file', async () => {
    const seen: string[] = []
    const { json } = await build(
      {
        'maths/index.md': '---\nnom: Mathématiques\n---\n',
        'maths/fil/index.md': '---\nnom: Fil\n---\n',
        'maths/fil/cours.md': course('Cours'),
        'maths/fil/brouillon.md': course('Brouillon', 'brouillon: oui\n'),
      },
      {
        indexers: [
          {
            file: 'autre.json',
            readCourse: (id) => void seen.push(id),
            document: () => ({ courses: seen }),
          },
        ],
      },
    )
    expect(seen).toEqual(['maths/fil/cours'])
    expect(json.get('autre.json')).toEqual({ courses: ['maths/fil/cours'] })
  })
})
