/**
 * Port: where the site reads the content written by the build
 * (catalog.json and courses/<id>.json). A loading failure (network, missing
 * file) is thrown; the page shows it as an error.
 */
import type { CatalogDocument, CourseDocument } from '../contentDocuments.ts'

export interface ContentRepository {
  loadCatalog(): Promise<CatalogDocument>
  /** @param contentPath the course's `contentPath`, relative to catalog.json. */
  loadCourse(contentPath: string): Promise<CourseDocument>
}
