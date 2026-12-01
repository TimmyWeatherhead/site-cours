/**
 * How the search page gets the search (V04, V05): the composition root (main.ts)
 * provides it, tests provide a fake one.
 */
import { inject, type InjectionKey } from 'vue'
import type { SearchCoursesResult, SearchFilters } from '../application/searchCourses.ts'

export type CourseSearch = (query: string, filters: SearchFilters) => Promise<SearchCoursesResult>

export const courseSearchKey: InjectionKey<CourseSearch> = Symbol('courseSearch')

export function useCourseSearch(): CourseSearch {
  const search = inject(courseSearchKey)
  if (search === undefined) throw new Error('No course search provided')
  return search
}
