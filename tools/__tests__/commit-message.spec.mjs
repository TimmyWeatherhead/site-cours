import { describe, expect, it } from 'vitest'
import { commitMessageProblems } from '../lib/commit-message.mjs'

describe('commitMessageProblems', () => {
  it('accepts a Conventional Commits header', () => {
    expect(commitMessageProblems('feat(catalog): add course search\n\nBody.\n')).toEqual([])
  })

  it('accepts merge, revert and fixup headers as Git writes them', () => {
    expect(commitMessageProblems("Merge branch 'main' into topic")).toEqual([])
    expect(commitMessageProblems('Revert "feat: add search"')).toEqual([])
    expect(commitMessageProblems('fixup! feat: add search')).toEqual([])
  })

  it('rejects a header without a type', () => {
    expect(commitMessageProblems('Add course search')).toEqual(['header'])
  })

  it('rejects a description longer than 72 characters', () => {
    expect(commitMessageProblems(`fix: ${'a'.repeat(73)}`)).toEqual(['header'])
  })

  it('rejects a co-author trailer: the owner is the only author', () => {
    const message = 'fix: keep progress\n\nCo-Authored-By: Someone <someone@example.com>\n'
    expect(commitMessageProblems(message)).toEqual(['co-author'])
  })

  it('rejects a co-author trailer whatever its case', () => {
    expect(commitMessageProblems('fix: a\n\nco-authored-by: Someone <s@example.com>')).toEqual([
      'co-author',
    ])
  })

  it('rejects a session link trailer', () => {
    const message = 'fix: a\n\nClaude-Session: https://claude.ai/code/session_1\n'
    expect(commitMessageProblems(message)).toEqual(['co-author'])
  })

  it('reports every problem of a message', () => {
    expect(commitMessageProblems('Add search\n\nCo-authored-by: S <s@example.com>')).toEqual([
      'header',
      'co-author',
    ])
  })
})
