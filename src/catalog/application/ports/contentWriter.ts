/**
 * Port: the output directory of the build, read by the site. Paths are
 * relative to its root and use `/`; missing folders are created.
 */
export interface ContentWriter {
  writeJson(path: string, value: unknown): Promise<void>
  /** Copies a file of the content directory into the output directory. */
  copyFile(sourcePath: string, publishedPath: string): Promise<void>
}
