/**
 * The place shown by the side menu (menuPlace.ts), kept between two visits
 * through a MenuPlaceStore: the browser one unless a test replaces it.
 */
import { readonly, shallowRef } from 'vue'
import type { MenuPlaceStore } from '../application/menuPlaceStore.ts'
import { MENU_TOP, type MenuPlace } from '../domain/menuPlace.ts'
import {
  browserMenuPlaceStore,
  localMenuPlaceStorage,
} from '../infrastructure/browserMenuPlaceStore.ts'

let store: MenuPlaceStore | null | undefined

/** Replaces the store (tests), or goes back to the browser one with null. */
export function useMenuPlaceStore(replacement: MenuPlaceStore | null): void {
  store = replacement ?? undefined
}

function currentStore(): MenuPlaceStore | null {
  if (store === undefined) {
    const storage = localMenuPlaceStorage()
    store = storage ? browserMenuPlaceStore(storage) : null
  }
  return store
}

export function useMenuPlace() {
  const place = shallowRef<MenuPlace>(currentStore()?.loadPlace() ?? MENU_TOP)
  return {
    place: readonly(place),
    /** Shows the place of the page being read; a page outside the subjects changes nothing. */
    follow(current: MenuPlace | undefined) {
      if (current) place.value = current
    },
    /** The visitor goes to another place of the menu, which is kept. */
    goTo(chosen: MenuPlace) {
      place.value = chosen
      currentStore()?.savePlace(chosen)
    },
  }
}
