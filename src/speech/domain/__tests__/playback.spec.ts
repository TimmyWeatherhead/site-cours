import { describe, expect, it } from 'vitest'
import { INITIAL_PLAYBACK, playbackStep, type PlaybackState } from '../playback.ts'

const playing = (index: number, total = 3): PlaybackState => ({ status: 'playing', index, total })

describe('playbackStep', () => {
  it('starts at the first block, or at the one asked', () => {
    expect(playbackStep(INITIAL_PLAYBACK, { type: 'start', total: 3 })).toEqual(playing(0))
    expect(playbackStep(INITIAL_PLAYBACK, { type: 'start', total: 3, from: 2 })).toEqual(playing(2))
  })

  it('does not start on a course with nothing to read', () => {
    expect(playbackStep(INITIAL_PLAYBACK, { type: 'start', total: 0 })).toEqual(INITIAL_PLAYBACK)
  })

  it('goes to the next block when one ends, and stops after the last', () => {
    expect(playbackStep(playing(0), { type: 'ended' })).toEqual(playing(1))
    expect(playbackStep(playing(2), { type: 'ended' })).toEqual(INITIAL_PLAYBACK)
  })

  it('pauses and resumes at the same block', () => {
    const paused = playbackStep(playing(1), { type: 'pause' })
    expect(paused).toEqual({ status: 'paused', index: 1, total: 3 })
    expect(playbackStep(paused, { type: 'resume' })).toEqual(playing(1))
  })

  it('moves back and forth without leaving the course', () => {
    expect(playbackStep(playing(0), { type: 'previous' })).toEqual(playing(0))
    expect(playbackStep(playing(1), { type: 'previous' })).toEqual(playing(0))
    expect(playbackStep(playing(2), { type: 'next' })).toEqual(playing(2))
    expect(playbackStep(playing(0), { type: 'next' })).toEqual(playing(1))
  })

  it('jumps to the block chosen on the bar, keeping a pause, without leaving the course', () => {
    expect(playbackStep(playing(0), { type: 'seek', index: 2 })).toEqual(playing(2))
    expect(
      playbackStep({ status: 'paused', index: 0, total: 3 }, { type: 'seek', index: 1 }),
    ).toEqual({
      status: 'paused',
      index: 1,
      total: 3,
    })
    expect(playbackStep(playing(1), { type: 'seek', index: 9 })).toEqual(playing(2))
    expect(playbackStep(INITIAL_PLAYBACK, { type: 'seek', index: 1 })).toEqual(INITIAL_PLAYBACK)
  })

  it('stops from any state', () => {
    expect(playbackStep(playing(1), { type: 'stop' })).toEqual(INITIAL_PLAYBACK)
  })

  it('ignores what makes no sense in the current state', () => {
    expect(playbackStep(INITIAL_PLAYBACK, { type: 'pause' })).toEqual(INITIAL_PLAYBACK)
    expect(playbackStep(INITIAL_PLAYBACK, { type: 'ended' })).toEqual(INITIAL_PLAYBACK)
    expect(playbackStep(playing(1), { type: 'resume' })).toEqual(playing(1))
  })
})
