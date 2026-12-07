/**
 * How the « Prompts » page gets the prompt library: the composition root
 * (main.ts) provides the HTTP adapter.
 */
import { inject, type InjectionKey } from 'vue'
import type { PromptsSource } from '../application/ports/promptsSource.ts'

export const promptsSourceKey: InjectionKey<PromptsSource> = Symbol('promptsSource')

export function usePromptsSource(): PromptsSource | undefined {
  return inject(promptsSourceKey, undefined)
}
