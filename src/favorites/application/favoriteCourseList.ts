/**
 * The favorite courses as the visitor sees them: title and subject of each,
 * last starred first, among the courses still published.
 */

/** The part of the catalog read here. */
export interface CatalogSubjects {
  readonly subjects: readonly {
    readonly id: string
    readonly name: string
    readonly chapters: readonly {
      readonly courses: readonly { readonly id: string; readonly title: string }[]
    }[]
  }[]
}

export interface FavoriteCourseLine {
  readonly id: string
  readonly title: string
  readonly subject: string
}

export function favoriteCourseList(
  catalog: CatalogSubjects,
  favoritesAmong: (published: ReadonlySet<string>) => readonly string[],
): FavoriteCourseLine[] {
  const lines = new Map<string, FavoriteCourseLine>()
  for (const subject of catalog.subjects)
    for (const chapter of subject.chapters)
      for (const course of chapter.courses)
        lines.set(course.id, { id: course.id, title: course.title, subject: subject.name })
  return favoritesAmong(new Set(lines.keys())).flatMap((id) => {
    const line = lines.get(id)
    return line ? [line] : []
  })
}
