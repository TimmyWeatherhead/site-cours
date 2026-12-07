import { describe, expect, it } from 'vitest'
import { ROTATION_CHOICE, musicMenu, nextScoreId } from '../playlist.ts'

const rotation = ['bach', 'satie', 'debussy']

describe('nextScoreId', () => {
  it('starts the rotation with its first piece', () => {
    expect(nextScoreId(ROTATION_CHOICE, undefined, rotation)).toBe('bach')
  })

  it('goes round the rotation, piece after piece, and starts again', () => {
    expect(nextScoreId(ROTATION_CHOICE, 'bach', rotation)).toBe('satie')
    expect(nextScoreId(ROTATION_CHOICE, 'satie', rotation)).toBe('debussy')
    expect(nextScoreId(ROTATION_CHOICE, 'debussy', rotation)).toBe('bach')
  })

  it('goes back to the rotation start after a piece chosen out of it', () => {
    expect(nextScoreId(ROTATION_CHOICE, 'mozart', rotation)).toBe('bach')
  })

  it('plays a chosen piece again and again', () => {
    expect(nextScoreId('mozart', undefined, rotation)).toBe('mozart')
    expect(nextScoreId('mozart', 'mozart', rotation)).toBe('mozart')
  })
})

describe('musicMenu', () => {
  it('groups the pieces by composer, without the date, in the order of the scores', () => {
    const pieces = [
      { id: 'a', title: 'Prélude', composer: 'Jean-Sébastien Bach (1722)' },
      { id: 'b', title: 'Gymnopédie', composer: 'Erik Satie (1888)' },
      { id: 'c', title: 'Aria', composer: 'Jean-Sébastien Bach (1741)' },
    ]
    expect(musicMenu(pieces)).toEqual([
      {
        composer: 'Jean-Sébastien Bach',
        pieces: [
          { id: 'a', title: 'Prélude' },
          { id: 'c', title: 'Aria' },
        ],
      },
      { composer: 'Erik Satie', pieces: [{ id: 'b', title: 'Gymnopédie' }] },
    ])
  })
})
