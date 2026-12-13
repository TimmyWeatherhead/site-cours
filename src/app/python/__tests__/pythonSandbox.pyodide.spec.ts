// @vitest-environment node
/**
 * The import guard, run in the real Pyodide of the site (the one copied
 * under pyodide/ at build time), as a course block runs in the worker.
 */
import { loadPyodide, type PyodideInterface } from 'pyodide'
import { beforeAll, describe, expect, it } from 'vitest'
import sandboxJson from '../../../../config/python-sandbox.json'
import { importGuardSource, readPythonSandbox } from '../domain/pythonSandbox.ts'

const LOAD_TIME = 60_000
let python: PyodideInterface

/** Runs `code` with fresh course names, guarded, and gives what it printed or the error. */
async function runCourse(code: string): Promise<string> {
  const names = python.globals.get('dict')()
  names.set('__name__', '__main__')
  const output: string[] = []
  python.setStdout({ batched: (line) => output.push(line) })
  python.runPython(importGuardSource(readPythonSandbox(sandboxJson).sandbox.blockedModules), {
    globals: names,
  })
  try {
    await python.runPythonAsync(code, { globals: names, filename: '<cours>' })
    return output.join('\n')
  } catch (error) {
    const lines = String(error).trimEnd().split('\n')
    return lines[lines.length - 1] ?? ''
  } finally {
    names.destroy()
  }
}

describe('the Python of a course, in Pyodide', () => {
  beforeAll(async () => {
    python = await loadPyodide()
  }, LOAD_TIME)

  it('still imports and uses the modules of the courses', async () => {
    expect(await runCourse('import math, json\nprint(math.sqrt(16), json.dumps([1]))')).toBe(
      '4.0 [1]',
    )
    expect(await runCourse('from fractions import Fraction\nprint(Fraction(1, 3) * 3)')).toBe('1')
  })

  it.each([
    'import js',
    'from js import fetch',
    'import pyodide.http',
    'from pyodide.ffi import to_js',
    'import micropip',
    'import sys',
    'import importlib',
    'import builtins',
    '__import__("js")',
    'exec("import js")',
  ])('refuses « %s »', async (code) => {
    expect(await runCourse(code)).toMatch(/^ImportError: .*n'est pas permis/)
  })
})
