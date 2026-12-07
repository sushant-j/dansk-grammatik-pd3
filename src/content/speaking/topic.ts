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
  /** The examiner's likely probe after this answer ("Hvordan?", "Kan du give et eksempel?"), with its own model answer. */
  followUp?: { q: string; a: string; en: string };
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

/** A short titled note (a strength, a weakness, a fact check, a tip). */
export interface Note {
  title: string;
  text: string;
}

/**
 * Another talk (on this topic or another), with an analysis in English: what
 * the text does well, what it could do better, which facts hold up, and what
 * the learner can borrow (structure, not sentences).
 */
export interface ExampleTalk {
  id: string;
  title: string;
  /** The grade as reported, e.g. "4 (as reported)". */
  grade: string;
  /** What a script can and can't show about an oral grade. */
  caveat: string;
  sections: { heading: string; da: string; en: string; comment: string }[];
  strengths: Note[];
  improve: Note[];
  factChecks: Note[];
  forYou: Note[];
  followUps: {
    q: string;
    a: string;
    en: string;
    followUp?: { q: string; a: string; en: string };
    comment?: string;
  }[];
  words: TopicWord[];
}

/**
 * The talk as a mind-map: the topic in the middle and one branch per
 * monologue section (same order), each a few key words to remember it by.
 */
export interface TalkMap {
  hub: string;
  sub?: string;
  branches: {
    /** A short name for the paragraph, e.g. "Status". */
    name: string;
    /** The paragraph's first words, e.g. "Men kirken er ikke kun …". */
    opener: string;
    keywords: string[];
    /** The linking word that closes the paragraph, e.g. "Derfor". */
    link: string;
    /** What it leads to, in a few words. */
    result: string;
  }[];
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
  /** Other talks, analysed (on this topic or another). Not held to this topic's 2-minute rules. */
  examples?: ExampleTalk[];
  /** The talk as a mind-map, one branch per monologue section. */
  map?: TalkMap;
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
      ...t.followUps.flatMap((f) => [f.q, f.a, ...(f.followUp ? [f.followUp.q, f.followUp.a] : [])]),
      ...t.words.flatMap((g) => g.items.map((w) => w.da)),
      ...(t.examples ?? []).flatMap((e) => [
        ...e.sections.map((s) => s.da),
        ...e.followUps.flatMap((f) => [f.q, f.a, ...(f.followUp ? [f.followUp.q, f.followUp.a] : [])]),
        ...e.words.map((w) => w.da),
      ]),
    ]),
  ];
}

/** Words in an example talk, per section, with each section's share of the whole. */
export function exampleShares(e: ExampleTalk): { words: number; share: number }[] {
  const counts = e.sections.map((s) => wordCount(s.da));
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  return counts.map((words) => ({ words, share: words / total }));
}

/** Problems with an example talk: everything shown must be there, in Danish and English. */
export function validateExample(e: ExampleTalk): string[] {
  const p: string[] = [];
  const where = e.id || e.title || 'example';
  if (!e.id?.trim()) p.push('example: missing id');
  if (!e.sections?.length) p.push(`${where}: no sections`);
  for (const s of e.sections ?? []) if (!s.da?.trim() || !s.en?.trim() || !s.comment?.trim()) p.push(`${where} / ${s.heading}: needs Danish, English and a comment`);
  for (const f of e.followUps ?? []) {
    if (!f.q?.trim() || !f.a?.trim() || !f.en?.trim()) p.push(`${where}: incomplete question "${f.q}"`);
    if (f.followUp && (!f.followUp.q?.trim() || !f.followUp.a?.trim() || !f.followUp.en?.trim())) p.push(`${where}: incomplete follow-up to "${f.q}"`);
  }
  for (const k of ['strengths', 'improve', 'factChecks', 'forYou'] as const)
    for (const n of e[k] ?? []) if (!n.title?.trim() || !n.text?.trim()) p.push(`${where}: empty note in ${k}`);
  return p;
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
  for (const f of t.followUps)
    if (f.followUp && (!f.followUp.q?.trim() || !f.followUp.a?.trim() || !f.followUp.en?.trim()))
      p.push(`probe incomplete under: "${f.q}"`);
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
  if (t.map) {
    if (!t.map.hub?.trim()) p.push('map: no hub');
    if (t.map.branches.length !== t.monologue.length)
      p.push(`map: ${t.map.branches.length} branches for ${t.monologue.length} monologue sections`);
    for (const b of t.map.branches) {
      if (!b.name?.trim() || !b.opener?.trim() || !b.link?.trim() || !b.result?.trim()) p.push(`map: branch "${b.name}" incomplete`);
      if (!b.keywords?.length || b.keywords.length > 5) p.push(`map: branch "${b.name}" needs 1–5 key words`);
      for (const k of b.keywords ?? []) if (k.split(/\s+/).length > 6) p.push(`map: "${k}" is a sentence, not key words`);
    }
  }
  const ids = new Set<string>();
  for (const e of t.examples ?? []) {
    if (ids.has(e.id)) p.push(`duplicate example id "${e.id}"`);
    ids.add(e.id);
    p.push(...validateExample(e));
  }
  return p;
}
