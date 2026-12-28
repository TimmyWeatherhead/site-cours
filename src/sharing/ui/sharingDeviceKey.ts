import type { InjectionKey } from 'vue'
import type { SharingDevice } from '../domain/sharingDevice.ts'

/** Another device than the browser, for the tests. */
export const SHARING_DEVICE: InjectionKey<SharingDevice> = Symbol('sharing device')
