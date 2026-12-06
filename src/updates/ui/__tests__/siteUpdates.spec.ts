import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { SiteVersion } from '../../domain/releaseNotes.ts'
import { UPDATE_RULES } from '../../domain/updateRules.ts'
import { atStart, startSiteUpdates, type UpdateDevice } from '../siteUpdates.ts'

const course = (id: string, updatedAt: string) => ({ id, title: id, updatedAt, path: false })
const v1: SiteVersion = {
  version: 'v1',
  site: { commit: 's1', date: null },
  courses: [course('a', '1')],
}
const v2: SiteVersion = {
  version: 'v2',
  site: { commit: 's1', date: null },
  courses: [course('a', '2'), course('b', '2')],
}

describe('atStart', () => {
  it('shows nothing on a first visit', () => {
    expect(atStart({ shown: v1, seen: undefined, pending: undefined })).toEqual({ kind: 'hidden' })
  })

  it('tells what changed since the last visit', () => {
    expect(atStart({ shown: v2, seen: v1, pending: undefined })).toMatchObject({
      kind: 'visit',
      notes: { count: 2 },
    })
  })

  it('says the update failed when the application still shows the old publication', () => {
    expect(atStart({ shown: v1, seen: v1, pending: 'v2' })).toEqual({ kind: 'failed' })
    expect(atStart({ shown: v2, seen: v2, pending: 'v2' })).toEqual({ kind: 'hidden' })
  })
})

function memoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
    clear: () => values.clear(),
    key: () => null,
    get length() {
      return values.size
    },
  }
}

describe('startSiteUpdates', () => {
  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  function device(online: SiteVersion[], overrides: Partial<UpdateDevice> = {}) {
    const answers = [...online]
    const storage = memoryStorage()
    return {
      installed: true,
      load: vi.fn<() => Promise<SiteVersion | undefined>>(() =>
        Promise.resolve(answers.length > 1 ? answers.shift() : answers[0]),
      ),
      storage,
      page: Object.assign(new EventTarget(), { visibilityState: 'visible' }),
      reload: vi.fn<() => void>(),
      refreshWorker: vi.fn<() => Promise<void>>(() => Promise.resolve()),
      setBadge: vi.fn<(count: number) => void>(),
      ...overrides,
      store: storage,
    }
  }

  it('does nothing in a browser tab: only the installed application announces', async () => {
    const tab = device([v1, v2], { installed: false })
    const updates = startSiteUpdates(tab)
    await vi.advanceTimersByTimeAsync(UPDATE_RULES.checkEveryMinutes * 60_000)
    expect(tab.load).not.toHaveBeenCalled()
    expect(updates.sheet.value).toEqual({ kind: 'hidden' })
  })

  it('offers to update when a newer publication goes online, with a badge', async () => {
    const app = device([v1, v2])
    const updates = startSiteUpdates(app)
    await vi.advanceTimersByTimeAsync(UPDATE_RULES.checkEveryMinutes * 60_000)
    expect(updates.sheet.value).toMatchObject({ kind: 'update', notes: { count: 2 } })
    expect(app.setBadge).toHaveBeenLastCalledWith(2)

    updates.later()
    expect(updates.sheet.value).toEqual({ kind: 'hidden' })

    await updates.update()
    expect(app.store.getItem(UPDATE_RULES.pendingStorageKey)).toBe('v2')
    expect(app.refreshWorker).toHaveBeenCalled()
    expect(app.reload).toHaveBeenCalled()
    updates.stop()
  })

  it('remembers the publication seen, and clears the badge once read', async () => {
    const app = device([v2])
    app.store.setItem(UPDATE_RULES.seenStorageKey, JSON.stringify({ schemaVersion: 1, ...v1 }))
    const updates = startSiteUpdates(app)
    await vi.advanceTimersByTimeAsync(0)
    expect(updates.sheet.value).toMatchObject({ kind: 'visit' })
    updates.dismiss()
    expect(updates.sheet.value).toEqual({ kind: 'hidden' })
    expect(app.setBadge).toHaveBeenLastCalledWith(0)
    expect(JSON.parse(app.store.getItem(UPDATE_RULES.seenStorageKey)!)).toMatchObject({
      version: 'v2',
    })
    updates.stop()
  })
})
