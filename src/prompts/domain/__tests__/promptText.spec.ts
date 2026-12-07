import { describe, expect, it } from 'vitest'
import { promptSummary, publishedPromptText } from '../promptText.ts'

const COURSE = `---
titre: Prompt de rédaction
resume: Le prompt à donner à une IA pour écrire un cours.
---

> **Mode d'emploi** : colle tout ce document.

# Ta mission

Tu rédiges des cours.
`

const AGENT = `---
name: prof
description: "Réécrit chaque cours comme un professeur."
model: claude-opus-5-5
---

# Agent prof
`

const GUIDE = `# Guide de rédaction des cours

Ce guide dit **comment écrire un cours** pour qu'il parle comme un professeur.
Il sert à tous les cours.

## 1. Les sources
`

describe('publishedPromptText', () => {
  it('drops the front matter of a course page: the visitor copies only the prompt', () => {
    expect(publishedPromptText(COURSE, false)).toBe(
      "> **Mode d'emploi** : colle tout ce document.\n\n# Ta mission\n\nTu rédiges des cours.\n",
    )
  })

  it('keeps the whole file of an agent of Claude Code, front matter included', () => {
    expect(publishedPromptText(AGENT, true)).toBe(AGENT)
  })

  it('writes the lines with « \\n » only', () => {
    expect(publishedPromptText('# A\r\n\r\nB\r\n', false)).toBe('# A\n\nB\n')
  })
})

describe('promptSummary', () => {
  it('takes the summary of a course (« resume »)', () => {
    expect(promptSummary(COURSE)).toBe('Le prompt à donner à une IA pour écrire un cours.')
  })

  it('takes the description of an agent, without its quotes', () => {
    expect(promptSummary(AGENT)).toBe('Réécrit chaque cours comme un professeur.')
  })

  it('takes otherwise the first paragraph after the title, as plain text on one line', () => {
    expect(promptSummary(GUIDE)).toBe(
      "Ce guide dit comment écrire un cours pour qu'il parle comme un professeur. Il sert à tous les cours.",
    )
  })

  it('gives null for a file without any paragraph', () => {
    expect(promptSummary('# Titre seul\n')).toBeNull()
  })
})
