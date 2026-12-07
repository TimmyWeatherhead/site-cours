import { describe, expect, it } from 'vitest'
import { readPromptLibrary } from '../promptLibrary.ts'

const LIBRARY = `# Prompts

Texte libre avant le premier groupe.

## Recréer le site

- description : Le prompt qui recrée ce site.
- prompt : [Créer le site](informatique/prompt/site.md)

## Agents IA

- description : Les agents de Claude Code.
- en-tête : garder
- prompt : [Agent prof](.claude/agents/prof.md)
- prompt : [Agent sources](.claude/agents/sources.md)
`

describe('readPromptLibrary', () => {
  it('reads the groups in the order of the file, with their prompts as written', () => {
    const { groups, warnings } = readPromptLibrary(LIBRARY)
    expect(warnings).toEqual([])
    expect(groups).toEqual([
      {
        id: 'recreer-le-site',
        name: 'Recréer le site',
        description: 'Le prompt qui recrée ce site.',
        keepFrontMatter: false,
        prompts: [{ title: 'Créer le site', path: 'informatique/prompt/site.md', line: 8 }],
      },
      {
        id: 'agents-ia',
        name: 'Agents IA',
        description: 'Les agents de Claude Code.',
        keepFrontMatter: true,
        prompts: [
          { title: 'Agent prof', path: '.claude/agents/prof.md', line: 14 },
          { title: 'Agent sources', path: '.claude/agents/sources.md', line: 15 },
        ],
      },
    ])
  })

  it('keeps the front matter only when the group says « garder »', () => {
    const text = LIBRARY.replace('en-tête : garder', 'en-tête : retirer')
    expect(readPromptLibrary(text).groups.map((group) => group.keepFrontMatter)).toEqual([
      false,
      false,
    ])
  })

  it('reads the keys without accents or case', () => {
    const text = LIBRARY.replace('- en-tête : garder', '- En-tete : Garder')
    expect(readPromptLibrary(text).groups[1]?.keepFrontMatter).toBe(true)
  })

  it('skips an unknown key, a line without key and a prompt without link, with a warning on its line', () => {
    const text = LIBRARY.replace(
      '- description : Les agents',
      '- format : x\n- Les agents',
    ).replace('- prompt : [Agent sources](.claude/agents/sources.md)', '- prompt : Agent sources')
    const { groups, warnings } = readPromptLibrary(text)
    expect(warnings.map(({ code, line }) => ({ code, line }))).toEqual([
      { code: 'unknown-prompt-key', line: 12 },
      { code: 'invalid-prompt-line', line: 13 },
      { code: 'invalid-prompt-link', line: 16 },
    ])
    expect(groups[1]?.prompts.map((prompt) => prompt.title)).toEqual(['Agent prof'])
  })

  it('skips a group without prompt, with a warning', () => {
    const { groups, warnings } = readPromptLibrary(`## Vide\n\n- description : Rien.\n`)
    expect(groups).toEqual([])
    expect(warnings).toEqual([{ code: 'empty-prompt-group', line: 1, detail: 'Vide' }])
  })
})
