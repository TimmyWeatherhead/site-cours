import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

/** Every page a visitor can open, except the errors and the maintenance. */
const PAGES = [
  'src/app/courses/CoursesPage.vue',
  'src/app/legal/LegalPage.vue',
  'src/app/review/ReviewPage.vue',
  'src/app/subject/SubjectPage.vue',
  'src/app/training/TrainingPage.vue',
  'src/careers/ui/CareersPage.vue',
  'src/catalog/ui/CourseTools.vue',
  'src/catalog/ui/PathsPage.vue',
  'src/catalog/ui/SearchPage.vue',
  'src/projectMap/ui/ProjectMapPage.vue',
]

describe('every page can be shared', () => {
  it.each(PAGES)('%s has one share button', (page) => {
    expect(readFileSync(page, 'utf8').match(/<ShareButton/g)).toHaveLength(1)
  })
})
