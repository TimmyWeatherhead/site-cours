import { describe, expect, it } from 'vitest'
import { importGuardSource, readPythonSandbox } from '../pythonSandbox.ts'

describe('readPythonSandbox', () => {
  it('reads the modules that the Python of a course may not import', () => {
    expect(readPythonSandbox({ $comment: 'note', blockedModules: ['js', 'pyodide'] })).toEqual({
      sandbox: { blockedModules: ['js', 'pyodide'] },
      problems: [],
    })
  })

  it('refuses a name that is not a module name, an empty list and unknown keys', () => {
    expect(readPythonSandbox({ blockedModules: ['js', 'os.path', 'a b'] }).problems).toEqual([
      "« blockedModules » : « a b » n'est pas un nom de module Python",
    ])
    expect(readPythonSandbox({ blockedModules: [] }).problems).toEqual([
      '« blockedModules » doit être une liste non vide de noms de modules',
    ])
    expect(readPythonSandbox({ blockedModules: ['js'], other: 1 }).problems).toEqual([
      'réglage inconnu « other » (réglages connus : blockedModules)',
    ])
    expect(readPythonSandbox('js').problems).toContain('le fichier doit contenir un objet { … }')
  })
})

describe('importGuardSource', () => {
  it('is Python that gives the course its own builtins, with an import that refuses the blocked modules', () => {
    const source = importGuardSource(['js', 'pyodide'])
    expect(source).toContain('frozenset(["js","pyodide"])')
    expect(source).toContain('__builtins__ = ')
    expect(source).toContain("n'est pas permis")
  })
})
