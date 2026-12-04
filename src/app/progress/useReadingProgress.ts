/**
 * The reading progress of the visitor (point 3), shared by every part of the
 * site that shows it (side bar, course page, home page, « Réviser » page) and
 * saved in the browser at each change.
 */
import { readonly, shallowRef, type ShallowRef } from 'vue'
import {
  forgetProgress,
  markRead,
  readProgress,
  recordReading,
  saveProgress,
  type CourseProgress,
  type ProgressStorage,
  type ReadingProgress,
} from './readingProgress.ts'

function browserStorage(): ProgressStorage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

let storage: ProgressStorage | null = null
let state: ShallowRef<ReadingProgress> | undefined

/** Replaces the storage (tests), and reads it again. */
export function useProgressStorage(replacement: ProgressStorage | null): void {
  storage = replacement
  state = undefined
}

function progressState(): ShallowRef<ReadingProgress> {
  if (!state) {
    storage ??= browserStorage()
    state = shallowRef<ReadingProgress>(storage ? readProgress(storage) : { courses: {} })
  }
  return state
}

function update(next: ReadingProgress) {
  progressState().value = next
  if (storage) saveProgress(storage, next)
}

export function useReadingProgress() {
  const progress = progressState()
  return {
    progress: readonly(progress),
    record(courseId: string, reading: { percent: number; section: CourseProgress['section'] }) {
      const next = recordReading(progress.value, courseId, reading, new Date())
      const before = progress.value.courses[courseId]
      const after = next.courses[courseId]!
      // Saved only when something a visitor would see changed.
      if (
        before?.percent !== after.percent ||
        before?.read !== after.read ||
        before?.section?.anchor !== after.section?.anchor
      ) {
        update(next)
      }
    },
    setRead(courseId: string, read: boolean) {
      update(markRead(progress.value, courseId, read, new Date()))
    },
    forget() {
      progressState().value = storage ? forgetProgress(storage) : { courses: {} }
    },
  }
}
