/**
 * Where the reading of a course stands: which block of text is read, and
 * whether it plays. Moving (previous, next, or the bar dragged by the
 * reader: « seek ») never leaves the course; the end of the last
 * block stops the reading.
 */
export type PlaybackState =
  | { readonly status: 'idle' }
  | { readonly status: 'playing' | 'paused'; readonly index: number; readonly total: number }

export type PlaybackEvent =
  | { readonly type: 'start'; readonly total: number; readonly from?: number }
  | { readonly type: 'seek'; readonly index: number }
  | { readonly type: 'pause' | 'resume' | 'ended' | 'next' | 'previous' | 'stop' }

export const INITIAL_PLAYBACK: PlaybackState = { status: 'idle' }

export function playbackStep(state: PlaybackState, event: PlaybackEvent): PlaybackState {
  if (event.type === 'start') {
    if (event.total <= 0) return INITIAL_PLAYBACK
    const index = Math.min(Math.max(event.from ?? 0, 0), event.total - 1)
    return { status: 'playing', index, total: event.total }
  }
  if (event.type === 'stop' || state.status === 'idle') return INITIAL_PLAYBACK
  const at = (index: number) => ({ ...state, index: Math.min(Math.max(index, 0), state.total - 1) })
  switch (event.type) {
    case 'pause':
      return { ...state, status: 'paused' }
    case 'resume':
      return { ...state, status: 'playing' }
    case 'ended':
      return state.index + 1 < state.total ? at(state.index + 1) : INITIAL_PLAYBACK
    case 'next':
      return at(state.index + 1)
    case 'previous':
      return at(state.index - 1)
    case 'seek':
      return at(event.index)
  }
}
