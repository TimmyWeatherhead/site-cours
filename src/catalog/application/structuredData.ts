/**
 * Structured data (JSON-LD, schema.org) written in the head of each
 * pre-generated page, so search engines know what a page is about:
 *
 * - a course is a `LearningResource`: title, `resume`, level, tags,
 *   language, author (`Person`) and licence, part of the `WebSite`;
 * - a course and a subject get a `BreadcrumbList`: site > subject > chapter >
 *   course, the same steps and addresses as the breadcrumb shown on the page
 *   (a chapter has no page of its own: its step is its title on the subject's page);
 * - the home page describes the `WebSite`.
 *
 * `Course` is not used: search engines expect of it an offer and sessions,
 * which a revision site does not have. Everything comes from the catalog;
 * what a course does not say is left out. The block is data, never run by
 * the browser, so the Content Security Policy (no inline script) allows it.
 */
import type { CatalogDocument } from './contentDocuments.ts'
import { gradeTitle } from './gradeCourses.ts'
import { levelNames } from './openCourse.ts'
import { chapterAnchor } from './contentPaths.ts'
import { subjectPath, type StaticPage } from './staticPages.ts'

export interface StructuredSite {
  readonly name: string
  /** Public address of the site, ending with `/`. */
  readonly url: string
  /** Language of the pages, as in `<html lang>`. */
  readonly language?: string
}

export type StructuredItem = Readonly<Record<string, unknown>>

const CONTEXT = 'https://schema.org'

export function structuredData(
  page: StaticPage,
  catalog: CatalogDocument,
  site: StructuredSite,
): StructuredItem[] {
  const address = site.url + page.file.replace(/(?:^|\/)index\.html$|\.html$/, '')
  const author = catalog.author === null ? {} : { author: person(catalog.author) }
  const language = site.language === undefined ? {} : { inLanguage: site.language }

  switch (page.kind) {
    case 'course': {
      const subject = catalog.subjects.find((candidate) => candidate.id === page.subjectId)
      const chapter = subject?.chapters.find((candidate) =>
        candidate.courses.some((course) => course.id === page.courseId),
      )
      const course = chapter?.courses.find((candidate) => candidate.id === page.courseId)
      if (subject === undefined || chapter === undefined || course === undefined) return []
      const level = levelNames(catalog, course)
      return [
        {
          '@context': CONTEXT,
          '@type': 'LearningResource',
          name: course.title,
          ...(course.summary === null ? {} : { description: course.summary }),
          url: address,
          ...language,
          ...(level === null
            ? {}
            : {
                educationalLevel:
                  level.from === level.to ? level.from : `${level.from} à ${level.to}`,
              }),
          ...(course.tags.length === 0 ? {} : { keywords: course.tags.join(', ') }),
          ...author,
          ...(catalog.licence === null
            ? {}
            : { license: { '@type': 'CreativeWork', name: catalog.licence } }),
          isPartOf: { '@type': 'WebSite', name: site.name, url: site.url },
        },
        breadcrumb(site, [
          { name: subject.name, item: `${site.url}${subjectPath(subject.id)}` },
          {
            name: chapter.name,
            item: `${site.url}${subjectPath(subject.id)}#${chapterAnchor(chapter.id)}`,
          },
          { name: course.title },
        ]),
      ]
    }
    case 'subject': {
      const subject = catalog.subjects.find((candidate) => candidate.id === page.subjectId)
      return subject === undefined ? [] : [breadcrumb(site, [{ name: subject.name }])]
    }
    case 'grade': {
      const grade = catalog.grades?.find((candidate) => candidate.id === page.gradeId)
      return grade === undefined ? [] : [breadcrumb(site, [{ name: gradeTitle(grade.name) }])]
    }
    case 'home':
      return [
        {
          '@context': CONTEXT,
          '@type': 'WebSite',
          name: site.name,
          ...(catalog.description === null ? {} : { description: catalog.description }),
          url: site.url,
          ...language,
          ...author,
        },
      ]
    case 'paths':
    case 'careers':
    case 'project-map':
    case 'search':
    case 'review':
    case 'training':
    case 'legal':
    case 'not-found':
      return []
  }
}

/** One `<script type="application/ld+json">` block, or nothing without data. */
export function renderStructuredData(items: readonly StructuredItem[]): string {
  if (items.length === 0) return ''
  // `<` written <: no text of a course can close the block (`</script>`).
  const json = JSON.stringify(items).replace(/</g, '\\u003c')
  return `<script type="application/ld+json">${json}</script>`
}

function person(name: string): StructuredItem {
  return { '@type': 'Person', name }
}

/** The site first, then the given steps; the last one is the page itself, without address. */
function breadcrumb(
  site: StructuredSite,
  steps: readonly { readonly name: string; readonly item?: string }[],
): StructuredItem {
  return {
    '@context': CONTEXT,
    '@type': 'BreadcrumbList',
    itemListElement: [{ name: site.name, item: site.url }, ...steps].map((step, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: step.name,
      ...(step.item === undefined ? {} : { item: step.item }),
    })),
  }
}
