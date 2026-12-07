/**
 * Speak tab choices kept on this device: which part (Delprøve 1, 2 or the crash course) was
 * open last, and which Delprøve 2 topics have been practised (topic id →
 * date). Practice marks, not graded progress, so they are not synced.
 */

import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from '../profile/persistOptions';

/** Delprøve 1, Delprøve 2, or the crash course in spoken Danish. */
export type SpeakPart = 'd1' | 'd2' | 'crash';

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

/**
 * Whether the saved choices have loaded. Uses zustand's own hydration
 * signal: the `hydrated` flag that persistOptions sets is a mutation that
 * notifies no one, so a screen that rendered before storage finished loading
 * (the production build is fast enough to) would wait forever.
 */
export function useSpeakPrefsReady(): boolean {
  const [ready, setReady] = useState(() => useSpeakPrefs.persist.hasHydrated());
  useEffect(() => {
    if (ready) return;
    const off = useSpeakPrefs.persist.onFinishHydration(() => setReady(true));
    if (useSpeakPrefs.persist.hasHydrated()) setReady(true);
    return off;
  }, [ready]);
  return ready;
}
