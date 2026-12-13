/**
 * The guard of the Python of the courses (asked by Timmy on 2026-12-13):
 * a block « ```python run » runs in the browser of the visitor, so it must
 * not reach the browser (js, pyodide), install packages (micropip) or get
 * round the guard (sys, importlib, builtins…). The list lives in
 * config/python-sandbox.json, reserved to the admin and checked by
 * `npm run check:config`.
 *
 * This is one wall among three: the courses are checked before publication
 * (Cours, tools/check_python.py), the course gets an import that refuses
 * these modules (here), and the worker reaches its own site only
 * (networkGuard.ts).
 */
import { isObject, unknownKeys, type Fields } from '../../../config/domain/settingsFields.ts'

export interface PythonSandbox {
  /** Top-level names of the modules a course may not import. */
  readonly blockedModules: readonly string[]
}

export interface PythonSandboxReading {
  readonly sandbox: PythonSandbox
  /** Messages in French, empty when the file is valid. */
  readonly problems: readonly string[]
}

/** A Python module path: names separated by dots. */
const MODULE_NAME = /^[A-Za-z_][A-Za-z0-9_]*(?:\.[A-Za-z_][A-Za-z0-9_]*)*$/
const KEYS = ['blockedModules'] as const
const EMPTY: PythonSandbox = { blockedModules: [] }

export function readPythonSandbox(raw: unknown): PythonSandboxReading {
  if (!isObject(raw))
    return { sandbox: EMPTY, problems: ['le fichier doit contenir un objet { … }'] }
  const problems: string[] = []
  unknownKeys(raw, KEYS, '', problems)
  const blockedModules = readModules(raw, problems)
  return problems.length === 0
    ? { sandbox: { blockedModules }, problems }
    : { sandbox: EMPTY, problems }
}

function readModules(raw: Fields, problems: string[]): string[] {
  const value = raw.blockedModules
  if (!Array.isArray(value) || value.length === 0) {
    problems.push('« blockedModules » doit être une liste non vide de noms de modules')
    return []
  }
  const names: string[] = []
  for (const name of value as unknown[]) {
    if (typeof name === 'string' && MODULE_NAME.test(name)) names.push(name)
    else problems.push(`« blockedModules » : « ${String(name)} » n'est pas un nom de module Python`)
  }
  return names
}

/**
 * Python to run once in the names of a course, before its blocks: the course
 * gets its own copy of the builtins, whose `__import__` refuses the blocked
 * modules (also through `__import__(…)` and `exec`). The modules the course
 * imports keep the real builtins, so they work as usual.
 */
export function importGuardSource(blockedModules: readonly string[]): string {
  const blocked = JSON.stringify(blockedModules.map((name) => name.split('.')[0]))
  return `
def _course_builtins():
    import builtins
    blocked = frozenset(${blocked})
    real_import = builtins.__import__

    def __import__(name, globals=None, locals=None, fromlist=(), level=0):
        if level == 0 and name.partition(".")[0] in blocked:
            raise ImportError(
                "le module « " + name + " » n'est pas permis dans les exemples du cours",
                name=name,
            )
        return real_import(name, globals, locals, fromlist, level)

    names = dict(builtins.__dict__)
    names["__import__"] = __import__
    return names

__builtins__ = _course_builtins()
del _course_builtins
`
}
