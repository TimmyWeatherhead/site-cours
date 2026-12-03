/**
 * Port: the content directory the build reads (the clone of the course
 * repository). Paths are relative to its root and use `/`.
 */
export interface CourseSource {
  /** Every file of the directory, at any depth. */
  listFiles(): Promise<readonly string[]>
  readText(path: string): Promise<string>
  /** Whether a file exists, to check the images a course uses. */
  exists(path: string): Promise<boolean>
  /**
   * ISO 8601 date of the last change of a file (its last commit), or null
   * when the directory keeps no history. Optional: without it, no date.
   */
  lastModified?(path: string): Promise<string | null>
}
