/**
 * Recorded neural audio (Azure, see scripts/speaking-audio.mjs) for texts that
 * have it, played with the browser's own <audio> on the web. Clips are
 * private: their signed URLs arrive at runtime (src/speaking/store.ts) and are
 * registered here, so every play button showing that text picks them up.
 *
 * One clip plays at a time. Pressing its button again pauses it; pressing once
 * more resumes from the same point. Starting another clip stops (and rewinds)
 * the first.
 */

import { Platform } from 'react-native';
import { create } from 'zustand';

const canPlay = Platform.OS === 'web' && typeof window !== 'undefined' && typeof window.Audio !== 'undefined';

interface ClipsState {
  /** Spoken text → playable URL. */
  urls: Record<string, string>;
  setUrls: (urls: Record<string, string>) => void;
}

export const useClips = create<ClipsState>()((set) => ({
  urls: {},
  setUrls: (urls) => set({ urls }),
}));

/** The clip URL for this exact text, if there is one (re-renders when clips arrive). */
export function useClipFor(text: string): string | undefined {
  const url = useClips((s) => s.urls[text]);
  return canPlay ? url : undefined;
}

export type ClipState = 'idle' | 'playing' | 'paused';

let current: { owner: object; audio: HTMLAudioElement; report: (s: ClipState) => void } | null = null;

/** Stop whichever clip is loaded, rewinding it, and tell its button. */
export function stopClip() {
  if (!current) return;
  const c = current;
  current = null;
  c.audio.pause();
  c.report('idle');
}

/** Whether `owner` (a button) has the loaded clip. */
export function ownsClip(owner: object): boolean {
  return current?.owner === owner;
}

/**
 * Play, pause or resume the clip for one button. `report` hears every state
 * change; `fallback` runs if the clip cannot play at all (e.g. an expired
 * link), so the button can read the text with the device voice instead.
 */
export function toggleClip(owner: object, url: string, report: (s: ClipState) => void, fallback: () => void) {
  if (current?.owner === owner) {
    const { audio } = current;
    if (audio.paused) {
      void audio.play().then(() => report('playing'), () => report('paused'));
    } else {
      audio.pause();
      report('paused');
    }
    return;
  }
  stopClip();
  const audio = new window.Audio(url);
  const mine = { owner, audio, report };
  current = mine;
  audio.onended = () => {
    if (current === mine) current = null;
    report('idle');
  };
  const failed = () => {
    if (current !== mine) return;
    current = null;
    report('idle');
    fallback();
  };
  audio.onerror = failed;
  report('playing');
  audio.play().catch(failed);
}
