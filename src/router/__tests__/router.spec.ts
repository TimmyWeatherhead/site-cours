import { describe, expect, it } from 'vitest'
import router from '../index.ts'

describe('router', () => {
  it('gives the whole path after /cours/ to the course page as its id', () => {
    const route = router.resolve('/cours/informatique/python/poo')
    expect(route.name).toBe('course')
    expect(route.params.id).toBe('informatique/python/poo')
  })
})
