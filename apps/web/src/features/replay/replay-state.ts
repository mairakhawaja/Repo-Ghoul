export interface ReplayState {
  open: boolean;
  index: number;
  playing: boolean;
}
export type ReplayAction =
  | { type: 'open' }
  | { type: 'close' }
  | { type: 'next' }
  | { type: 'prev' }
  | { type: 'toggle' }
  /** The current step's time is up. */
  | { type: 'tick' };
export const CLOSED: ReplayState = { open: false, index: 0, playing: false };
/**
 * Step-through state for the replay. It plays on open, Next and Previous move one step and keep
 * the play state, and it stops on the last step. Play on the last step starts again from the top.
 */
export function replayReducer(
  state: ReplayState,
  action: ReplayAction,
  count: number,
): ReplayState {
  const last = Math.max(0, count - 1);
  switch (action.type) {
    case 'open':
      return { open: true, index: 0, playing: count > 1 };
    case 'close':
      return CLOSED;
    case 'next':
      return state.open ? { ...state, index: Math.min(last, state.index + 1) } : state;
    case 'prev':
      return state.open ? { ...state, index: Math.max(0, state.index - 1) } : state;
    case 'tick':
      if (!state.open || !state.playing) return state;
      return state.index >= last
        ? { ...state, playing: false }
        : { ...state, index: state.index + 1 };
    case 'toggle':
      if (!state.open) return state;
      if (!state.playing && state.index >= last) return { ...state, index: 0, playing: true };
      return { ...state, playing: !state.playing };
  }
}
