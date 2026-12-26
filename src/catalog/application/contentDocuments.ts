/**
 * Contract of the content files written by the build and read by the site.
 *
 * - `catalog.json`: the whole catalog without course bodies, loaded when the
 *   site starts (a few kB for 100 courses).
 * - `courses/<course id>.json`: one rendered course, loaded when it is opened.
 *
 * Keys are English (stable technical contract), values come from the courses.
 * An absent value is `null`, never a missing key, so the reader can rely on
 * the shape. The versions of a course are the courses of its chapter with
 * the same `series`, ordered by level. `schemaVersion` changes when the format changes in a way an
 * already deployed site could not read.
 */
import type { Catalog, CourseEntry } from '../domain/catalog.ts'
import type { Credits } from '../domain/credits.ts'
import type { FolderMetadata } from '../domain/folderMetadata.ts'
import { findGrade, type GradeScale } from '../../reading/domain/grades.ts'
import { readingMinutes } from '../domain/readingTime.ts'
import type { RenderedCourse, SectionText, TocEntry } from './ports/markdownRenderer.ts'

export const CONTENT_SCHEMA_VERSION = 1

/** Folder of the site, at its root, that holds the content written by the build. */
export const CONTENT_FOLDER = 'content'

/** Name of the catalog file, at the root of the content folder. */
export const CATALOG_FILE = 'catalog.json'
/** File of the content folder that holds the text searched by visitors (V04). */
export const SEARCH_INDEX_FILE = 'search-index.json'

export interface LevelDocument {
  readonly id: string
  readonly label: string
}

/** A school year the courses are written for: `bac-1`, `BAC+1`. */
export interface GradeDocument {
  readonly id: string
  readonly name: string
}

export interface CourseSummaryDocument {
  readonly id: string
  /** Stable reference of the course; missing from a catalog built before it. */
  readonly reference?: string | null
  readonly title: string
  readonly summary: string | null
  readonly tags: readonly string[]
  readonly level: { readonly min: string; readonly max: string } | null
  /** School year of the course; null for several or none, missing from a catalog built before it. */
  readonly grade?: string | null
  readonly series: string | null
  /** Path of the course file, relative to catalog.json. */
  readonly contentPath: string
}

export interface ChapterDocument {
  readonly id: string
  readonly name: string
  readonly description: string | null
  readonly courses: readonly CourseSummaryDocument[]
}

export interface SubjectDocument {
  readonly id: string
  readonly name: string
  readonly description: string | null
  readonly chapters: readonly ChapterDocument[]
}

export interface CatalogDocument {
  readonly schemaVersion: number
  /** ISO 8601 date of the build. */
  readonly generatedAt: string
  /** Name of the site: `nom` of the root index.md. */
  readonly name: string | null
  /** What the site offers: `description` of the root index.md. */
  readonly description: string | null
  /** To whom the courses are attributed (V16). */
  readonly author: string | null
  /** Licence of the courses (V16). */
  readonly licence: string | null
  /** Level scale, easiest first. */
  readonly levels: readonly LevelDocument[]
  /** School years, easiest first; missing from a catalog built before them. */
  readonly grades?: readonly GradeDocument[]
  readonly subjects: readonly SubjectDocument[]
}

export interface CourseDocument {
  readonly schemaVersion: number
  readonly id: string
  readonly toc: readonly TocEntry[]
  readonly html: string
  /** Minutes to read the course (7B); missing from a course built before it. */
  readonly readingMinutes?: number
  /** ISO 8601 date of the last change of the course file (7B), or null when unknown. */
  readonly updatedAt?: string | null
}

/**
 * `search-index.json`: the plain text of every section of the published
 * courses, loaded at the first search only. Titles, tags and levels are not
 * repeated here: the site joins each entry with the catalog by its id.
 */
export interface SearchIndexDocument {
  readonly schemaVersion: number
  readonly courses: readonly SearchEntryDocument[]
}

export interface SearchEntryDocument {
  readonly id: string
  readonly sections: readonly SectionText[]
}

export function toSearchIndexDocument(
  courses: readonly SearchEntryDocument[],
): SearchIndexDocument {
  return { schemaVersion: CONTENT_SCHEMA_VERSION, courses }
}

export function courseContentPath(courseId: string): string {
  return `courses/${courseId}.json`
}

export function toCatalogDocument(
  catalog: Catalog,
  generatedAt: string,
  credits: Credits = {},
  site: Pick<FolderMetadata, 'name' | 'description'> = {},
  scale: GradeScale = { grades: [] },
): CatalogDocument {
  return {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    generatedAt,
    name: site.name ?? null,
    description: site.description ?? null,
    author: credits.author ?? null,
    licence: credits.licence ?? null,
    levels: catalog.levels.map((level) => ({ id: level.id, label: level.name })),
    grades: scale.grades.map(({ id, name }) => ({ id, name })),
    subjects: catalog.subjects.map((subject) => ({
      id: subject.id,
      name: subject.name,
      description: subject.description ?? null,
      chapters: subject.chapters.map((chapter) => ({
        id: chapter.id,
        name: chapter.name,
        description: chapter.description ?? null,
        courses: chapter.courses.map((course) => toCourseSummary(course, scale)),
      })),
    })),
  }
}

export function toCourseDocument(
  course: CourseEntry,
  rendered: Pick<RenderedCourse, 'html' | 'toc' | 'sections'>,
  updatedAt: string | null = null,
  /** Reading time at the pace of the course's year; 200 words a minute otherwise. */
  minutes: number = readingMinutes(rendered.sections),
): CourseDocument {
  return {
    schemaVersion: CONTENT_SCHEMA_VERSION,
    id: course.id,
    toc: rendered.toc,
    html: rendered.html,
    readingMinutes: minutes,
    updatedAt,
  }
}

function toCourseSummary(course: CourseEntry, scale: GradeScale): CourseSummaryDocument {
  return {
    id: course.id,
    reference: course.reference ?? null,
    title: course.title,
    summary: course.summary ?? null,
    tags: course.tags,
    level: course.level ? { min: course.level.from.id, max: course.level.to.id } : null,
    grade: course.grade === undefined ? null : (findGrade(scale, course.grade)?.id ?? null),
    series: course.series ?? null,
    contentPath: courseContentPath(course.id),
  }
}
