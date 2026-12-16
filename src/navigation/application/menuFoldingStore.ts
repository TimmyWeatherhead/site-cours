/**
 * Port: where the last branch the visitor unfolded in the side menu is kept
 * between two visits. The browser implementation is in infrastructure/;
 * tests use one in memory.
 */
import type { MenuBranch } from '../domain/menuFolding.ts'

export interface MenuFoldingStore {
  loadLastUnfolded(): MenuBranch
  saveLastUnfolded(branch: MenuBranch): void
}
