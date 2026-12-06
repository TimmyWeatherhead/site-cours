/**
 * « Nouveautés » in the installed application (choice B): at start, what
 * changed since the last visit; while open, a newer publication online is
 * announced in a sheet with « Mettre à jour » and « Plus tard », and counted
 * on the icon of the application where the system allows it. If the
 * application still shows the old publication after « Mettre à jour », the
 * sheet explains how to update it by hand. A browser tab announces nothing:
 * it shows the newest publication at each visit.
 */
import { readonly, ref } from 'vue'
import { readSiteVersion } from '../application/siteVersion.ts'
import { changesBetween, type ReleaseNotes, type SiteVersion } from '../domain/releaseNotes.ts'
import { MILLISECONDS_PER_MINUTE, UPDATE_RULES } from '../domain/updateRules.ts'
import { watchForUpdates } from './updateWatch.ts'

export type UpdateSheet =
  | { readonly kind: 'hidden' }
  /** A newer publication is online. */
  | { readonly kind: 'update'; readonly notes: ReleaseNotes; readonly online: SiteVersion }
  /** What changed since the last visit, already shown. */
  | { readonly kind: 'visit'; readonly notes: ReleaseNotes }
  /** « Mettre à jour » left the old publication on screen. */
  | { readonly kind: 'failed' }

const HIDDEN: UpdateSheet = { kind: 'hidden' }

/** The sheet to show when the application starts. */
export function atStart(input: {
  shown: SiteVersion
  seen: SiteVersion | undefined
  pending: string | undefined
}): UpdateSheet {
  if (input.pending !== undefined && input.pending !== input.shown.version)
    return { kind: 'failed' }
  if (input.seen === undefined || input.seen.version === input.shown.version) return HIDDEN
  const notes = changesBetween(input.seen, input.shown)
  return notes.count === 0 ? HIDDEN : { kind: 'visit', notes }
}

/** What the application needs from the device, replaced in tests. */
export interface UpdateDevice {
  /** True in the installed application (standalone window). */
  readonly installed: boolean
  load(): Promise<SiteVersion | undefined>
  readonly storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null
  readonly page: EventTarget & { readonly visibilityState: string }
  reload(): void
  /** Asks the service worker to fetch its newest version. */
  refreshWorker(): Promise<void>
  /** Number on the icon of the application; 0 removes it. */
  setBadge(count: number): void
}

function read(storage: UpdateDevice['storage'], key: string): string | undefined {
  try {
    return storage?.getItem(key) ?? undefined
  } catch {
    return undefined
  }
}

function write(storage: UpdateDevice['storage'], key: string, value: string | undefined) {
  try {
    if (value === undefined) storage?.removeItem(key)
    else storage?.setItem(key, value)
  } catch {
    // Storage refused: the announce works for this session only.
  }
}

function readSeen(storage: UpdateDevice['storage']): SiteVersion | undefined {
  const text = read(storage, UPDATE_RULES.seenStorageKey)
  if (text === undefined) return undefined
  try {
    return readSiteVersion(JSON.parse(text))
  } catch {
    return undefined
  }
}

export function startSiteUpdates(device: UpdateDevice) {
  const sheet = ref<UpdateSheet>(HIDDEN)
  const remember = (version: SiteVersion) =>
    write(
      device.storage,
      UPDATE_RULES.seenStorageKey,
      JSON.stringify({ schemaVersion: 1, ...version }),
    )
  const showing = (next: UpdateSheet) => {
    sheet.value = next
    device.setBadge(next.kind === 'update' ? next.notes.count : 0)
  }

  if (!device.installed) {
    return { sheet: readonly(sheet), update: async () => {}, later() {}, dismiss() {}, stop() {} }
  }

  /** The newer publication announced, kept after « Plus tard ». */
  let newest: SiteVersion | undefined
  const watch = watchForUpdates({
    load: () => device.load(),
    everyMs: UPDATE_RULES.checkEveryMinutes * MILLISECONDS_PER_MINUTE,
    page: device.page,
    onNewer: (shown, online) => {
      newest = online
      const notes = changesBetween(shown, online)
      showing({ kind: 'update', notes, online })
    },
  })
  void watch.baseline.then((shown) => {
    if (shown === undefined) return
    const pending = read(device.storage, UPDATE_RULES.pendingStorageKey)
    write(device.storage, UPDATE_RULES.pendingStorageKey, undefined)
    showing(atStart({ shown, seen: readSeen(device.storage), pending }))
    remember(shown)
  })

  return {
    sheet: readonly(sheet),
    /** Reloads the application on the newer publication. */
    async update() {
      if (newest === undefined) return
      write(device.storage, UPDATE_RULES.pendingStorageKey, newest.version)
      remember(newest)
      await device.refreshWorker().catch(() => undefined)
      device.reload()
    },
    /** Hides the sheet; the badge stays until the update. */
    later() {
      sheet.value = HIDDEN
    },
    /** Closes a sheet that only informs. */
    dismiss() {
      showing(HIDDEN)
    },
    stop: () => watch.stop(),
  }
}
