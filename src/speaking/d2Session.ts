/**
 * The pure logic of a Delprøve 2 practice run (Speak tab, Delprøve 2 ·
 * Simulate): which topic to draw, which picture the examiner asks about, and
 * the order of the questions. No React, no storage: tested on its own.
 */

import {
  D2_AREAS,
  D2_THEMES,
  type D2Area,
  type D2Chain,
  type D2Pack,
  type D2Set,
  type D2Question,
  type D2Theme,
  type D2Topic,
  type Situation,
} from '../content/speaking/delproeve2';

/** A random number in [0, 1); injectable so tests are repeatable. */
export type Rng = () => number;

/** The real exam: about 4½ minutes for the whole part. */
export const D2_EXAM_SECONDS = 270;
/** How long the candidate looks at the two pictures before the first question. */
export const D2_LOOK_SECONDS = 10;

export type TopicFilter = { kind: 'random' } | { kind: 'theme'; theme: D2Theme } | { kind: 'fresh' };

/** The topics a filter allows (`practised`: topic id → when, or true). */
export function filterTopics(topics: D2Topic[], filter: TopicFilter, practised: Record<string, unknown>): D2Topic[] {
  if (filter.kind === 'theme') return topics.filter((t) => t.theme === filter.theme);
  if (filter.kind === 'fresh') return topics.filter((t) => !practised[t.id]);
  return topics;
}

/** Draw a topic as the filter allows, avoiding `avoid` (the one just done) when there is another. */
export function pickTopic(
  topics: D2Topic[],
  filter: TopicFilter,
  practised: Record<string, unknown>,
  rng: Rng = Math.random,
  avoid?: string,
): D2Topic | null {
  const pool = filterTopics(topics, filter, practised);
  if (!pool.length) return null;
  const others = pool.length > 1 && avoid ? pool.filter((t) => t.id !== avoid) : pool;
  return others[Math.min(others.length - 1, Math.floor(rng() * others.length))];
}

/** The pictures the examiner can ask the first question about (those with a chain). */
export function situationsOf(topic: D2Topic): Situation[] {
  return (['A', 'B'] as const).filter((x) => !!topic.first[x]);
}

/** The examiner picks one picture for the first question. */
export function pickSituation(topic: D2Topic, rng: Rng = Math.random): Situation {
  const opts = situationsOf(topic);
  if (!opts.length) throw new Error(`${topic.id}: no first question`);
  return opts[Math.min(opts.length - 1, Math.floor(rng() * opts.length))];
}

export type StepKind = 'first' | 'firstFollow' | 'second' | 'secondFollow';

/** One question in the run, as the examiner asks it. */
export interface D2Step {
  kind: StepKind;
  /** The set-up line spoken before an obligatory question, if any. */
  lead?: string;
  question: D2Question;
  /** 1-based position among this question's follow-ups (follow-up steps only). */
  followUp?: number;
}

const chainSteps = (c: D2Chain, main: 'first' | 'second'): D2Step[] => [
  { kind: main, lead: c.lead, question: c.question },
  ...c.followUps.map((q, i) => ({
    kind: (main === 'first' ? 'firstFollow' : 'secondFollow') as StepKind,
    question: q,
    followUp: i + 1,
  })),
];

/** First question about the chosen picture → its follow-ups → second question → its follow-ups. */
export function buildSteps(topic: D2Topic, situation: Situation): D2Step[] {
  const first = topic.first[situation];
  if (!first) throw new Error(`${topic.id}: no first question for picture ${situation}`);
  return [...chainSteps(first, 'first'), ...chainSteps(topic.second, 'second')];
}

/** A short heading for a step: "Question 1", "Follow-up 1.2", … */
export function stepTitle(step: D2Step): string {
  const n = step.kind === 'first' || step.kind === 'firstFollow' ? 1 : 2;
  return step.followUp ? `Follow-up ${n}.${step.followUp}` : `Question ${n}`;
}

/** Topics per theme, in the fixed theme order, leaving out empty themes; newest first inside a theme. */
export function groupByTheme(topics: D2Topic[]): { theme: D2Theme; topics: D2Topic[] }[] {
  const order = (t: D2Topic) => t.year * 10 + (t.term === 'V' ? 1 : 0);
  return D2_THEMES.map((theme) => ({
    theme,
    topics: topics.filter((t) => t.theme === theme).sort((a, b) => order(b) - order(a) || a.label.localeCompare(b.label)),
  })).filter((g) => g.topics.length);
}

/** "Sommer 2023 · Emne B" ("S" = the May–June sitting, "V" = November–December). */
export function topicWhen(t: Pick<D2Topic, 'year' | 'term' | 'label'>): string {
  return `${t.term === 'S' ? 'Sommer' : 'Vinter'} ${t.year} · Emne ${t.label}`;
}

/** m:ss */
export function clock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/* ── Exam days: sets of three topics, offered as A, B and C ────────── */

export const SET_LETTERS = ['A', 'B', 'C'] as const;
export type SetLetter = (typeof SET_LETTERS)[number];

/** Likely sets first, then used ones, each in the pack's own order (the pack lists the most likely first). */
export function orderSets(sets: D2Set[] | undefined): { likely: D2Set[]; used: D2Set[] } {
  const all = sets ?? [];
  return { likely: all.filter((x) => x.status === 'likely'), used: all.filter((x) => x.status !== 'likely') };
}

/** A set's three topics as A, B, C with their area (left out where the pack has no such topic). */
export function setTopics(
  pack: Pick<D2Pack, 'topics'>,
  set: D2Set,
): { letter: SetLetter; area: (typeof D2_AREAS)[number]; topic: D2Topic }[] {
  return SET_LETTERS.flatMap((letter, i) => {
    const topic = pack.topics.find((x) => x.id === set.topics[i]);
    return topic ? [{ letter, area: D2_AREAS[i], topic }] : [];
  });
}

/** The topic behind A, B or C on a set's sheet. */
export function topicForLetter(pack: Pick<D2Pack, 'topics'>, set: D2Set, letter: SetLetter): D2Topic | undefined {
  return setTopics(pack, set).find((x) => x.letter === letter)?.topic;
}

/** The set a topic belongs to (a likely one when it is in several). */
export function setOf(pack: Pick<D2Pack, 'sets'>, topicId: string): D2Set | undefined {
  const { likely, used } = orderSets(pack.sets);
  return [...likely, ...used].find((x) => x.topics.includes(topicId));
}

/** The other topics of the same exam day. */
export function alsoOnDay(pack: Pick<D2Pack, 'topics'>, set: D2Set, topicId: string) {
  return setTopics(pack, set).filter((x) => x.topic.id !== topicId);
}

/** How many of a set's topics have been practised. */
export function setProgress(set: D2Set, practised: Record<string, unknown>): number {
  return set.topics.filter((id) => !!practised[id]).length;
}

/** Practised / all distinct topics across the likely sets. */
export function likelyProgress(pack: Pick<D2Pack, 'sets'>, practised: Record<string, unknown>): { done: number; total: number } {
  const ids = [...new Set(orderSets(pack.sets).likely.flatMap((x) => x.topics))];
  return { done: ids.filter((id) => !!practised[id]).length, total: ids.length };
}

/** Topics in no set (the Topics pane lists them by theme). */
export function topicsOutsideSets(pack: Pick<D2Pack, 'topics' | 'sets'>): D2Topic[] {
  const inSets = new Set((pack.sets ?? []).flatMap((x) => x.topics));
  return pack.topics.filter((x) => !inSets.has(x.id));
}

/** A random likely set, avoiding `avoid` when there is another; null when there are none. */
export function pickLikelySet(pack: Pick<D2Pack, 'sets'>, rng: Rng = Math.random, avoid?: string): D2Set | null {
  const pool = orderSets(pack.sets).likely;
  if (!pool.length) return null;
  const others = pool.length > 1 && avoid ? pool.filter((x) => x.id !== avoid) : pool;
  return others[Math.min(others.length - 1, Math.floor(rng() * others.length))];
}

/**
 * Any exam day, likely or already seen: days can repeat within a sitting
 * (December 2026 repeated one on its fourth day), so this is the realistic draw.
 */
export function pickAnySet(pack: Pick<D2Pack, 'sets'>, rng: Rng = Math.random, avoid?: string): D2Set | null {
  const pool = pack.sets ?? [];
  if (!pool.length) return null;
  const others = pool.length > 1 && avoid ? pool.filter((x) => x.id !== avoid) : pool;
  return others[Math.min(others.length - 1, Math.floor(rng() * others.length))];
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2024-12-02" → "2 Dec 2024" (no Date: no time zone shifts). */
export function dayLabel(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return iso;
  return `${Number(m[3])} ${MONTHS[Number(m[2]) - 1] ?? m[2]} ${m[1]}`;
}

/** The set marked as the learner's own exam day (the latest, if several): the Today cheat sheet. */
export function examDaySet(pack: Pick<D2Pack, 'sets'>): D2Set | undefined {
  return [...(pack.sets ?? [])].filter((x) => x.examDay).sort((a, b) => (b.examDay! < a.examDay! ? -1 : 1))[0];
}

/** "Set from 2 Dec 2024" */
export function setLabel(set: Pick<D2Set, 'from'>): string {
  return `Set from ${dayLabel(set.from)}`;
}

export type PrepArea = D2Area | 'other';

/**
 * Topics with a prep page by area (A/B/C position in a set; 'other' when in
 * no set), likely-set topics first, then used-set ones, then the rest.
 * Areas without prep are left out.
 */
export function prepByArea(pack: Pick<D2Pack, 'topics' | 'sets' | 'prep'>): { area: PrepArea; topics: D2Topic[] }[] {
  const prep = pack.prep ?? {};
  const { likely, used } = orderSets(pack.sets);
  const rank = (id: string) => (likely.some((x) => x.topics.includes(id)) ? 0 : used.some((x) => x.topics.includes(id)) ? 1 : 2);
  const areaFor = (id: string): PrepArea => {
    for (const set of [...likely, ...used]) {
      const i = set.topics.indexOf(id);
      if (i >= 0) return D2_AREAS[i].key;
    }
    return 'other';
  };
  const withPrep = pack.topics.filter((x) => prep[x.id]);
  const areas: PrepArea[] = [...D2_AREAS.map((a) => a.key), 'other'];
  return areas
    .map((area) => ({
      area,
      topics: withPrep
        .filter((x) => areaFor(x.id) === area)
        .map((x, i) => ({ x, i }))
        .sort((a, b) => rank(a.x.id) - rank(b.x.id) || a.i - b.i)
        .map(({ x }) => x),
    }))
    .filter((g) => g.topics.length);
}
