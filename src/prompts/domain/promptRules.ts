/**
 * Conventions of the prompt library of the content directory, the only place
 * where these French words live. The author writes them in `prompts.md`; the
 * code reads them from here (the checker of the course repository reads the
 * same words from its tools/format-rules.json, section « prompts »).
 */

/** File of the prompt library, at the root of the content directory. */
export const PROMPTS_FILE = 'prompts.md'

/** Keys of the « - key : value » lines of a group. */
export const PROMPT_KEYS = {
  description: 'description',
  frontMatter: 'en-tête',
  prompt: 'prompt',
} as const

/** Values of the « en-tête » line: keep the front matter of the files, or drop it (default). */
export const FRONT_MATTER_VALUES = { keep: 'garder', drop: 'retirer' } as const

/** Fields of a file's front matter that give its summary, in order of preference. */
export const SUMMARY_FIELDS = ['resume', 'description'] as const
