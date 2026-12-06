// @vitest-environment node
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

const script = fileURLToPath(new URL('../check-commits.mjs', import.meta.url))
let repo

function git(...args) {
  return execFileSync('git', args, { cwd: repo, encoding: 'utf8' })
}

function commit(message) {
  writeFileSync(join(repo, 'file.txt'), message)
  git('add', 'file.txt')
  git('commit', '-q', '--no-verify', '-m', message)
}

function check(base) {
  try {
    execFileSync('node', [script, base], { cwd: repo, encoding: 'utf8', stdio: 'pipe' })
    return 0
  } catch (error) {
    return error.status
  }
}

beforeEach(() => {
  repo = mkdtempSync(join(tmpdir(), 'commits-'))
  git('init', '-q', '-b', 'main')
  git('config', 'user.name', 'Owner')
  git('config', 'user.email', 'owner@example.com')
  git('config', 'core.hooksPath', '/dev/null')
  commit('chore: start')
})

afterEach(() => rmSync(repo, { recursive: true, force: true }))

describe('check-commits', () => {
  it('passes when every commit after the base follows the rules', () => {
    commit('feat: add a page')
    commit('fix(page): keep the title')
    expect(check('HEAD~2')).toBe(0)
  })

  it('fails when one commit has a co-author', () => {
    commit('feat: add a page\n\nCo-Authored-By: Someone <s@example.com>')
    commit('fix: keep the title')
    expect(check('HEAD~2')).toBe(1)
  })

  it('fails when one commit header is not conventional', () => {
    commit('Add a page')
    expect(check('HEAD~1')).toBe(1)
  })

  it('ignores the commits already in the base', () => {
    commit('Old style message')
    commit('feat: add a page')
    expect(check('HEAD~1')).toBe(0)
  })
})
