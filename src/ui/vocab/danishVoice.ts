/**
 * Choosing the Danish voice for read-aloud.
 *
 * Asking only for language 'da-DK' leaves the choice to the browser, which
 * usually picks its most basic voice (e.g. macOS "Sara" in Chrome). Better
 * voices are often installed but never chosen: Microsoft Edge offers neural
 * "Natural" voices (Christel, Jeppe), and operating systems offer
 * "Enhanced"/"Premium" downloads. So rank what the device has and use the
 * best, unless the learner has picked one in Settings.
 *
 * The choice is kept per device, not synced: voice ids differ between
 * browsers and machines.
 */

import * as Speech from 'expo-speech';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { persistOptions } from '../../profile/persistOptions';

export interface DanishVoice {
  id: string;
  name: string;
  language: string;
  quality?: string;
}

/** Higher is more natural-sounding. Only Danish voices score above 0. */
export function voiceScore(v: DanishVoice): number {
  if (!/^da\b|^da[-_]/i.test(v.language)) return 0;
  if (/natural|neural|online/i.test(v.name)) return 4;
  if (/premium/i.test(v.name)) return 3;
  if (/enhanced/i.test(v.name) || v.quality === 'Enhanced') return 2;
  return 1;
}

/** Danish voices, best first; ties keep the device's own order. */
export function rankDanishVoices(voices: DanishVoice[]): DanishVoice[] {
  return voices
    .map((v, i) => ({ v, i, s: voiceScore(v) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.i - b.i)
    .map((x) => x.v);
}

/**
 * The voice to use: the learner's pick if this device still has it, else the
 * best-ranked Danish voice, else none (the browser then picks by language).
 */
export function pickDanishVoice(voices: DanishVoice[], preferredId: string | null): DanishVoice | undefined {
  const ranked = rankDanishVoices(voices);
  return (preferredId ? ranked.find((v) => v.id === preferredId) : undefined) ?? ranked[0];
}

/** A voice is "natural" (neural) enough that no hint about better voices is needed. */
export function isNatural(v: DanishVoice | undefined): boolean {
  return !!v && voiceScore(v) >= 3;
}

/* ── Device voice list, loaded once ───────────────────────────────── */

let cache: DanishVoice[] | null = null;
let loading: Promise<DanishVoice[]> | null = null;

/**
 * The device's voices. Some browsers fill the list late or never fire the
 * "voices changed" event, so give up after a moment rather than hang.
 */
export function loadVoices(): Promise<DanishVoice[]> {
  if (cache) return Promise.resolve(cache);
  if (!loading) {
    const timeout = new Promise<DanishVoice[]>((resolve) => setTimeout(() => resolve([]), 2000));
    const list = Speech.getAvailableVoicesAsync()
      .then((vs) => vs.map((v) => ({ id: v.identifier, name: v.name, language: v.language, quality: v.quality })))
      .catch(() => [] as DanishVoice[]);
    loading = Promise.race([list, timeout]).then((vs) => {
      // An empty list may only mean "not ready yet": allow a later retry.
      if (vs.length) cache = vs;
      loading = null;
      return vs;
    });
  }
  return loading;
}

/** The cached list, if it has loaded; read at press time so speaking stays synchronous. */
export function cachedVoices(): DanishVoice[] {
  return cache ?? [];
}

/* ── The learner's pick (local to this device) ────────────────────── */

interface VoicePrefState {
  /** Chosen voice id, or null for "best available". */
  voiceId: string | null;
  hydrated: boolean;
  setVoiceId: (id: string | null) => void;
}

export const useVoicePref = create<VoicePrefState>()(
  persist(
    (set) => ({
      voiceId: null,
      hydrated: false,
      setVoiceId: (id) => set({ voiceId: id }),
    }),
    persistOptions('skema-voice-v1', (s: VoicePrefState) => ({ voiceId: s.voiceId })),
  ),
);

/** Speak Danish with the best (or chosen) voice. */
export function speakDanish(text: string, options: Omit<Speech.SpeechOptions, 'language' | 'voice'> = {}) {
  const voice = pickDanishVoice(cachedVoices(), useVoicePref.getState().voiceId);
  Speech.speak(text, { rate: 0.9, ...options, language: 'da-DK', ...(voice ? { voice: voice.id } : {}) });
}
