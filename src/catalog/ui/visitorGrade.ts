/**
 * School year of the visitor: the one whose courses the list shows and the
 * search starts from. Kept in the browser only, under a key Timmy's home page
 * (repository TimmyWeatherhead.github.io) writes too. It is not the year of
 * « Lire au niveau » (readerGrade.ts), which adapts the text of a course.
 * Null: every year.
 */
import { ref, type Ref } from 'vue'

export const VISITOR_GRADE_STORAGE_KEY = 'site-cours.classe'

/** The part of `localStorage` used here, replaced in tests. */
export type VisitorGradeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function readVisitorGrade(storage: VisitorGradeStorage): string | null {
  try {
    return storage.getItem(VISITOR_GRADE_STORAGE_KEY)
  } catch {
    return null
  }
}

export function saveVisitorGrade(storage: VisitorGradeStorage, gradeId: string | null): void {
  try {
    if (gradeId === null) storage.removeItem(VISITOR_GRADE_STORAGE_KEY)
    else storage.setItem(VISITOR_GRADE_STORAGE_KEY, gradeId)
  } catch {
    // Storage refused: the choice lasts until the page closes.
  }
}

function browserStorage(): VisitorGradeStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

let shared: Ref<string | null> | undefined

/** The year chosen, shared by the pages; choosing one saves it. */
export function useVisitorGrade(): {
  gradeId: Readonly<Ref<string | null>>
  choose: (gradeId: string | null) => void
} {
  const storage = browserStorage()
  shared ??= ref(storage ? readVisitorGrade(storage) : null)
  const gradeId = shared
  return {
    gradeId,
    choose(next) {
      gradeId.value = next
      if (storage) saveVisitorGrade(storage, next)
    },
  }
}
