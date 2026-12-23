import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const print = readFileSync('src/app/styles/print.css', 'utf8')
const main = readFileSync('src/main.ts', 'utf8')

describe('printed course (point 4)', () => {
  it('is loaded with the rest of the style', () => {
    expect(main).toContain("import './app/styles/print.css'")
  })

  it('keeps only the course on paper', () => {
    for (const part of [
      '.site-header',
      '.site-sidebar',
      '.site-footer',
      '.toc',
      '.course-actions',
    ]) {
      expect(print).toContain(part)
    }
    expect(print).toMatch(/display: none !important/)
  })

  it('writes out the links leaving the site, and wraps the code', () => {
    expect(print).toContain(".course-content a[href^='http']::after")
    expect(print).toContain("content: ' (' attr(href) ')'")
    expect(print).toMatch(/white-space: pre-wrap !important/)
  })
})
