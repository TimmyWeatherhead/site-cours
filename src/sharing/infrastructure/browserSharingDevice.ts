import type { SharingDevice } from '../domain/sharingDevice.ts'

/** A computer also has a share sheet in some browsers, but a poor one: only a finger opens it. */
const FINGER = '(pointer: coarse)'

export const browserSharingDevice: SharingDevice = {
  hasShareSheet: () => typeof navigator.share === 'function' && matchMedia(FINGER).matches,
  async openShareSheet({ title, address }) {
    try {
      await navigator.share({ title, url: address })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) throw error
    }
  },
  copy: (address) => navigator.clipboard.writeText(address),
}
