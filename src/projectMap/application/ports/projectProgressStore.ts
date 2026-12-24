/** Port: where the documents ticked as done are kept between two visits. */
import type { ProjectProgress } from '../../domain/projectProgress.ts'

export interface ProjectProgressStore {
  load(): ProjectProgress
  save(progress: ProjectProgress): void
}
