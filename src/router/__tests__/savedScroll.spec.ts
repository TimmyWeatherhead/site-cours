import { afterEach, describe, expect, it, vi } from 'vitest'
import { waitUntilReachable } from '../savedScroll.ts'

afterEach(() => vi.useRealTimers())

describe('waitUntilReachable', () => {
  it('resolves at once when the page already reaches the saved position', async () => {
    await expect(
      waitUntilReachable(
        500,
        () => 2000,
        () => 800,
      ),
    ).resolves.toBeUndefined()
  })

  it('waits for the text to load, then resolves', async () => {
    vi.useFakeTimers()
    let height = 900
    let done = false
    void waitUntilReachable(
      1500,
      () => height,
      () => 800,
    ).then(() => (done = true))
    await vi.advanceTimersByTimeAsync(200)
    expect(done).toBe(false)
    height = 3000
    await vi.advanceTimersByTimeAsync(60)
    expect(done).toBe(true)
  })

  it('gives up after a short wait when the page stays short', async () => {
    vi.useFakeTimers()
    let done = false
    void waitUntilReachable(
      5000,
      () => 900,
      () => 800,
    ).then(() => (done = true))
    await vi.advanceTimersByTimeAsync(2100)
    expect(done).toBe(true)
  })
})
