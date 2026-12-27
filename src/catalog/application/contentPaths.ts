/**
 * Where the images and links of a course point once published.
 *
 * - An image written relative to the course (`./img/poo-classe.svg`) is
 *   copied to `media/<subject>/<chapter>/<file name>`, relative to the
 *   content root. Two images with the same file name in one chapter would
 *   collide: the build reports it (checked where the disk is reachable).
 * - A relative link to another course file (`../uml/uml2.md#acteurs`) becomes
 *   the route of that course (`/cours/informatique/uml/uml2#acteurs`).
 * External, absolute and `data:` targets are left alone.
 *
 * Paths use `/` and are relative to the content directory. No `node:path`,
 * so this code stays usable outside Node.
 */
import type { CourseLocation } from '../domain/location.ts'

export const MEDIA_FOLDER = 'media'
export const COURSE_ROUTE = '/cours'
/** Address of the search page (V04); the words searched go in `?q=`. */
export const SEARCH_ROUTE = '/recherche'
/** Address of the list of one subject's courses: `/matiere/informatique`. */
export const SUBJECT_ROUTE = '/matiere'
/** Address of the courses of one school year: `/classe/terminale`. */
export const GRADE_ROUTE = '/classe'
/** Address of the legal notice (« Mentions légales », 9). */
export const LEGAL_ROUTE = '/mentions-legales'
/** Tab « Parcours » of the home page: the path chapters of every subject. */
export const PATHS_ROUTE = '/parcours'
/** Tab « Métiers » of the home page: the courses a career needs. */
export const CAREERS_ROUTE = '/metiers'
/** Address of the map of the documents of an industrial project. */
export const PROJECT_MAP_ROUTE = '/projet-industriel'
/** Address of the « Réviser » page: progress kept in the browser (3). */
export const REVIEW_ROUTE = '/reviser'
/** Address of « S'entraîner »: exercises of the courses, one after the other. */
export const TRAINING_ROUTE = '/s-entrainer'
/** Names, in the address of « S'entraîner », the course whose bases are checked. */
export const BASES_QUERY = 'bases'

/** Names, in the address of a subject, the school year whose courses are shown. */
export const GRADE_QUERY = 'classe'

/** Start of the anchor of a chapter title on the page of its subject: `#chapitre-python`. */
export const CHAPTER_ANCHOR_PREFIX = 'chapitre-'

/** Address of the list of one subject's courses: `/matiere/informatique`. */
export function subjectAddress(subjectId: string): string {
  return `${SUBJECT_ROUTE}/${subjectId}`
}

/** Address of the courses of one school year: `/classe/bac-1`. */
export function gradeAddress(gradeId: string): string {
  return `${GRADE_ROUTE}/${gradeId}`
}

/** Anchor of a chapter title on the page of its subject. */
export function chapterAnchor(chapterId: string): string {
  return `${CHAPTER_ANCHOR_PREFIX}${chapterId}`
}

/**
 * Address of a chapter: it has no page of its own, so it is its title on the
 * page of its subject (`/matiere/informatique#chapitre-python`).
 */
export function chapterAddress(subjectId: string, chapterId: string): string {
  return `${subjectAddress(subjectId)}#${chapterAnchor(chapterId)}`
}

const NOT_RELATIVE = /^(?:[a-z][a-z0-9+.-]*:|\/|#)/i
const MARKDOWN_FILE = /\.md$/i

export function resolveImage(
  courseFile: string,
  location: CourseLocation,
  source: string,
): { sourceFile: string; publishedPath: string } | undefined {
  if (NOT_RELATIVE.test(source)) return undefined
  const sourceFile = joinRelative(courseFile, decodePath(stripQueryAndHash(source)))
  const fileName = sourceFile.split('/').pop() ?? sourceFile
  return {
    sourceFile,
    publishedPath: [MEDIA_FOLDER, location.subject, location.chapter, fileName].join('/'),
  }
}

export function resolveCourseLink(
  courseFile: string,
  href: string,
  courseIdByFile: ReadonlyMap<string, string>,
): { href: string } | 'unresolved' | undefined {
  if (NOT_RELATIVE.test(href)) return undefined
  const [target = '', anchor] = href.split('#', 2)
  if (!MARKDOWN_FILE.test(target)) return undefined

  const courseId = courseIdByFile.get(joinRelative(courseFile, decodePath(target)))
  if (courseId === undefined) return 'unresolved'
  return { href: `${COURSE_ROUTE}/${courseId}${anchor === undefined ? '' : `#${anchor}`}` }
}

/** Id of the published course that a relative link of a course leads to, if any. */
export function linkedCourseId(
  courseFile: string,
  href: string,
  courseIdByFile: ReadonlyMap<string, string>,
): string | undefined {
  if (NOT_RELATIVE.test(href)) return undefined
  const [target = ''] = href.split('#', 1)
  if (!MARKDOWN_FILE.test(target)) return undefined
  return courseIdByFile.get(joinRelative(courseFile, decodePath(target)))
}

/** Resolves `relative` against the folder of `file`, both relative to the content root. */
function joinRelative(file: string, relative: string): string {
  const parts = file.split('/').slice(0, -1)
  for (const part of relative.split('/')) {
    if (part === '..') parts.pop()
    else if (part !== '.' && part !== '') parts.push(part)
  }
  return parts.join('/')
}

function stripQueryAndHash(path: string): string {
  return path.split(/[?#]/, 1)[0] ?? ''
}

function decodePath(path: string): string {
  try {
    return decodeURI(path)
  } catch {
    return path
  }
}

/** Places inside a page that the footer leads to: the tip sheets of the page « Cours », the data of « Réviser ». */
export const TIPS_ANCHOR = 'tips'
export const SAVED_DATA_ANCHOR = 'mes-donnees'
