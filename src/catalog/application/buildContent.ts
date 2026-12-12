/**
 * Builds the content of the site from the course directory: reads the
 * folders and courses, assembles the catalog, renders each course, copies
 * its images, and writes `catalog.json` and `courses/<id>.json`.
 *
 * It never stops on an imperfect course: every problem becomes a warning
 * with its file, and the warnings of reading, assembling and rendering are
 * concatenated in that order. A draft is read and rendered, so its warnings
 * show, but nothing of it is written.
 */
import { assembleCatalog, type CatalogWarning, type CourseEntry } from '../domain/catalog.ts'
import { readCourse, type Course, type CourseWarningCode } from '../domain/course.ts'
import { readCredits, type Credits } from '../domain/credits.ts'
import { readFolderMetadata, type FolderMetadata } from '../domain/folderMetadata.ts'
import { readFrontMatter } from '../domain/frontMatter.ts'
import { createLevelScale, type LevelScale } from '../domain/levels.ts'
import { locateCourse, type CourseLocation } from '../domain/location.ts'
import { slugify } from '../domain/slug.ts'
import {
  CATALOG_FILE,
  courseContentPath,
  SEARCH_INDEX_FILE,
  toCatalogDocument,
  toCourseDocument,
  toSearchIndexDocument,
  type CatalogDocument,
} from './contentDocuments.ts'
import { linkedCourseId, resolveCourseLink, resolveImage } from './contentPaths.ts'
import { readingWords } from '../domain/readingTime.ts'
import {
  readingMinutesFor,
  speedFor,
  type ReadingSettings,
} from '../../reading/domain/readingSpeed.ts'
import { DEFAULT_SITE_CONFIG } from '../../config/siteConfig.ts'
import {
  readGlossary,
  type GlossaryEntry,
  type GlossaryWarningCode,
} from '../../reading/domain/glossary.ts'
import {
  createGradeScale,
  findGrade,
  type GradeScale,
  type GradeWarningCode,
} from '../../reading/domain/grades.ts'
import { prerequisiteLinks } from '../../reading/domain/prerequisites.ts'
import { GLOSSARY_FILE, GRADES_FIELD } from '../../reading/domain/readingRules.ts'
import {
  READING_GUIDE_FILE,
  toReadingGuideDocument,
  type GuideCourseInput,
} from '../../reading/application/readingGuide.ts'
import { readCareerProfiles, type CareerWarningCode } from '../../careers/domain/careerProfiles.ts'
import { CAREERS_FILE } from '../../careers/domain/careerRules.ts'
import { CAREER_GUIDE_FILE, toCareerGuideDocument } from '../../careers/application/careerGuide.ts'
import {
  readPromptLibrary,
  type PromptLibraryWarningCode,
} from '../../prompts/domain/promptLibrary.ts'
import { PROMPTS_FILE } from '../../prompts/domain/promptRules.ts'
import {
  PROMPTS_DOCUMENT_FILE,
  toPromptsDocument,
  type PromptBuildWarningCode,
} from '../../prompts/application/promptsDocument.ts'
import { SITE_VERSION_FILE, toSiteVersion } from '../../updates/application/siteVersion.ts'
import type { PublishedCourse, SiteVersion } from '../../updates/domain/releaseNotes.ts'
import {
  readOfficialSources,
  type OfficialSource,
  type OfficialSourceWarningCode,
} from '../../sources/domain/officialSources.ts'
import { OFFICIAL_SOURCES_FILE } from '../../sources/domain/officialSourceRules.ts'
import { PATH_CHAPTER_ID } from '../domain/pageKind.ts'
import type { ContentWriter } from './ports/contentWriter.ts'
import type { CourseSource } from './ports/courseSource.ts'
import type { MarkdownRenderer, RenderWarningCode, SectionText } from './ports/markdownRenderer.ts'

export type BuildWarningCode =
  | CourseWarningCode
  | CatalogWarning['code']
  | RenderWarningCode
  | 'missing-image'
  | 'duplicate-image-name'
  | GradeWarningCode
  | GlossaryWarningCode
  | CareerWarningCode
  | 'unknown-career-course'
  | PromptLibraryWarningCode
  | PromptBuildWarningCode
  | OfficialSourceWarningCode

export interface BuildWarning {
  /** File or folder concerned, relative to the content directory. */
  readonly file: string
  readonly code: BuildWarningCode
  /** 1-based line in the file; 1 when the problem has no precise line. */
  readonly line: number
  readonly detail: string
}

export interface BuildContentInput {
  readonly source: CourseSource
  readonly renderer: MarkdownRenderer
  readonly writer: ContentWriter
  /** ISO 8601 date written in catalog.json, given so that tests are stable. */
  readonly generatedAt: string
  /** Paces of reading and time to think (config/site.json); the defaults otherwise. */
  readonly reading?: ReadingSettings
  /**
   * The code of the site being built (its last commit): given, the build also
   * writes `version.json`, which the installed application reads to announce
   * a new publication (« Nouveautés »).
   */
  readonly site?: SiteVersion['site']
  /**
   * Why a prompt of prompts.md holds a secret (config/secret-patterns.json),
   * one reason per secret; such a prompt is never published. None by default.
   */
  readonly findSecrets?: (text: string) => readonly string[]
}

const FOLDER_FILE = 'index.md'
const IGNORED_FILES = ['readme.md']
const LEVELS_FIELD = 'niveaux'
const MARKDOWN_FILE = /\.md$/i

export async function buildContent(
  input: BuildContentInput,
): Promise<{ catalog: CatalogDocument; warnings: BuildWarning[] }> {
  const { source, writer } = input
  const reading = input.reading ?? DEFAULT_SITE_CONFIG.reading
  const warnings: BuildWarning[] = []
  const markdownFiles = (await source.listFiles()).filter((path) => MARKDOWN_FILE.test(path)).sort()

  const { folders, scale, credits, site, grades } = await readFolders(
    source,
    markdownFiles,
    warnings,
  )
  const glossary = await readGlossaryFile(source, markdownFiles, grades, warnings)
  const officialSources = await readOfficialSourcesFile(source, warnings)
  const read = await readCourses(source, markdownFiles, scale, warnings)
  const courses = read.courses

  const assembled = assembleCatalog({ courses, folders, levels: read.scale })
  warnings.push(...assembled.warnings)

  const published = new Map<string, { entry: CourseEntry; location: CourseLocation }>()
  const publishedCourses = new Map<string, PublishedCourse>()
  for (const subject of assembled.catalog.subjects) {
    for (const chapter of subject.chapters) {
      for (const entry of chapter.courses) {
        published.set(entry.path, { entry, location: { subject: subject.id, chapter: chapter.id } })
      }
    }
  }
  const courseIdByFile = new Map([...published].map(([path, { entry }]) => [path, entry.id]))
  const copiedImages = new Map<string, string>()
  const sectionsById = new Map<string, readonly SectionText[]>()
  const guideCourses: (GuideCourseInput & { file: string })[] = []

  for (const { path, course } of courses) {
    const target = published.get(path)
    const location = target?.location ?? draftLocation(path, course)
    if (location === undefined) continue

    const rendered = input.renderer.render(course.body, course.bodyFirstLine, {
      resolveImage: (src) => resolveImage(path, location, src)?.publishedPath,
      resolveLink: (href) => {
        const link = resolveCourseLink(path, href, courseIdByFile)
        return typeof link === 'object' ? link.href : link
      },
      ...(officialSources === undefined ? {} : { officialSources }),
    })
    warnings.push(...rendered.warnings.map((warning) => ({ file: path, ...warning })))

    for (const image of rendered.images) {
      const resolved = resolveImage(path, location, image.source)
      if (resolved === undefined) continue
      const problem = (code: BuildWarningCode) =>
        warnings.push({ file: path, code, line: image.line, detail: image.source })
      if (!(await source.exists(resolved.sourceFile))) {
        problem('missing-image')
        continue
      }
      if (target === undefined) continue
      const alreadyCopied = copiedImages.get(resolved.publishedPath)
      if (alreadyCopied === undefined) {
        copiedImages.set(resolved.publishedPath, resolved.sourceFile)
        await writer.copyFile(resolved.sourceFile, resolved.publishedPath)
      } else if (alreadyCopied !== resolved.sourceFile) {
        problem('duplicate-image-name')
      }
    }

    if (target !== undefined) {
      const updatedAt = (await source.lastModified?.(path)) ?? null
      publishedCourses.set(target.entry.id, {
        id: target.entry.id,
        title: course.title,
        updatedAt,
        path: target.location.chapter === PATH_CHAPTER_ID,
      })
      const words = readingWords(rendered.sections)
      const minutes = readingMinutesFor(
        words,
        speedFor(course.grade, grades, reading),
        reading.reflectionMargin,
      )
      await writer.writeJson(
        courseContentPath(target.entry.id),
        toCourseDocument(target.entry, rendered, updatedAt, minutes),
      )
      sectionsById.set(target.entry.id, rendered.sections)
      guideCourses.push({
        file: path,
        id: target.entry.id,
        title: course.title,
        ...(course.grade === undefined ? {} : { grade: course.grade }),
        prerequisites: prerequisiteLinks(course.body).flatMap(
          (href) => linkedCourseId(path, href, courseIdByFile) ?? [],
        ),
        words,
      })
    }
  }

  const catalog = toCatalogDocument(assembled.catalog, input.generatedAt, credits, site)
  await writer.writeJson(CATALOG_FILE, catalog)
  // Published courses only, in catalog order (the order of `published`).
  const searchEntries = [...published.values()].map(({ entry }) => ({
    id: entry.id,
    sections: sectionsById.get(entry.id) ?? [],
  }))
  await writer.writeJson(SEARCH_INDEX_FILE, toSearchIndexDocument(searchEntries))

  const guide = toReadingGuideDocument({ scale: grades, reading, courses: guideCourses, glossary })
  for (const { courseId, grade } of guide.unknownGrades) {
    const file = guideCourses.find((course) => course.id === courseId)?.file ?? courseId
    warnings.push({ file, code: 'unknown-grade', line: 1, detail: grade })
  }
  await writer.writeJson(READING_GUIDE_FILE, guide.document)
  if (input.site !== undefined) {
    // In catalog order, like the search index.
    const courses = [...published.values()].flatMap(
      ({ entry }) => publishedCourses.get(entry.id) ?? [],
    )
    await writer.writeJson(SITE_VERSION_FILE, toSiteVersion({ site: input.site, courses }))
  }
  await writeCareerGuide(
    input,
    markdownFiles,
    grades,
    assembled.catalog,
    guideCourses,
    courseIdByFile,
    warnings,
  )
  await writePromptLibrary(input, markdownFiles, courseIdByFile, warnings)
  return { catalog, warnings }
}

/**
 * Reads the index.md files: the level scale, the credits and the site's own
 * name and description at the root, the folder metadata elsewhere.
 */
async function readFolders(
  source: CourseSource,
  markdownFiles: readonly string[],
  warnings: BuildWarning[],
): Promise<{
  folders: Map<string, FolderMetadata>
  scale: LevelScale
  credits: Credits
  site: FolderMetadata
  grades: GradeScale
}> {
  const folders = new Map<string, FolderMetadata>()
  let scale: LevelScale = { levels: [] }
  let credits: Credits = {}
  let site: FolderMetadata = {}
  let grades: GradeScale = { grades: [] }

  for (const path of markdownFiles.filter((file) => fileName(file) === FOLDER_FILE)) {
    const { fields, warnings: frontMatterWarnings } = readFrontMatter(await source.readText(path))
    warnings.push(...frontMatterWarnings.map((warning) => ({ file: path, ...warning })))
    const folder = path.split('/').slice(0, -1).map(slugify).join('/')
    const isRoot = folder === ''

    if (isRoot) {
      const levels = createLevelScale(fields.get(LEVELS_FIELD))
      scale = levels.scale
      warnings.push(...levels.warnings.map((warning) => ({ file: path, line: 1, ...warning })))
      const years = createGradeScale(fields.get(GRADES_FIELD))
      grades = years.scale
      warnings.push(...years.warnings.map((warning) => ({ file: path, line: 1, ...warning })))
      const read = readCredits(fields)
      credits = read.credits
      warnings.push(...read.warnings.map((warning) => ({ file: path, line: 1, ...warning })))
    }
    const { metadata, warnings: metadataWarnings } = readFolderMetadata(fields, { isRoot })
    warnings.push(...metadataWarnings.map((warning) => ({ file: path, line: 1, ...warning })))
    if (isRoot) site = metadata
    else folders.set(folder, metadata)
  }
  return { folders, scale, credits, site, grades }
}

/** Reads the shared glossary at the root of the content directory, when there is one. */
async function readGlossaryFile(
  source: CourseSource,
  markdownFiles: readonly string[],
  grades: GradeScale,
  warnings: BuildWarning[],
): Promise<GlossaryEntry[]> {
  const path = markdownFiles.find((file) => isGlossary(file))
  if (path === undefined) return []
  const read = readGlossary(await source.readText(path), grades)
  warnings.push(...read.warnings.map((warning) => ({ file: path, ...warning })))
  return read.entries
}

/**
 * Reads the registry of the official texts, when the content directory has
 * one: the « Programme officiel » line of each course links to its texts.
 */
async function readOfficialSourcesFile(
  source: CourseSource,
  warnings: BuildWarning[],
): Promise<readonly OfficialSource[] | undefined> {
  if (!(await source.exists(OFFICIAL_SOURCES_FILE))) return undefined
  const read = readOfficialSources(await source.readText(OFFICIAL_SOURCES_FILE))
  warnings.push(
    ...read.warnings.map((warning) => ({ file: OFFICIAL_SOURCES_FILE, line: 1, ...warning })),
  )
  return read.sources
}

function isGlossary(path: string): boolean {
  return path.toLowerCase() === GLOSSARY_FILE
}

function isCareers(path: string): boolean {
  return path.toLowerCase() === CAREERS_FILE
}

function isPromptLibrary(path: string): boolean {
  return path.toLowerCase() === PROMPTS_FILE
}

/** Writes the prompt library of the « Prompts » page, when the content has a prompts.md. */
async function writePromptLibrary(
  input: BuildContentInput,
  markdownFiles: readonly string[],
  courseIdByFile: ReadonlyMap<string, string>,
  warnings: BuildWarning[],
): Promise<void> {
  const path = markdownFiles.find((file) => isPromptLibrary(file))
  if (path === undefined) return
  const read = readPromptLibrary(await input.source.readText(path))
  warnings.push(...read.warnings.map((warning) => ({ file: path, ...warning })))
  const prompts = await toPromptsDocument({
    groups: read.groups,
    // The agents live in a hidden folder (.claude/agents), never listed: each is read by its path.
    readText: async (file) =>
      (await input.source.exists(file)) ? input.source.readText(file) : undefined,
    courseIdOf: (file) => courseIdByFile.get(file),
    findSecrets: input.findSecrets ?? (() => []),
  })
  warnings.push(...prompts.warnings.map((warning) => ({ file: path, ...warning })))
  await input.writer.writeJson(PROMPTS_DOCUMENT_FILE, prompts.document)
}

/** Writes the career guide of the « Métiers » tab, when the content has career profiles. */
async function writeCareerGuide(
  input: BuildContentInput,
  markdownFiles: readonly string[],
  grades: GradeScale,
  catalog: ReturnType<typeof assembleCatalog>['catalog'],
  guideCourses: readonly GuideCourseInput[],
  courseIdByFile: ReadonlyMap<string, string>,
  warnings: BuildWarning[],
): Promise<void> {
  const path = markdownFiles.find((file) => isCareers(file))
  if (path === undefined) return
  const read = readCareerProfiles(await input.source.readText(path), grades)
  warnings.push(...read.warnings.map((warning) => ({ file: path, ...warning })))
  const subjectOf = new Map(
    catalog.subjects.flatMap((subject) =>
      subject.chapters.flatMap((chapter) =>
        chapter.courses.map((entry) => [entry.id, subject.id] as const),
      ),
    ),
  )
  const rankOf = (grade: string | undefined) =>
    grade === undefined ? null : (findGrade(grades, grade)?.rank ?? null)
  const careers = toCareerGuideDocument({
    grades: grades.grades,
    subjects: catalog.subjects.map(({ id, name }) => ({ id, name })),
    courses: guideCourses.map((course) => ({
      id: course.id,
      title: course.title,
      gradeRank: rankOf(course.grade),
      prerequisites: course.prerequisites,
      subject: subjectOf.get(course.id) ?? '',
    })),
    profiles: read.profiles,
    resolve: (href) => linkedCourseId(path, href, courseIdByFile),
  })
  for (const href of careers.unresolved) {
    warnings.push({ file: path, code: 'unknown-career-course', line: 1, detail: href })
  }
  await input.writer.writeJson(CAREER_GUIDE_FILE, careers.document)
}

/** Reads every course file; the scale grows with the unknown levels courses use. */
async function readCourses(
  source: CourseSource,
  markdownFiles: readonly string[],
  initialScale: LevelScale,
  warnings: BuildWarning[],
): Promise<{ courses: { path: string; course: Course }[]; scale: LevelScale }> {
  const courses: { path: string; course: Course }[] = []
  let scale = initialScale

  for (const path of markdownFiles) {
    const name = fileName(path)
    if (
      name === FOLDER_FILE ||
      IGNORED_FILES.includes(name) ||
      isGlossary(path) ||
      isCareers(path) ||
      isPromptLibrary(path)
    )
      continue
    const read = readCourse(path.split('/').pop() ?? path, await source.readText(path), scale)
    scale = read.scale
    warnings.push(...read.warnings.map((warning) => ({ file: path, ...warning })))
    if (read.course) courses.push({ path, course: read.course })
  }
  return { courses, scale }
}

/** Where a draft would go, so that its images resolve as they will once published. */
function draftLocation(path: string, course: Course): CourseLocation | undefined {
  return course.draft ? locateCourse(path, course).location : undefined
}

function fileName(path: string): string {
  return (path.split('/').pop() ?? path).toLowerCase()
}
