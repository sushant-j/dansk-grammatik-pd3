/**
 * PD3 oral Delprøve 2 practice: the shape of a past exam topic as the
 * examiner runs it, plus the learner's model answers.
 *
 * In Delprøve 2 the candidate draws a topic (Emne A, B or C), sees two
 * pictures for about 10 seconds, and the examiner asks a first obligatory
 * question about one picture ("… Hvorfor tror du, det er sådan?"), follow-ups,
 * then a second, broader obligatory question ("Hvilke fordele og ulemper …?")
 * and its follow-ups. About 4½ minutes in all.
 *
 * The topics come from SIRI examiner booklets and picture sheets that are not
 * all published, and the drawings belong to their illustrator, so the content
 * is not in this repo or the app bundle. It lives in
 * content-private/speaking/delproeve2.json (pictures in
 * content-private/speaking/d2-pictures/) and is served owner-only from the
 * Supabase row `speaking_items` id "delproeve-2" (pictures and audio in the
 * private `speaking-audio` bucket). Only these types and the validator ship.
 */

export const D2_PACK_ID = 'delproeve-2';

export const D2_THEMES = [
  'Arbejde',
  'Uddannelse og skole',
  'Sundhed',
  'Familie og børn',
  'Klima og miljø',
  'Teknologi og medier',
  'Økonomi og forbrug',
  'Samfund og kultur',
  'Bolig og transport',
] as const;
export type D2Theme = (typeof D2_THEMES)[number];

export type Situation = 'A' | 'B';

/** One question as the examiner asks it, with a model answer. */
export interface D2Question {
  /** The examiner's words, verbatim from the booklet where it gives them. */
  q: string;
  /** A model answer at PD3 level (pointe → hvorfor/fx → resultat), 40–90 words. */
  a: string;
  /** English gist of question and answer, one or two sentences. */
  en: string;
  /** Cheat-sheet key words to build the answer from (3–5 short points), for the exam-day sheet. */
  keys?: string[];
}

/** An obligatory question and the follow-ups the booklet lists after it. */
export interface D2Chain {
  /** What the examiner says to set up the question (the situation line), if the booklet gives one. */
  lead?: string;
  question: D2Question;
  followUps: D2Question[];
}

export interface D2Picture {
  situation: Situation;
  /** The caption printed under the drawing. */
  caption: string;
  /** File name in content-private/speaking/d2-pictures/, when the drawing was extracted. */
  image?: string;
}

export interface D2Topic {
  /** `<year>-<s|v>-<slug>`; for 2015–2020 the same id as src/content/topics.ts. */
  id: string;
  year: number;
  term: 'S' | 'V';
  /** Emne A, B or C on the candidate's sheet. */
  label: 'A' | 'B' | 'C';
  title: string;
  theme: D2Theme;
  /** The examiner's opening: "Her er der to billeder, som viser …". */
  intro: string;
  pictures: [D2Picture, D2Picture];
  /** "Vil du godt beskrive kort, hvad der sker i de to situationer?", when the booklet asks it after the 10-second look. */
  describe?: D2Question;
  /** The first obligatory question, one per picture: the examiner picks one. */
  first: Partial<Record<Situation, D2Chain>>;
  /** The second, broader obligatory question. */
  second: D2Chain;
  /** Where it comes from, e.g. "Censor- og eksaminatorhæfte, PD3 mundtlig, november-december 2023". */
  source: string;
}

/** A reusable question pattern with an answer frame (Patterns pane). */
export interface D2Pattern {
  id: string;
  /** The pattern as the examiner phrases it, e.g. "… Hvorfor tror du, det er sådan?" */
  pattern: string;
  /** What the question wants, in English. */
  wants: string;
  /** A Danish answer frame with gaps, e.g. "Jeg tror, det er, fordi … For eksempel … Derfor …" */
  frame: string;
  /** Useful phrases for this kind of answer. */
  phrases: { da: string; en: string }[];
  /** How many topics in the pack use this pattern (filled by the build script or by hand). */
  count?: number;
}

/**
 * The three areas an exam day draws from: one topic each, offered as A, B
 * and C (Work & economy, Education & society, Health & media).
 */
export const D2_AREAS = [
  { key: 'work', title: 'Work & economy', danish: 'Arbejde og økonomi' },
  { key: 'society', title: 'Education & society', danish: 'Uddannelse og samfund' },
  { key: 'health', title: 'Health & media', danish: 'Sundhed og medier' },
] as const;
export type D2Area = (typeof D2_AREAS)[number]['key'];

/**
 * One exam day's sheet: three topics, A/B/C in area order. Recent sittings
 * reuse whole days from earlier ones, so a day seen before is likely to come
 * back. `status`: 'likely' = not yet seen this sitting; 'used' = already
 * examined this sitting (`seen` lists those dates).
 */
export interface D2Set {
  id: string;
  /** The date this exact set was examined before (YYYY-MM-DD). */
  from: string;
  status: 'likely' | 'used';
  seen?: string[];
  /** The learner's own exam day (YYYY-MM-DD) when this set is known to be the one examined: shown as the Today cheat sheet. */
  examDay?: string;
  /** [work, society, health] topic ids: offered as A, B, C. */
  topics: [string, string, string];
}

/** A preparation page for one topic: background notes, words, phrases and reading. */
export interface D2Prep {
  /** One or two sentences on why the topic matters in Denmark now (English). */
  summary: string;
  /** Short Danish notes grouped under headings (årsager, fordele, ulemper, eksempler, din holdning …). */
  notes: { heading: string; points: string[] }[];
  /** Topic words: nouns with en/et. */
  words: { da: string; gender: 'en' | 'et' | ''; en: string }[];
  /** Ready phrases for answers on this topic. */
  phrases: { da: string; en: string }[];
  /** Further reading, Danish sources preferred; every URL checked to load. */
  links: { title: string; outlet: string; url: string; lang: 'da' | 'en' }[];
}

export interface D2Pack {
  id: typeof D2_PACK_ID;
  version: string;
  topics: D2Topic[];
  patterns: D2Pattern[];
  /** Exam-day sets of three, most likely first. */
  sets?: D2Set[];
  /** Preparation pages by topic id. */
  prep?: Record<string, D2Prep>;
}

/** Which area a topic belongs to, from its position in any set (A = work, B = society, C = health). */
export function areaOf(p: Pick<D2Pack, 'sets'>, topicId: string): D2Area | undefined {
  for (const set of p.sets ?? []) {
    const i = set.topics.indexOf(topicId);
    if (i >= 0) return D2_AREAS[i].key;
  }
  return undefined;
}

/** Every text that gets a play button, in a stable order (the clips to record). */
export function d2SpokenTexts(p: D2Pack): string[] {
  const chain = (c?: D2Chain) =>
    c ? [...(c.lead ? [c.lead] : []), c.question.q, c.question.a, ...c.followUps.flatMap((f) => [f.q, f.a])] : [];
  return [
    ...new Set([
      ...p.topics.flatMap((t) => [
        t.intro,
        ...(t.describe ? [t.describe.q, t.describe.a] : []),
        ...chain(t.first.A),
        ...chain(t.first.B),
        ...chain(t.second),
      ]),
      ...p.patterns.flatMap((x) => [x.frame, ...x.phrases.map((ph) => ph.da)]),
      // Prep pages: the Danish notes, words and phrases each have a play button.
      ...Object.values(p.prep ?? {}).flatMap((pr) => [
        ...pr.notes.flatMap((n) => n.points),
        ...pr.words.map((w) => w.da),
        ...pr.phrases.map((ph) => ph.da),
      ]),
    ]),
  ];
}

/** The examiner's lines (voiced differently from the model answers). */
export function d2ExaminerTexts(p: D2Pack): Set<string> {
  const chain = (c?: D2Chain) => (c ? [...(c.lead ? [c.lead] : []), c.question.q, ...c.followUps.map((f) => f.q)] : []);
  return new Set(
    p.topics.flatMap((t) => [t.intro, ...(t.describe ? [t.describe.q] : []), ...chain(t.first.A), ...chain(t.first.B), ...chain(t.second)]),
  );
}

const words = (s: string) => s.split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

/** Problems with a pack, as readable strings (empty when it is fine). */
export function validateD2Pack(p: D2Pack): string[] {
  const out: string[] = [];
  if (p.id !== D2_PACK_ID) out.push(`pack id must be "${D2_PACK_ID}"`);
  const ids = new Set<string>();
  const q = (where: string, x: D2Question | undefined) => {
    if (!x) return out.push(`${where}: missing question`);
    if (!x.q?.trim() || !x.a?.trim() || !x.en?.trim()) out.push(`${where}: question, answer and English are all needed`);
    if (x.keys && (x.keys.length < 2 || x.keys.length > 5)) out.push(`${where}: cheat-sheet needs 2–5 key words`);
    for (const k of x.keys ?? []) if (words(k) > 7) out.push(`${where}: key "${k}" is a sentence, not key words`);
    const n = words(x.a ?? '');
    if (x.a && (n < 25 || n > 120)) out.push(`${where}: model answer is ${n} words; aim for 40–90`);
  };
  const chain = (where: string, c: D2Chain | undefined) => {
    if (!c) return out.push(`${where}: missing`);
    q(where, c.question);
    c.followUps.forEach((f, i) => q(`${where} follow-up ${i + 1}`, f));
  };
  for (const t of p.topics) {
    const w = t.id || t.title;
    if (!/^\d{4}-[sv]-[a-z0-9-]+$/.test(t.id)) out.push(`${w}: id must look like 2023-v-slug`);
    if (ids.has(t.id)) out.push(`${w}: duplicate id`);
    ids.add(t.id);
    if (!D2_THEMES.includes(t.theme)) out.push(`${w}: unknown theme "${t.theme}"`);
    if (!t.intro?.trim()) out.push(`${w}: missing intro`);
    if (t.pictures?.length !== 2 || t.pictures[0].situation !== 'A' || t.pictures[1].situation !== 'B')
      out.push(`${w}: needs pictures A and B, in that order`);
    for (const pic of t.pictures ?? []) if (!pic.caption?.trim()) out.push(`${w}: picture ${pic.situation} has no caption`);
    if (!t.first?.A && !t.first?.B) out.push(`${w}: needs a first question for picture A or B`);
    chain(`${w} first A`, t.first?.A ?? t.first?.B);
    if (t.first?.A && t.first?.B) chain(`${w} first B`, t.first.B);
    chain(`${w} second`, t.second);
    if (t.describe) q(`${w} describe`, t.describe);
    if (!t.source?.trim()) out.push(`${w}: missing source`);
  }
  for (const set of p.sets ?? []) {
    if (set.topics.length !== 3) out.push(`set ${set.id}: needs three topics`);
    for (const id of set.topics) if (!ids.has(id)) out.push(`set ${set.id}: unknown topic ${id}`);
    if (set.examDay && !/^\d{4}-\d{2}-\d{2}$/.test(set.examDay)) out.push(`set ${set.id}: examDay must be YYYY-MM-DD`);
  }
  for (const [id, prep] of Object.entries(p.prep ?? {})) {
    if (!ids.has(id)) out.push(`prep ${id}: unknown topic`);
    if (!prep.summary?.trim() || !prep.notes?.length || !prep.words?.length || !prep.phrases?.length)
      out.push(`prep ${id}: needs summary, notes, words and phrases`);
    for (const l of prep.links ?? []) if (!/^https:\/\//.test(l.url)) out.push(`prep ${id}: not an https link ${l.url}`);
  }
  const pids = new Set<string>();
  for (const x of p.patterns) {
    if (pids.has(x.id)) out.push(`pattern ${x.id}: duplicate id`);
    pids.add(x.id);
    if (!x.pattern?.trim() || !x.wants?.trim() || !x.frame?.trim()) out.push(`pattern ${x.id}: incomplete`);
  }
  return out;
}
