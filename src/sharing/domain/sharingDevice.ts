import type { SharedPage } from './sharedPage.ts'

/** What the device of the visitor offers to share a page. */
export interface SharingDevice {
  /** True on a phone or a tablet that has its own share sheet. */
  hasShareSheet(): boolean
  /** Also resolves when the visitor closes the sheet without sharing. */
  openShareSheet(page: SharedPage): Promise<void>
  copy(address: string): Promise<void>
}
