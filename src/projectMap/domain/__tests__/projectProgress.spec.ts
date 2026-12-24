import { describe, expect, it } from 'vitest'
import {
  clearDone,
  documentsDone,
  EMPTY_PROJECT_PROGRESS,
  parseProjectProgress,
  serializeProjectProgress,
  toggleDone,
} from '../projectProgress.ts'

describe('project progress', () => {
  it('ticks a document of one kind of project, and takes the tick back', () => {
    const ticked = toggleDone(EMPTY_PROJECT_PROGRESS, 'retrofit', 'offer')
    expect(documentsDone(ticked, 'retrofit')).toEqual(['offer'])
    expect(documentsDone(ticked, 'general')).toEqual([])
    expect(documentsDone(toggleDone(ticked, 'retrofit', 'offer'), 'retrofit')).toEqual([])
  })

  it('forgets one project and keeps the others', () => {
    const progress = { retrofit: ['offer'], general: ['raci'] }
    expect(clearDone(progress, 'retrofit')).toEqual({ general: ['raci'] })
  })

  it('reads back what it wrote', () => {
    const progress = { general: ['raci', 'offer'] }
    expect(parseProjectProgress(serializeProjectProgress(progress))).toEqual(progress)
  })

  it('reads nothing, a damaged save or another version as empty', () => {
    for (const text of [null, '{', '[]', '{"version":0,"done":{"general":["raci"]}}']) {
      expect(parseProjectProgress(text)).toEqual({})
    }
    expect(parseProjectProgress('{"version":1,"done":{"a":["x","x",3],"b":"y"}}')).toEqual({
      a: ['x'],
    })
  })
})
