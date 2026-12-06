/**
 * School year chosen by the visitor in « Lire au niveau », kept in the browser
 * only (no account), shared by every course page. Null: each course is read at
 * its own level.
 */
import { ref, type Ref } from 'vue'

export const READER_GRADE_STORAGE_KEY = 'site-cours.classe-de-lecture'

/** The part of `localStorage` used here, replaced in tests. */
export type GradeStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function readReaderGrade(storage: GradeStorage): string | null {
  try {
    return storage.getItem(READER_GRADE_STORAGE_KEY)
  } catch {
    return null
  }
}

export function saveReaderGrade(storage: GradeStorage, grade: string | null): void {
  try {
    if (grade === null) storage.removeItem(READER_GRADE_STORAGE_KEY)
    else storage.setItem(READER_GRADE_STORAGE_KEY, grade)
  } catch {
    // Storage refused: the choice lasts until the page closes.
  }
}

function browserStorage(): GradeStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

let shared: Ref<string | null> | undefined

/** The year chosen, shared by the pages; setting it saves it. */
export function useReaderGrade(): {
  grade: Readonly<Ref<string | null>>
  choose: (grade: string | null) => void
} {
  const storage = browserStorage()
  shared ??= ref(storage ? readReaderGrade(storage) : null)
  const grade = shared
  return {
    grade,
    choose(next) {
      grade.value = next
      if (storage) saveReaderGrade(storage, next)
    },
  }
}
