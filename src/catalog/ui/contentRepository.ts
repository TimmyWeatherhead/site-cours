/**
 * How pages get the content repository: the composition root (main.ts)
 * provides the HTTP adapter, tests provide a fake one.
 */
import { inject, type InjectionKey } from 'vue'
import type { ContentRepository } from '../application/ports/contentRepository.ts'

export const contentRepositoryKey: InjectionKey<ContentRepository> = Symbol('contentRepository')

export function useContentRepository(): ContentRepository {
  const repository = inject(contentRepositoryKey)
  if (repository === undefined) throw new Error('No content repository provided')
  return repository
}
