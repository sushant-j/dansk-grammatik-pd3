/**
 * Recording the learner's own answer. Web only (recorder.web.ts, with the
 * browser's MediaRecorder); in the phone app there is no recorder, and the
 * Simulate pane leaves the control out.
 */

export type RecorderState = 'idle' | 'recording' | 'denied' | 'error';

export interface Recorder {
  supported: boolean;
  state: RecorderState;
  /** Seconds since recording started. */
  seconds: number;
  start: () => void;
  stop: () => void;
}

export function useRecorder(_onDone: (url: string, seconds: number) => void): Recorder {
  return { supported: false, state: 'idle', seconds: 0, start: () => {}, stop: () => {} };
}

/** Free an object URL made for a recording. */
export function forgetRecording(_url: string) {}
