/**
 * What a pre-generated page (see staticPages.ts) says before the application
 * starts: the text, the headings and the links of its course, or the list of
 * courses of its subject or of its school year.
 *
 * Without it, a page is served with an empty body: a search engine has to run
 * the application to read it, and a robot that runs no script reads nothing.
 * The text is the one the search of the site uses (search-index.json), so it
 * says the same thing as the page shown, without its formulas' markup, its
 * images or its code. Vue empties `#app` when it mounts: a visitor sees this
 * text only until the application is ready, or when scripts are blocked.
 *
 * Pages kept out of search engines get nothing.
 */
import { PATH_CHAPTER_ID } from '../domain/pageKind.ts'
import type { CatalogDocument, CourseDocument, CourseSummaryDocument } from './contentDocuments.ts'
import {
  COURSE_ROUTE,
  gradeAddress,
  PATHS_ROUTE,
  PROJECT_MAP_ROUTE,
  subjectAddress,
  TRAINING_ROUTE,
} from './contentPaths.ts'
import { coursesOfGrade, gradeChoices, gradeTitle } from './gradeCourses.ts'
import type { PageMetadata } from './pageMetadata.ts'
import type { SectionText, TocEntry } from './ports/markdownRenderer.ts'
import type { StaticPage } from './staticPages.ts'

/** The text of one course, as the build wrote it. */
export interface ReadableCourse {
  readonly toc: readonly TocEntry[]
  readonly sections: readonly SectionText[]
  /** Ids of the courses its text links to. */
  readonly linkedCourses: readonly string[]
}

const EMPTY_MOUNT_POINT = '<div id="app"></div>'
const COURSE_LINK = /href="\/cours\/([^"#?]+)/g

/** Ids of the courses a rendered course links to, each once, in reading order. */
export function linkedCourses(html: CourseDocument['html']): string[] {
  return [...new Set([...html.matchAll(COURSE_LINK)].map((match) => decodeURI(match[1] ?? '')))]
}

/**
 * The HTML of the body, or an empty string for a page with nothing to say.
 * `base` is the path the site is served from, ending with `/`: `/site-cours/`.
 */
export function readableBody(
  page: StaticPage,
  catalog: CatalogDocument,
  base: string,
  course?: ReadableCourse,
  metadata?: PageMetadata,
): string {
  const link = (address: string, name: string): string =>
    `<a href="${escapeHtml(encodeURI(base + address.replace(/^\//, '')))}">${escapeHtml(name)}</a>`
  const courseLinks = (courses: readonly CourseSummaryDocument[]): string =>
    list(courses.map(({ id, title }) => link(`${COURSE_ROUTE}/${id}`, title)))

  switch (page.kind) {
    case 'home':
      return main([
        heading(1, catalog.name ?? ''),
        paragraph(catalog.description),
        list(catalog.subjects.map(({ id, name }) => link(subjectAddress(id), name))),
        list(gradeChoices(catalog).map(({ id, name }) => link(gradeAddress(id), gradeTitle(name)))),
        list([
          link(PATHS_ROUTE, 'Parcours'),
          link(PROJECT_MAP_ROUTE, 'Projet industriel'),
          link(TRAINING_ROUTE, "S'entraîner"),
        ]),
      ])
    case 'subject': {
      const subject = catalog.subjects.find(({ id }) => id === page.subjectId)
      if (subject === undefined) return ''
      return main([
        heading(1, subject.name),
        paragraph(subject.description),
        ...subject.chapters.flatMap((chapter) => [
          heading(2, chapter.name),
          paragraph(chapter.description),
          courseLinks(chapter.courses),
        ]),
      ])
    }
    case 'grade': {
      const grade = catalog.grades?.find(({ id }) => id === page.gradeId)
      if (grade === undefined) return ''
      return main([
        heading(1, gradeTitle(grade.name)),
        ...coursesOfGrade(catalog.subjects, grade.id).flatMap((subject) => [
          heading(2, subject.name),
          courseLinks(subject.chapters.flatMap(({ courses }) => courses)),
        ]),
      ])
    }
    case 'paths':
      return main([
        heading(1, metadata?.shareTitle ?? ''),
        paragraph(metadata?.description ?? null),
        ...catalog.subjects.flatMap((subject) => {
          const paths = subject.chapters.find(({ id }) => id === PATH_CHAPTER_ID)
          return paths === undefined ? [] : [heading(2, subject.name), courseLinks(paths.courses)]
        }),
      ])
    case 'course': {
      const subject = catalog.subjects.find(({ id }) => id === page.subjectId)
      const chapter = subject?.chapters.find(({ courses }) =>
        courses.some(({ id }) => id === page.courseId),
      )
      const summary = chapter?.courses.find(({ id }) => id === page.courseId)
      if (subject === undefined || chapter === undefined || summary === undefined) return ''
      const linked = new Set(course?.linkedCourses)
      const related = catalog.subjects
        .flatMap(({ chapters }) => chapters.flatMap(({ courses }) => courses))
        .filter(({ id }) => id !== summary.id && linked.has(id))
      const neighbours = chapter.courses.filter(({ id }) => id !== summary.id && !linked.has(id))
      const depths = new Map(course?.toc.map(({ anchor, depth }) => [anchor, depth]))
      return main([
        `<p>${link(subjectAddress(subject.id), subject.name)} · ${escapeHtml(chapter.name)}</p>`,
        heading(1, summary.title),
        paragraph(summary.summary),
        ...(course?.sections ?? []).flatMap((section) => [
          section.heading === null
            ? ''
            : heading((depths.get(section.anchor ?? '') ?? 1) + 1, section.heading),
          paragraph(section.text),
        ]),
        related.length === 0 ? '' : heading(2, 'Cours liés') + courseLinks(related),
        neighbours.length === 0
          ? ''
          : heading(2, 'Dans le même chapitre') + courseLinks(neighbours),
      ])
    }
    default:
      // Its content comes from elsewhere than the catalog: only what it is about.
      return metadata?.indexed
        ? main([heading(1, metadata.shareTitle), paragraph(metadata.description ?? null)])
        : ''
  }
}

/** Puts the body in the element the application mounts on. */
export function withReadableBody(page: string, body: string): string {
  if (body === '') return page
  if (!page.includes(EMPTY_MOUNT_POINT)) {
    throw new Error(`La page ne contient pas ${EMPTY_MOUNT_POINT}.`)
  }
  return page.replace(EMPTY_MOUNT_POINT, () => `<div id="app">${body}</div>`)
}

function main(parts: readonly string[]): string {
  return `<main class="readable-text">${parts.filter((part) => part !== '').join('\n')}</main>`
}

function heading(level: number, text: string): string {
  const tag = `h${Math.min(level, 6)}`
  return text === '' ? '' : `<${tag}>${escapeHtml(text)}</${tag}>`
}

function paragraph(text: string | null): string {
  return text ? `<p>${escapeHtml(text)}</p>` : ''
}

function list(items: readonly string[]): string {
  return items.length === 0 ? '' : `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"]/g, (character) => HTML_ESCAPES[character] ?? character)
}

const HTML_ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
}
