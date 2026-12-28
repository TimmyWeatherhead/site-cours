/**
 * Metadata written in the head of each pre-generated page (see
 * staticPages.ts): the title of the browser tab and of the search result,
 * the description shown under it, the canonical address and the Open Graph
 * tags read by the previews of shared links (LinkedIn, Discord...).
 *
 * Everything comes from the catalog: a course is described by its title and
 * `resume`, a subject by its name and `description`, the home page by the
 * `description` of the root index.md. The search page and the
 * error page are kept out of search engines (`noindex`). The tab title
 * follows the one the site sets once loaded (pageTitle.ts): `<page> · <site>`.
 * The description read by search engines is shortened (searchDescription).
 */
import type { CatalogDocument } from './contentDocuments.ts'
import { gradeTitle } from './gradeCourses.ts'
import { countCourses } from './filterCatalog.ts'
import type { StaticPage } from './staticPages.ts'
import { robotsDirectives, TDM_RESERVATION } from '../../protection/domain/aiOptOut.ts'

export interface PageMetadata {
  /** Title of the tab and of the search result. */
  readonly title: string
  /** Title of the preview of a shared link, without the site's name. */
  readonly shareTitle: string
  readonly description?: string
  /** Text of the preview of a shared link, when it is not the description. */
  readonly shareDescription?: string
  /** Image of that preview; the one of the site when none is named. */
  readonly image?: keyof typeof SHARE_IMAGES
  /** Address of the page relative to the site: `cours/informatique/uml/uml2`. */
  readonly path: string
  /** Open Graph type: a course is an article, any other page the website. */
  readonly type: 'article' | 'website'
  /** False for a page search engines should not list. */
  readonly indexed: boolean
}

export interface SiteIdentity {
  readonly name: string
  /** Public address of the site, ending with `/`; without it, no address is written. */
  readonly url?: string
}

/**
 * Images of the preview of a shared link, at the root of the site (1.91:1
 * ratio; chosen by Timmy on 2026-12-28): the courses with the
 * industrial project, and the phases of a project for the page that professionals come for. Timmy's home
 * page shows the first one too.
 */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const
export const SHARE_IMAGES = {
  site: {
    file: 'partage.png',
    alt: 'Timmy Weatherhead : des cours gratuits et les étapes d’un projet industriel',
  },
  project: {
    file: 'partage-projet-industriel.png',
    alt: 'Les étapes d’un projet industriel, du besoin à la mise en service',
  },
} as const

/** The words of the previews; Timmy's home page has the same, without the number of courses. */
const homeShare = (courseCount: number) => ({
  shareTitle: 'Timmy Weatherhead\u00a0: cours et projet industriel',
  shareDescription: `${courseCount} cours de la 3e à bac\u00a0+5, et les documents d’un projet industriel, étape par étape. Gratuit et sans compte.`,
})
const PROJECT_MAP_SHARE = {
  shareTitle: 'Projet industriel\u00a0: qui écrit quoi, étape par étape',
  shareDescription:
    'Les documents d’un projet, du besoin à la mise en service\u00a0: qui les écrit, qui les valide et dans quel ordre.',
  image: 'project',
} as const

/** Search results show about this many characters of a description. */
export const SEARCH_DESCRIPTION_LENGTH = 160
/** Below this, whole sentences say too little: the next one is cut instead. */
const SHORTEST_DESCRIPTION = 70

const SEARCH_TITLE = 'Recherche'
const NOT_FOUND_TITLE = 'Page introuvable'
const LEGAL_TITLE = 'Mentions légales'
const REVIEW_TITLE = 'Réviser'
const TRAINING_TITLE = "S'entraîner"
const PATHS_TITLE = 'Parcours'
const CAREERS_TITLE = 'Métiers'
const PROJECT_MAP_TITLE = 'Projet industriel'
const PATHS_DESCRIPTION =
  'Les parcours de chaque matière : par où commencer et dans quel ordre lire.'
const TRAINING_DESCRIPTION =
  'Des exercices tirés des cours, un par un, avec leur solution : choisis ta classe, ta matière et la difficulté.'
const CAREERS_DESCRIPTION =
  'Les cours utiles à un métier, selon le secteur, la fonction et le poste choisis.'
const PROJECT_MAP_DESCRIPTION =
  'Les documents d’un projet industriel, du besoin à la fin de la garantie : lesquels, qui les écrit et dans quel ordre.'

export function pageMetadata(
  page: StaticPage,
  catalog: CatalogDocument,
  siteName: string,
): PageMetadata {
  const path = page.file.replace(/(?:^|\/)index\.html$|\.html$/, '')
  const titled = (name: string): Pick<PageMetadata, 'title' | 'shareTitle'> => ({
    title: `${name} · ${siteName}`,
    shareTitle: name,
  })

  switch (page.kind) {
    case 'course': {
      const course = catalog.subjects
        .flatMap((subject) => subject.chapters.flatMap((chapter) => chapter.courses))
        .find((candidate) => candidate.id === page.courseId)
      return {
        ...titled(course?.title ?? page.courseId),
        ...described(course?.summary),
        path,
        type: 'article',
        indexed: true,
      }
    }
    case 'subject': {
      const subject = catalog.subjects.find((candidate) => candidate.id === page.subjectId)
      return {
        ...titled(subject?.name ?? page.subjectId),
        ...described(subject?.description),
        path,
        type: 'website',
        indexed: true,
      }
    }
    case 'grade': {
      const grade = catalog.grades?.find((candidate) => candidate.id === page.gradeId)
      const name = grade?.name ?? page.gradeId
      return {
        ...titled(gradeTitle(name)),
        description: `Tous les cours de ${name}, rangés par matière.`,
        path,
        type: 'website',
        indexed: true,
      }
    }
    case 'home':
      return {
        title: siteName,
        ...homeShare(catalog.subjects.reduce((sum, subject) => sum + countCourses(subject), 0)),
        ...described(catalog.description),
        path,
        type: 'website',
        indexed: true,
      }
    case 'paths':
      return {
        ...titled(PATHS_TITLE),
        description: PATHS_DESCRIPTION,
        path,
        type: 'website',
        indexed: true,
      }
    case 'careers':
      return {
        ...titled(CAREERS_TITLE),
        description: CAREERS_DESCRIPTION,
        path,
        type: 'website',
        indexed: true,
      }
    case 'project-map':
      return {
        ...titled(PROJECT_MAP_TITLE),
        ...PROJECT_MAP_SHARE,
        description: PROJECT_MAP_DESCRIPTION,
        path,
        type: 'website',
        indexed: true,
      }
    case 'search':
      return { ...titled(SEARCH_TITLE), path, type: 'website', indexed: false }
    case 'review':
      return { ...titled(REVIEW_TITLE), path, type: 'website', indexed: false }
    case 'training':
      return {
        ...titled(TRAINING_TITLE),
        description: TRAINING_DESCRIPTION,
        path,
        type: 'website',
        indexed: true,
      }
    case 'legal':
      return { ...titled(LEGAL_TITLE), path, type: 'website', indexed: false }
    case 'not-found':
      return { ...titled(NOT_FOUND_TITLE), path, type: 'website', indexed: false }
  }
}

/** The tags of the head, one per line, indented like the page built by Vite. */
export function renderMetadata(metadata: PageMetadata, site: SiteIdentity): string {
  const address = site.url === undefined ? undefined : `${site.url}${metadata.path}`
  const meta = (key: 'name' | 'property', name: string, content: string): string =>
    `<meta ${key}="${name}" content="${escapeHtml(content)}">`

  const shared = metadata.shareDescription ?? metadata.description
  const image = SHARE_IMAGES[metadata.image ?? 'site']

  const tags = [
    `<title>${escapeHtml(metadata.title)}</title>`,
    metadata.description === undefined
      ? undefined
      : meta('name', 'description', searchDescription(metadata.description)),
    meta('name', 'robots', robotsDirectives(metadata.indexed)),
    meta('name', TDM_RESERVATION.name, TDM_RESERVATION.content),
    metadata.indexed && address !== undefined
      ? `<link rel="canonical" href="${escapeHtml(address)}">`
      : undefined,
    meta('property', 'og:type', metadata.type),
    meta('property', 'og:site_name', site.name),
    meta('property', 'og:title', metadata.shareTitle),
    shared === undefined ? undefined : meta('property', 'og:description', shared),
    address === undefined ? undefined : meta('property', 'og:url', address),
    // The image needs a public address too.
    ...(site.url === undefined
      ? []
      : [
          meta('property', 'og:image', `${site.url}${image.file}`),
          meta('property', 'og:image:width', String(SHARE_IMAGE_SIZE.width)),
          meta('property', 'og:image:height', String(SHARE_IMAGE_SIZE.height)),
          meta('property', 'og:image:alt', image.alt),
          meta('name', 'twitter:card', 'summary_large_image'),
        ]),
  ]
  return tags.filter((tag) => tag !== undefined).join('\n    ')
}

/**
 * The start of a description that fits in a search result: its first whole
 * sentences, else its first words followed by `…`.
 */
export function searchDescription(text: string): string {
  if (text.length <= SEARCH_DESCRIPTION_LENGTH) return text
  const sentences = [...text.matchAll(/[.!?](?=\s)/g)]
    .map((end) => end.index + 1)
    .filter((end) => end >= SHORTEST_DESCRIPTION && end <= SEARCH_DESCRIPTION_LENGTH)
  const lastSentence = sentences[sentences.length - 1]
  if (lastSentence !== undefined) return text.slice(0, lastSentence)
  const words = text.slice(0, SEARCH_DESCRIPTION_LENGTH).replace(/\s+\S*$/, '')
  return `${words.replace(/[\s,;:.(«–-]+$/, '')}…`
}

/** Puts the tags in place of the `<title>` of the page. */
export function withMetadata(page: string, tags: string): string {
  const title = /<title>[^<]*<\/title>/
  if (!title.test(page)) throw new Error('La page ne contient pas de balise <title>.')
  return page.replace(title, () => tags)
}

/** Reads the site's name from the `<title>` of the page built by Vite. */
export function siteNameOf(page: string): string | undefined {
  return /<title>([^<]*)<\/title>/.exec(page)?.[1]?.trim()
}

/** Reads the language of the pages from `<html lang="...">`. */
export function languageOf(page: string): string | undefined {
  return /<html[^>]*\slang="([^"]+)"/.exec(page)?.[1]
}

function described(text: string | null | undefined): Pick<PageMetadata, 'description'> {
  return text ? { description: text } : {}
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
