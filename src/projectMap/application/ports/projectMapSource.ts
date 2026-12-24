/** Port: where the map of the documents of a project comes from. */
import type { DocumentMap } from '../../domain/documentMap.ts'

export interface ProjectMapSource {
  loadProjectMap(): Promise<DocumentMap>
}
