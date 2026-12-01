import { describe, expect, it } from 'vitest'
import {
  DEFAULT_PREFERENCES,
  DISPLAY_STORAGE_KEY,
  applyDisplayPreferences,
  readDisplayPreferences,
  saveDisplayPreferences,
  type PreferenceStorage,
} from '../displayPreferences.ts'

function memoryStorage(initial: Record<string, string> = {}): PreferenceStorage & {
  values: Record<string, string>
} {
  const values = { ...initial }
  return {
    values,
    getItem: (key) => values[key] ?? null,
    setItem: (key, value) => {
      values[key] = value
    },
  }
}

describe('readDisplayPreferences', () => {
  it('starts with the dark theme and the normal text size', () => {
    expect(DEFAULT_PREFERENCES).toEqual({ theme: 'dark', textSize: 'normal' })
    expect(readDisplayPreferences(memoryStorage())).toEqual(DEFAULT_PREFERENCES)
  })

  it('reads the choice saved in the browser', () => {
    const storage = memoryStorage({
      [DISPLAY_STORAGE_KEY]: '{"theme":"light","textSize":"large"}',
    })
    expect(readDisplayPreferences(storage)).toEqual({ theme: 'light', textSize: 'large' })
  })

  it('keeps the default for a value it does not know or a damaged save', () => {
    expect(
      readDisplayPreferences(
        memoryStorage({ [DISPLAY_STORAGE_KEY]: '{"theme":"rose","textSize":"small"}' }),
      ),
    ).toEqual({ theme: 'dark', textSize: 'small' })
    expect(readDisplayPreferences(memoryStorage({ [DISPLAY_STORAGE_KEY]: '{oups' }))).toEqual(
      DEFAULT_PREFERENCES,
    )
  })

  it('works when the browser refuses access to its storage', () => {
    const refusing: PreferenceStorage = {
      getItem: () => {
        throw new Error('blocked')
      },
      setItem: () => {
        throw new Error('blocked')
      },
    }
    expect(readDisplayPreferences(refusing)).toEqual(DEFAULT_PREFERENCES)
    expect(() => saveDisplayPreferences(refusing, DEFAULT_PREFERENCES)).not.toThrow()
  })
})

describe('saveDisplayPreferences', () => {
  it('saves the choice so that the next visit finds it', () => {
    const storage = memoryStorage()
    saveDisplayPreferences(storage, { theme: 'light', textSize: 'small' })
    expect(readDisplayPreferences(storage)).toEqual({ theme: 'light', textSize: 'small' })
  })
})

describe('applyDisplayPreferences', () => {
  it('sets the theme and the text size on the page root, for the style sheet', () => {
    const root = document.createElement('html')
    applyDisplayPreferences(root, { theme: 'light', textSize: 'large' })
    expect(root.dataset.theme).toBe('light')
    expect(root.dataset.textSize).toBe('large')
  })
})
