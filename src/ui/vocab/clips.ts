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

/**
 * Who registered a set of clips: the Delprøve 1 topic or the Delprøve 2 pack
 * (private, signed: src/speaking/), or the crash course (public static files).
 */
export type ClipSource = 'd1' | 'd2' | 'crash';

interface ClipsState {
  /** Spoken text → playable URL, from every source together. */
  urls: Record<string, string>;
  bySource: Partial<Record<ClipSource, Record<string, string>>>;
  /** Replace one source's clips, keeping the other's. */
  setUrls: (source: ClipSource, urls: Record<string, string>) => void;
}

export const useClips = create<ClipsState>()((set) => ({
  urls: {},
  bySource: {},
  setUrls: (source, urls) =>
    set((st) => {
      const bySource = { ...st.bySource, [source]: urls };
      return { bySource, urls: Object.assign({}, ...Object.values(bySource)) as Record<string, string> };
    }),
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
export function toggleClip(
  owner: object,
  url: string,
  report: (s: ClipState) => void,
  fallback: () => void,
  /** Runs only when the clip plays to its end (not when it is stopped), e.g. to play the next one. */
  onEnded?: () => void,
) {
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
    onEnded?.();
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

/* ── Part of a clip (a selected word or phrase) ───────────────────── */

/** One <audio> per clip URL for range playback, so replaying or looping a phrase doesn't re-download or re-buffer. */
let rangeAudio: { url: string; audio: HTMLAudioElement } | null = null;

/** Pause between repeats when looping a phrase: time to say it back. */
const LOOP_GAP_MS = 700;

/**
 * Play [startMs, endMs) of a clip for `owner`, at `rate` (0.75 = slower,
 * same pitch), once or over and over. Like toggleClip it takes over the one
 * shared player, so a play button that was running goes back to idle. Stop
 * it with stopClip(). `fallback` runs if the clip can't play at all.
 *
 * The audio starts muted and is unmuted once it has seeked to the start, so
 * the first words of the clip never leak out (Safari ignores a seek before
 * the clip's metadata has loaded); play() itself runs at once, inside the
 * tap, as iOS requires.
 */
export function playClipRange(
  owner: object,
  url: string,
  range: { startMs: number; endMs: number; rate?: number; loop?: boolean },
  report: (s: ClipState) => void,
  fallback: () => void,
) {
  stopClip();
  if (!rangeAudio || rangeAudio.url !== url) rangeAudio = { url, audio: new window.Audio(url) };
  const { audio } = rangeAudio;
  const start = range.startMs / 1000;
  const end = range.endMs / 1000;
  let frame = 0;
  let gap: ReturnType<typeof setTimeout> | null = null;
  const mine = {
    owner,
    audio,
    report: (s: ClipState) => {
      // stopClip() (another button, or the learner pressing stop) ends the loop too.
      if (s === 'idle') {
        cancelAnimationFrame(frame);
        if (gap) clearTimeout(gap);
        audio.onseeked = null;
      }
      report(s);
    },
  };
  current = mine;

  const watch = () => {
    if (current !== mine) return;
    if (audio.currentTime >= end || audio.ended) {
      audio.pause();
      if (range.loop) {
        gap = setTimeout(() => {
          if (current !== mine) return;
          seekAndPlay();
        }, LOOP_GAP_MS);
      } else {
        current = null;
        mine.report('idle');
      }
      return;
    }
    frame = requestAnimationFrame(watch);
  };
  const failed = () => {
    if (current !== mine) return;
    current = null;
    mine.report('idle');
    fallback();
  };
  const seekAndPlay = () => {
    audio.muted = true;
    audio.onseeked = () => {
      audio.onseeked = null;
      if (current !== mine) return;
      audio.muted = false;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(watch);
    };
    const seek = () => {
      audio.currentTime = start;
    };
    if (audio.readyState >= 1) seek();
    else audio.addEventListener('loadedmetadata', seek, { once: true });
    audio.playbackRate = range.rate ?? 1;
    audio.play().catch(failed);
  };
  audio.onended = null;
  audio.onerror = failed;
  report('playing');
  seekAndPlay();
}
