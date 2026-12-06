import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SiteVersion } from '../../domain/releaseNotes.ts'
import { watchForUpdates } from '../updateWatch.ts'

const version = (name: string): SiteVersion => ({
  version: name,
  site: { commit: name, date: null },
  courses: [],
})

describe('watchForUpdates', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  function setup(answers: (SiteVersion | undefined)[]) {
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' })
    const load = vi.fn<() => Promise<SiteVersion | undefined>>(() =>
      Promise.resolve(answers.shift()),
    )
    const onNewer = vi.fn<(shown: SiteVersion, online: SiteVersion) => void>()
    const watch = watchForUpdates({ load, onNewer, everyMs: 1000, page })
    return { page, load, onNewer, watch }
  }

  it('takes the publication shown at start as its baseline', async () => {
    const { watch, onNewer } = setup([version('a')])
    expect(await watch.baseline).toEqual(version('a'))
    expect(onNewer).not.toHaveBeenCalled()
    watch.stop()
  })

  it('announces a newer publication found by the regular check, once', async () => {
    const { watch, onNewer } = setup([version('a'), version('a'), version('b'), version('b')])
    await watch.baseline
    await vi.advanceTimersByTimeAsync(1000)
    expect(onNewer).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(1000)
    expect(onNewer).toHaveBeenCalledWith(version('a'), version('b'))
    await vi.advanceTimersByTimeAsync(1000)
    expect(onNewer).toHaveBeenCalledTimes(1)
    watch.stop()
  })

  it('checks again when the visitor comes back to the application', async () => {
    const { watch, page, load, onNewer } = setup([version('a'), version('b')])
    await watch.baseline
    page.visibilityState = 'hidden'
    page.dispatchEvent(new Event('visibilitychange'))
    expect(load).toHaveBeenCalledTimes(1)
    page.visibilityState = 'visible'
    page.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
    expect(onNewer).toHaveBeenCalledWith(version('a'), version('b'))
    watch.stop()
  })

  it('announces nothing offline, and stops checking once stopped', async () => {
    const { watch, load, onNewer } = setup([undefined, undefined, version('b')])
    await watch.baseline
    await vi.advanceTimersByTimeAsync(1000)
    expect(onNewer).not.toHaveBeenCalled()
    watch.stop()
    await vi.advanceTimersByTimeAsync(5000)
    expect(load).toHaveBeenCalledTimes(2)
  })
})
