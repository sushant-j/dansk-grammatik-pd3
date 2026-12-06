/**
 * Listening practice for questions: when it is on, a question's text is
 * hidden until the learner chooses to reveal it, so they first have to
 * understand it by ear, as in the exam, where the examiner only speaks.
 * Kept on this device only (a practice preference, not progress).
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from '../profile/persistOptions';

interface ListeningState {
  /** Hide question text until revealed. On by default: that's how the exam works. */
  listenFirst: boolean;
  hydrated: boolean;
  setListenFirst: (on: boolean) => void;
}

export const useListening = create<ListeningState>()(
  persist(
    (set) => ({
      listenFirst: true,
      hydrated: false,
      setListenFirst: (on) => set({ listenFirst: on }),
    }),
    persistOptions('skema-listen-v1', (s: ListeningState) => ({ listenFirst: s.listenFirst })),
  ),
);
