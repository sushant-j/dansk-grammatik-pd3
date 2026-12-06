/**
 * Speak tab choices kept on this device: which part (Delprøve 1 or 2) was
 * open last, and which Delprøve 2 topics have been practised (topic id →
 * date). Practice marks, not graded progress, so they are not synced.
 */

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from '../profile/persistOptions';

export type SpeakPart = 'd1' | 'd2';

interface SpeakPrefsState {
  part: SpeakPart;
  /** Topic id → ISO date it was last marked practised. */
  practised: Record<string, string>;
  hydrated: boolean;
  setPart: (p: SpeakPart) => void;
  markPractised: (id: string, on?: boolean) => void;
}

export const useSpeakPrefs = create<SpeakPrefsState>()(
  persist(
    (set) => ({
      part: 'd1',
      practised: {},
      hydrated: false,
      setPart: (part) => set({ part }),
      markPractised: (id, on = true) =>
        set((st) => {
          const practised = { ...st.practised };
          if (on) practised[id] = new Date().toISOString().slice(0, 10);
          else delete practised[id];
          return { practised };
        }),
    }),
    persistOptions('skema-speak-prefs-v1', (s: SpeakPrefsState) => ({
      part: s.part,
      practised: s.practised,
    })),
  ),
);
