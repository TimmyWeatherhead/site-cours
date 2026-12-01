/**
 * Rhythm of the header logo: each shape is held for the next number of the
 * Fibonacci sequence in seconds (1, 1, 2, 3, 5… up to 144), then the sequence
 * starts again. An even count of holds brings the logo back to the cube.
 */
import { easeInOut } from '../favicon/faviconMorph.ts'

export function fibonacciUpTo(limit: number): number[] {
  const numbers = [1, 1]
  for (;;) {
    const next = (numbers[numbers.length - 1] ?? 0) + (numbers[numbers.length - 2] ?? 0)
    if (next > limit) return numbers
    numbers.push(next)
  }
}

export const LOGO_HOLDS_MS: readonly number[] = fibonacciUpTo(144).map((seconds) => seconds * 1000)

/** 0 for the cube, 1 for the sphere, `elapsedMs` into the cycle of `holdsMs`. */
export function logoProgressAt(
  elapsedMs: number,
  holdsMs: readonly number[],
  changeMs: number,
): number {
  const loop = holdsMs.reduce((sum, hold) => sum + hold + changeMs, 0)
  let moment = ((elapsedMs % loop) + loop) % loop
  for (const [index, hold] of holdsMs.entries()) {
    const from = index % 2
    if (moment < hold) return from
    if (moment < hold + changeMs) {
      const changed = easeInOut((moment - hold) / changeMs)
      return from === 0 ? changed : 1 - changed
    }
    moment -= hold + changeMs
  }
  return 0
}

/** `current` moved toward `target` by at most `step`. */
export function approach(current: number, target: number, step: number): number {
  if (Math.abs(target - current) <= step) return target
  return current + Math.sign(target - current) * step
}
