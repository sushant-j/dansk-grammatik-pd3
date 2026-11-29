/**
 * The shape of a learner's own PD3 Delprøve 1 topic: a prepared 2-minute
 * monologue, its one-sheet notes, likely follow-up questions with model
 * answers, a word bank and a reading pack.
 *
 * Delprøve 1 topics are set by each learner's language school, and a prepared
 * monologue is personal, so the content itself is never in this repo or the
 * app bundle. It lives in content-private/speaking/ and is served from the
 * Supabase table `speaking_items` (readable by its owner only), with its
 * audio in the private storage bucket `speaking-audio`. See
 * supabase/migrations/0005_speaking.sql and scripts/upload-speaking.mjs.
 */

export type FollowUpKind = 'clarify' | 'elaborate' | 'explain' | 'position';

export const FOLLOW_UP_KINDS: FollowUpKind[] = ['clarify', 'elaborate', 'explain', 'position'];

export interface MonologueSection {
  heading: string;
  /** Target speaking time for this section, in seconds. */
  seconds: number;
  da: string;
  en: string;
  /** Key words for the one-sheet notes: no full sentences. */
  notes: string[];
}

export interface FollowUp {
  kind: FollowUpKind;
  q: string;
  /** A short model answer: answer, reason ("fordi …"), example. */
  a: string;
  en: string;
}

export interface TopicWord {
  da: string;
  /** 'en' | 'et' for nouns; '' for verbs, adjectives and phrases. */
  gender: 'en' | 'et' | '';
  en: string;
  /** Headword to look up on ordnet.dk when it differs from `da` (a phrase or inflected form). */
  lookup?: string;
}

export interface ReadingItem {
  title: string;
  outlet: string;
  date: string;
  url: string;
  paywall: boolean;
  summaryDa: string;
  summaryEn: string;
  facts: string[];
}

export interface FactCheck {
  claim: string;
  source: string;
  url: string;
}

export interface SpeakingTopic {
  id: string;
  title: string;
  /** Draft label, bumped as the monologue is revised. */
  version: string;
  monologue: MonologueSection[];
  followUps: FollowUp[];
  kinds: Record<FollowUpKind, { title: string; danish: string; hint: string }>;
  rescue: { da: string; en: string }[];
  words: { title: string; items: TopicWord[] }[];
  reading: ReadingItem[];
  factChecks: FactCheck[];
}

/** Den Danske Ordbog entry, with recordings by native speakers for most words. */
export function ordnetUrl(w: TopicWord): string {
  return `https://ordnet.dk/ddo/ordbog?query=${encodeURIComponent(w.lookup ?? w.da)}`;
}

/** Words in a Danish text, for timing (spoken Danish at exam pace ≈ 130–140 words a minute). */
export function wordCount(text: string): number {
  return text.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
}

export const monologueWords = (t: SpeakingTopic) => t.monologue.reduce((n, s) => n + wordCount(s.da), 0);
export const monologueSeconds = (t: SpeakingTopic) => t.monologue.reduce((n, s) => n + s.seconds, 0);

/** Every text that gets a play button, in a stable order: the clips to record. */
export function spokenTexts(t: SpeakingTopic): string[] {
  return [
    ...new Set([
      t.monologue.map((m) => m.da).join(' '),
      ...t.monologue.map((m) => m.da),
      ...t.followUps.flatMap((f) => [f.q, f.a]),
      ...t.words.flatMap((g) => g.items.map((w) => w.da)),
    ]),
  ];
}

/**
 * Problems with a topic, as readable strings (empty when it is fine). Checks
 * the exam's constraints, not the wording: about 2 minutes, notes as key words,
 * all four follow-up types, gendered nouns, https sources.
 */
export function validateSpeakingTopic(t: SpeakingTopic): string[] {
  const p: string[] = [];
  if (!t.id?.trim()) p.push('missing id');
  if (!t.title?.trim()) p.push('missing title');
  const words = monologueWords(t);
  if (words < 240 || words > 300) p.push(`monologue is ${words} words; aim for 240–300 (about 2 minutes)`);
  const secs = monologueSeconds(t);
  if (secs < 105 || secs > 135) p.push(`planned time is ${secs}s; aim for 105–135`);
  for (const s of t.monologue) {
    if (!s.da?.trim() || !s.en?.trim()) p.push(`${s.heading}: missing Danish or English`);
    if (!s.notes?.length) p.push(`${s.heading}: no notes`);
    for (const n of s.notes ?? []) if (n.split(/\s+/).length > 10) p.push(`${s.heading}: note is a sentence, not key words: "${n}"`);
  }
  for (const k of FOLLOW_UP_KINDS) {
    if (!t.kinds?.[k]) p.push(`no description for follow-up kind "${k}"`);
    if (!t.followUps.some((f) => f.kind === k)) p.push(`no follow-up question of kind "${k}"`);
  }
  for (const f of t.followUps) if (!f.q?.trim() || !f.a?.trim() || !f.en?.trim()) p.push(`follow-up incomplete: "${f.q}"`);
  const all = t.words.flatMap((g) => g.items);
  const seen = new Set<string>();
  for (const w of all) {
    if (seen.has(w.da)) p.push(`duplicate word "${w.da}"`);
    seen.add(w.da);
  }
  const urls = t.reading.map((r) => r.url);
  if (new Set(urls).size !== urls.length) p.push('a reading source is listed twice');
  for (const u of [...urls, ...t.factChecks.map((f) => f.url)]) if (!/^https:\/\//.test(u)) p.push(`not an https link: ${u}`);
  for (const f of t.factChecks) if (!urls.includes(f.url)) p.push(`fact "${f.claim}" cites a source missing from the reading pack`);
  return p;
}
