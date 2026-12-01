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
}
