import { describe, expect, it } from 'vitest'
import { isInstalledApp } from '../browserDevice.ts'

const browser = (standaloneDisplay: boolean, iosStandalone?: boolean) =>
  ({
    matchMedia: (query: string) =>
      ({ matches: standaloneDisplay && query === '(display-mode: standalone)' }) as MediaQueryList,
    navigator: (iosStandalone === undefined ? {} : { standalone: iosStandalone }) as Navigator,
  }) as Pick<Window, 'matchMedia' | 'navigator'>

describe('isInstalledApp', () => {
  it('knows the installed application by its own window, on every system', () => {
    expect(isInstalledApp(browser(true))).toBe(true)
    expect(isInstalledApp(browser(false, true))).toBe(true)
  })

  it('leaves a browser tab out', () => {
    expect(isInstalledApp(browser(false))).toBe(false)
    expect(isInstalledApp(browser(false, false))).toBe(false)
  })
})
