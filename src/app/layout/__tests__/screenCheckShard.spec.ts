import { describe, expect, it } from 'vitest'
import { parseShard, routesOfShard, shardNumbers } from '../screenCheckShard.ts'

const ROUTES = ['/', '/recherche', '/reviser', '/cours/a', '/cours/b', '/cours/c', '/cours/d']

describe('parseShard', () => {
  it('reads « part/count », as the CI matrix writes it', () => {
    expect(parseShard('3/8')).toEqual({ part: 3, count: 8 })
  })

  it('refuses a part outside the count, a count of zero and any other text', () => {
    for (const text of ['0/8', '9/8', '1/0', '2', 'a/b', '1.5/4', '-1/4', '']) {
      expect(() => parseShard(text)).toThrow(RangeError)
    }
  })
})

describe('routesOfShard', () => {
  it('checks every route once, whatever the number of shards', () => {
    for (let count = 1; count <= ROUTES.length + 2; count += 1) {
      const all = shardNumbers(count).flatMap((part) => routesOfShard(ROUTES, { part, count }))
      expect([...all].sort()).toEqual([...ROUTES].sort())
    }
  })

  it('deals the routes in turn, so that long courses are shared out', () => {
    expect(routesOfShard(ROUTES, { part: 1, count: 3 })).toEqual(['/', '/cours/a', '/cours/d'])
    expect(routesOfShard(ROUTES, { part: 2, count: 3 })).toEqual(['/recherche', '/cours/b'])
    expect(routesOfShard(ROUTES, { part: 3, count: 3 })).toEqual(['/reviser', '/cours/c'])
  })

  it('keeps every route in a single shard', () => {
    expect(routesOfShard(ROUTES, { part: 1, count: 1 })).toEqual(ROUTES)
  })
})

describe('shardNumbers', () => {
  it('numbers the shards from 1', () => {
    expect(shardNumbers(4)).toEqual([1, 2, 3, 4])
  })
})
