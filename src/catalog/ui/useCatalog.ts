/** The catalog for a page that lists courses, with what to show while it loads or fails. */
import { computed, ref } from 'vue'
import { browseCatalog, type BrowseCatalogResult } from '../application/browseCatalog.ts'
import { useContentRepository } from './contentRepository.ts'

type CatalogState = BrowseCatalogResult | { status: 'loading' } | { status: 'error' }

export function useCatalog() {
  const repository = useContentRepository()
  const state = ref<CatalogState>({ status: 'loading' })
  function load() {
    state.value = { status: 'loading' }
    browseCatalog(repository).then(
      (result) => (state.value = result),
      () => (state.value = { status: 'error' }),
    )
  }
  load()
  const catalog = computed(() => (state.value.status === 'found' ? state.value.catalog : undefined))
  return { state, catalog, load }
}
