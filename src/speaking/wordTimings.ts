/**
 * Word timings for recorded clips, and turning a text selection into the
 * stretch of a clip that says it.
 *
 * scripts/speaking-audio.mjs records each spoken text with Azure's Speech SDK,
 * which reports a word boundary for every word it says: where the word is in
 * the audio and how long it lasts. Those become one `WordTiming` per word,
 * stored next to the clip (audio.json, then `audioTimings` on the topic row).
 * On the Speak tab the learner selects part of a text, and the selection's
 * character range is mapped to the words it touches and so to a time range
 * in that text's clip: the real, in-context rhythm, not the phrase read out
 * on its own.
 *
 * This file has no imports, so the Node script can load it directly
 * (Node strips the types).
 */

/** One word: [char start, char length, start ms, duration ms] in its text and clip. */
export type WordTiming = [s: number, l: number, t: number, d: number];

/** What the Speech SDK's wordBoundary event carries (offsets in 100 ns ticks). */
export interface BoundaryEvent {
  text: string;
  audioOffset: number;
  duration: number;
  /** 'WordBoundary' | 'PunctuationBoundary' | 'SentenceBoundary' */
  boundaryType?: string;
}

const TICKS_PER_MS = 10_000;
const WORDISH = /[\p{L}\p{N}]/u;

/**
 * Match the SDK's word boundaries to character positions in the plain text.
 * The SDK's own text offsets count in the SSML (with its markup and escaped
 * "&amp;"), so each word is found by searching forward from the previous one
 * instead. Punctuation and sentence boundaries are dropped; a word that can't
 * be found (the engine normalised it, e.g. a number read out) is skipped and
 * its neighbours still line up.
 */
export function alignBoundaries(text: string, events: BoundaryEvent[]): WordTiming[] {
  const out: WordTiming[] = [];
  let cursor = 0;
  const lower = text.toLowerCase();
  for (const e of events) {
    if (e.boundaryType && e.boundaryType !== 'WordBoundary') continue;
    const word = e.text?.trim();
    if (!word || !WORDISH.test(word)) continue;
    // Case-insensitive, so "Ja" isn't skipped for a later "ja" (Danish letters keep their length in lower case).
    const at = lower.indexOf(word.toLowerCase(), cursor);
    // Don't jump far ahead to a later repeat of the word: that would swallow the words between.
    if (at < 0 || at - cursor > 40 + word.length) continue;
    out.push([at, word.length, Math.round(e.audioOffset / TICKS_PER_MS), Math.max(1, Math.round(e.duration / TICKS_PER_MS))]);
    cursor = at + word.length;
  }
  return out;
}

/** Problems with a text's timings (empty when they fit the text). */
export function timingProblems(text: string, timings: WordTiming[]): string[] {
  const p: string[] = [];
  let lastChar = 0;
  let lastMs = 0;
  timings.forEach(([s, l, t, d], i) => {
    if (![s, l, t, d].every((n) => Number.isInteger(n) && n >= 0)) p.push(`word ${i}: not whole, non-negative numbers`);
    if (s < lastChar || s + l > text.length) p.push(`word ${i}: characters ${s}+${l} out of order or past the text`);
    if (t < lastMs) p.push(`word ${i}: starts at ${t} ms, before the previous word`);
    lastChar = s + l;
    lastMs = t;
  });
  return p;
}

/**
 * Narrow [start, end) to the letters and digits it covers: a selection that
 * grabbed the space or the comma after a word means just the word. Returns
 * null when nothing word-like is selected. Start and end may come in either
 * order and are clamped to the text.
 */
export function trimSelection(text: string, start: number, end: number): { start: number; end: number } | null {
  let a = Math.max(0, Math.min(start, end, text.length));
  let b = Math.min(text.length, Math.max(start, end, 0));
  while (a < b && !WORDISH.test(text[a])) a++;
  while (b > a && !WORDISH.test(text[b - 1])) b--;
  return a < b ? { start: a, end: b } : null;
}

export interface ClipWindow {
  /** Where to start and stop in the clip, padding included. */
  startMs: number;
  endMs: number;
  /** Indices of the first and last word played. */
  first: number;
  last: number;
}

/**
 * The part of a clip that says the selected characters: from the first word
 * the selection touches to the end of the last, widened by up to `padMs` on
 * both sides (so the first consonant isn't clipped), but only into silence,
 * never into a neighbouring word, and kept within the clip.
 * A selection that touches part of a word plays the whole word.
 */
export function clipWindow(
  text: string,
  timings: WordTiming[] | undefined,
  start: number,
  end: number,
  { padMs = 80, clipMs }: { padMs?: number; clipMs?: number } = {},
): ClipWindow | null {
  if (!timings?.length) return null;
  const sel = trimSelection(text, start, end);
  if (!sel) return null;
  let first = -1;
  let last = -1;
  timings.forEach(([s, l], i) => {
    if (s < sel.end && s + l > sel.start) {
      if (first < 0) first = i;
      last = i;
    }
  });
  if (first < 0) return null;
  const from = timings[first][2];
  const to = timings[last][2] + timings[last][3];
  // In connected speech most words have no gap between them, so padding would
  // play the edge of the neighbouring word: pad only into silence, never past
  // where the previous word ends or the next one starts.
  const prevEnd = first > 0 ? timings[first - 1][2] + timings[first - 1][3] : -Infinity;
  const nextStart = last < timings.length - 1 ? timings[last + 1][2] : Infinity;
  const limit = clipMs && clipMs > 0 ? clipMs : Infinity;
  const startMs = Math.max(0, Math.min(Math.max(from - padMs, Math.min(prevEnd, from)), limit));
  const endMs = Math.min(limit, Math.min(to + padMs, Math.max(nextStart, to)));
  if (endMs <= startMs) return null;
  return { startMs, endMs, first, last };
}
