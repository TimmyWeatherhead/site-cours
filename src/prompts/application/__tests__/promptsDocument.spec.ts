import { describe, expect, it } from 'vitest'
import { readPromptLibrary } from '../../domain/promptLibrary.ts'
import { toPromptsDocument } from '../promptsDocument.ts'

const { groups } = readPromptLibrary(`## Écrire un cours

- description : Les prompts de rédaction.
- prompt : [Prompt des maths](mathematiques/parcours/prompt.md)

## Agents IA

- description : Les agents.
- en-tête : garder
- prompt : [Agent prof](.claude/agents/prof.md)
- prompt : [Agent fuité](.claude/agents/fuite.md)
- prompt : [Agent absent](.claude/agents/absent.md)
`)

const FILES: Record<string, string> = {
  'mathematiques/parcours/prompt.md':
    '---\ntitre: Prompt\nresume: Écrire un cours.\n---\n\n# Mission\n',
  '.claude/agents/prof.md': '---\nname: prof\ndescription: Réécrit.\n---\n\n# Agent prof\n',
  '.claude/agents/fuite.md': '# Fuite\n\nUn jeton : SECRET-123\n',
}

const input = {
  groups,
  readText: async (path: string) => FILES[path],
  courseIdOf: (path: string) =>
    path === 'mathematiques/parcours/prompt.md' ? 'mathematiques/parcours/prompt' : undefined,
  findSecrets: (text: string) => (text.includes('SECRET-') ? ['jeton de test'] : []),
}

describe('toPromptsDocument', () => {
  it('gives each group its prompts: title, summary, text to copy, file and course page', async () => {
    const { document } = await toPromptsDocument(input)
    expect(document.schemaVersion).toBe(1)
    expect(document.groups[0]).toEqual({
      id: 'ecrire-un-cours',
      name: 'Écrire un cours',
      description: 'Les prompts de rédaction.',
      prompts: [
        {
          id: 'prompt-des-maths',
          title: 'Prompt des maths',
          summary: 'Écrire un cours.',
          source: 'mathematiques/parcours/prompt.md',
          courseId: 'mathematiques/parcours/prompt',
          text: '# Mission\n',
          lines: 1,
        },
      ],
    })
    expect(document.groups[1]?.prompts[0]).toMatchObject({
      id: 'agent-prof',
      courseId: null,
      text: FILES['.claude/agents/prof.md'],
      lines: 6,
    })
  })

  it('never publishes a prompt that holds a secret, nor a missing file, and says why', async () => {
    const { document, warnings } = await toPromptsDocument(input)
    expect(document.groups[1]?.prompts.map((prompt) => prompt.title)).toEqual(['Agent prof'])
    expect(warnings).toEqual([
      { code: 'secret-in-prompt', line: 11, detail: '.claude/agents/fuite.md : jeton de test' },
      { code: 'missing-prompt-file', line: 12, detail: '.claude/agents/absent.md' },
    ])
  })

  it('gives two prompts with the same title two ids', async () => {
    const twice = readPromptLibrary(
      `## A\n\n- description : a\n- prompt : [Agent prof](.claude/agents/prof.md)\n- prompt : [Agent prof](mathematiques/parcours/prompt.md)\n`,
    ).groups
    const { document } = await toPromptsDocument({ ...input, groups: twice })
    expect(document.groups[0]?.prompts.map((prompt) => prompt.id)).toEqual([
      'agent-prof',
      'agent-prof-2',
    ])
  })
})
