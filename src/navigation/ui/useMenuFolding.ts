/**
 * The folding of the side menu (menuFolding.ts), kept between two visits
 * through a MenuFoldingStore: the browser one unless a test replaces it.
 */
import { shallowRef } from 'vue'
import type { MenuFoldingStore } from '../application/menuFoldingStore.ts'
import {
  foldBranch,
  foldingOnArrival,
  isOpen,
  revealBranch,
  unfoldBranch,
  type MenuBranch,
  type MenuFolding,
} from '../domain/menuFolding.ts'
import {
  browserMenuFoldingStore,
  localMenuFoldingStorage,
} from '../infrastructure/browserMenuFoldingStore.ts'

let store: MenuFoldingStore | null | undefined

/** Replaces the store (tests), or goes back to the browser one with null. */
export function useMenuFoldingStore(replacement: MenuFoldingStore | null): void {
  store = replacement ?? undefined
}

function currentStore(): MenuFoldingStore | null {
  if (store === undefined) {
    const storage = localMenuFoldingStorage()
    store = storage ? browserMenuFoldingStore(storage) : null
  }
  return store
}

export function useMenuFolding() {
  const folding = shallowRef<MenuFolding>(
    foldingOnArrival(undefined, currentStore()?.loadLastUnfolded() ?? []),
  )
  return {
    isOpen: (branch: MenuBranch) => isOpen(folding.value, branch),
    /** Unfolds the branch of the page being read. */
    reveal(branch: MenuBranch | undefined) {
      folding.value = revealBranch(folding.value, branch)
    },
    /** The visitor folds or unfolds an entry; the last branch unfolded is kept. */
    toggle(branch: MenuBranch) {
      folding.value = isOpen(folding.value, branch)
        ? foldBranch(folding.value, branch)
        : unfoldBranch(folding.value, branch)
      currentStore()?.saveLastUnfolded(folding.value.lastUnfolded)
    },
  }
}
