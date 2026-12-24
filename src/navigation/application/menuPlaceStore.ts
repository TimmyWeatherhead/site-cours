/**
 * Port: where the last place the visitor chose in the side menu is kept
 * between two visits. The browser implementation is in infrastructure/;
 * tests use one in memory.
 */
import type { MenuPlace } from '../domain/menuPlace.ts'

export interface MenuPlaceStore {
  loadPlace(): MenuPlace
  savePlace(place: MenuPlace): void
}
