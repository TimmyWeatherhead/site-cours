/** Messages between the page and the Python worker (pythonWorker.ts). */
export interface PythonRequest {
  readonly id: number
  readonly code: string
  /**
   * The blocks of one course share their names, as the cells of a notebook:
   * a class defined in one block can be used in the next. Another session
   * (another course) starts from empty names.
   */
  readonly session: string
  /** Address of the copy of Pyodide in the site, ending with `/`. */
  readonly indexURL: string
}

export interface PythonResult {
  readonly id: number
  readonly ok: boolean
  /** What the program printed. */
  readonly output: string
  /** The traceback of the error, if any. */
  readonly error?: string | null
  /** Python could not be loaded (network, old browser). */
  readonly unavailable?: boolean
}
