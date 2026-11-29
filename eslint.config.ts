import { globalIgnores } from 'eslint/config'
import type { Linter } from 'eslint'
import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import pluginVue from 'eslint-plugin-vue'
import pluginVitest from '@vitest/eslint-plugin'
import pluginOxlint from 'eslint-plugin-oxlint'
import skipFormatting from 'eslint-config-prettier/flat'

/**
 * Architecture rules for the layered / DDD structure of `src/`.
 * Dependencies point inwards: ui -> application -> domain.
 * Infrastructure implements the interfaces declared by the domain.
 * A bounded context never imports from another context.
 */
const contexts = ['catalog', 'study', 'exercises']

const forbiddenLayers: Record<string, string[]> = {
  domain: ['application', 'infrastructure', 'ui'],
  application: ['infrastructure', 'ui'],
  infrastructure: ['ui'],
  ui: ['infrastructure'],
}

const frameworkFreeLayers = ['domain', 'application']
const browserGlobals = [
  'window',
  'document',
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'navigator',
]

const architectureRules: Linter.Config[] = contexts.flatMap((context) =>
  Object.entries(forbiddenLayers).map(([layer, forbidden]): Linter.Config => {
    const frameworkFree = frameworkFreeLayers.includes(layer)
    return {
      name: `architecture/${context}/${layer}`,
      files: [`src/${context}/${layer}/**/*.{ts,vue}`],
      rules: {
        'no-restricted-imports': [
          'error',
          {
            paths: frameworkFree
              ? ['vue', 'vue-router'].map((name) => ({
                  name,
                  message: `The ${layer} layer must stay framework-free.`,
                }))
              : [],
            patterns: [
              ...forbidden.map((other) => ({
                group: [`**/${other}/**`],
                message: `The ${layer} layer must not depend on the ${other} layer.`,
              })),
              ...contexts
                .filter((other) => other !== context)
                .map((other) => ({
                  group: [`**/${other}/**`],
                  message: `The "${context}" context must not import from "${other}".`,
                })),
            ],
          },
        ],
        ...(frameworkFree
          ? { 'no-restricted-globals': ['error', ...browserGlobals] as Linter.RuleEntry }
          : {}),
      },
    }
  }),
)

export default defineConfigWithVueTs(
  {
    name: 'app/files-to-lint',
    files: ['**/*.{vue,ts,mts,tsx}'],
  },

  globalIgnores(['**/dist/**', '**/dist-ssr/**', '**/coverage/**']),

  ...pluginVue.configs['flat/essential'],
  vueTsConfigs.recommended,

  {
    ...pluginVitest.configs.recommended,
    files: ['src/**/__tests__/*'],
  },

  ...architectureRules,

  ...pluginOxlint.buildFromOxlintConfigFile('.oxlintrc.json'),

  skipFormatting,
)
