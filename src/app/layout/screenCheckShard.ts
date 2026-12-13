/**
 * Shares out the pages of the screen check (tools/check-screens.ts) between
 * jobs that run side by side in the CI, so that every page is still checked
 * on every screen, but in a few minutes (asked by Timmy on 2026-12-13). Each
 * job is one shard: « part/count », numbered from 1.
 */

/** One of the `count` jobs of the check, numbered from 1. */
export interface Shard {
  readonly part: number
  readonly count: number
}

const SHARD_PATTERN = /^(\d+)\/(\d+)$/

/** Reads « part/count », as the CI matrix writes it. */
export function parseShard(text: string): Shard {
  const match = SHARD_PATTERN.exec(text)
  const part = Number(match?.[1])
  const count = Number(match?.[2])
  if (!match || count < 1 || part < 1 || part > count) {
    throw new RangeError(`Lot « ${text} » invalide : écrire numéro/nombre, par exemple 3/8.`)
  }
  return { part, count }
}

/**
 * The routes this shard checks. They are dealt in turn, like cards, so that
 * the long courses, which follow one another in the catalog, are shared out.
 */
export function routesOfShard(routes: readonly string[], shard: Shard): string[] {
  return routes.filter((_, index) => index % shard.count === shard.part - 1)
}

/** The numbers of the shards, from 1 to `count`. */
export function shardNumbers(count: number): number[] {
  return Array.from({ length: count }, (_, index) => index + 1)
}
