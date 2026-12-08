import { describe, expect, it } from 'vitest';
import { d2ExaminerTexts, d2SpokenTexts, validateD2Pack } from '../content/speaking/delproeve2';
import { FIXTURE_PACK } from './d2Fixture';
import {
  alsoOnDay,
  buildSteps,
  clock,
  dayLabel,
  filterTopics,
  groupByTheme,
  likelyProgress,
  orderSets,
  pickAnySet,
  pickLikelySet,
  pickSituation,
  pickTopic,
  prepByArea,
  setLabel,
  setOf,
  setProgress,
  setTopics,
  situationsOf,
  stepTitle,
  topicForLetter,
  topicWhen,
  topicsOutsideSets,
} from './d2Session';

/** The first three fixture topics (the older tests were written for these). */
const topics = FIXTURE_PACK.topics.slice(0, 3);
const [cykler, skaerme, motion] = topics;

describe('Delprøve 2 practice logic', () => {
  it('uses a valid fixture', () => {
    expect(validateD2Pack(FIXTURE_PACK)).toEqual([]);
    const examiner = d2ExaminerTexts(FIXTURE_PACK);
    expect(d2SpokenTexts(FIXTURE_PACK).filter((x) => examiner.has(x)).length).toBe(examiner.size);
  });

  it('filters by theme and by not practised yet', () => {
    expect(filterTopics(topics, { kind: 'theme', theme: 'Sundhed' }, {}).map((t) => t.id)).toEqual([motion.id]);
    expect(filterTopics(topics, { kind: 'fresh' }, { [cykler.id]: 1, [motion.id]: true }).map((t) => t.id)).toEqual([skaerme.id]);
    expect(filterTopics(topics, { kind: 'random' }, { [cykler.id]: 1 })).toHaveLength(3);
  });

  it('picks a topic with the rng, avoiding the last one when it can', () => {
    expect(pickTopic(topics, { kind: 'random' }, {}, () => 0)?.id).toBe(cykler.id);
    expect(pickTopic(topics, { kind: 'random' }, {}, () => 0.999)?.id).toBe(motion.id);
    expect(pickTopic(topics, { kind: 'random' }, {}, () => 0, cykler.id)?.id).toBe(skaerme.id);
    expect(pickTopic(topics, { kind: 'theme', theme: 'Sundhed' }, {}, () => 0, motion.id)?.id).toBe(motion.id);
    expect(pickTopic(topics, { kind: 'fresh' }, { [cykler.id]: 1, [skaerme.id]: 1, [motion.id]: 1 })).toBeNull();
    expect(pickTopic(topics, { kind: 'theme', theme: 'Arbejde' }, {})).toBeNull();
  });

  it('lets the examiner pick only a picture that has a first question', () => {
    expect(situationsOf(skaerme)).toEqual(['B']);
    expect(pickSituation(skaerme, () => 0)).toBe('B');
    expect(pickSituation(cykler, () => 0)).toBe('A');
    expect(pickSituation(cykler, () => 0.7)).toBe('B');
  });

  it('walks first question, its follow-ups, second question, its follow-ups', () => {
    const steps = buildSteps(cykler, 'A');
    expect(steps.map((s) => s.kind)).toEqual(['first', 'firstFollow', 'firstFollow', 'second', 'secondFollow']);
    expect(steps[0].lead).toBe('Se på billede A.');
    expect(steps.map(stepTitle)).toEqual(['Question 1', 'Follow-up 1.1', 'Follow-up 1.2', 'Question 2', 'Follow-up 2.1']);
    expect(buildSteps(cykler, 'B').map((s) => s.kind)).toEqual(['first', 'firstFollow', 'second', 'secondFollow']);
    expect(buildSteps(skaerme, 'B').map((s) => s.kind)).toEqual(['first', 'firstFollow', 'second']);
    expect(() => buildSteps(skaerme, 'A')).toThrow();
  });

  it('groups topics by theme in theme order, newest first', () => {
    const g = groupByTheme(topics);
    expect(g.map((x) => x.theme)).toEqual(['Sundhed', 'Teknologi og medier', 'Bolig og transport']);
    expect(
      groupByTheme([motion, cykler, { ...cykler, id: '2031-v-x', year: 2031 }])
        .at(-1)
        ?.topics.map((t) => t.year),
    ).toEqual([2031, 2030]);
  });

  it('formats times and sittings', () => {
    expect(clock(0)).toBe('0:00');
    expect(clock(270)).toBe('4:30');
    expect(topicWhen(skaerme)).toBe('Vinter 2030 · Emne B');
  });
});

describe('Delprøve 2 exam days (sets)', () => {
  const pack = FIXTURE_PACK;
  const [likelySet, usedSet] = pack.sets!;
  const id = (t: { id: string }) => t.id;

  it('puts likely sets first, keeping the pack order', () => {
    const extra = { ...likelySet, id: 'x', status: 'likely' as const };
    const o = orderSets([usedSet, likelySet, extra]);
    expect(o.likely.map((x) => x.id)).toEqual([likelySet.id, 'x']);
    expect(o.used.map((x) => x.id)).toEqual([usedSet.id]);
    expect(orderSets(undefined)).toEqual({ likely: [], used: [] });
  });

  it('maps A, B, C to the set’s topics and areas', () => {
    const rows = setTopics(pack, likelySet);
    expect(rows.map((r) => [r.letter, r.area.key, r.topic.id])).toEqual([
      ['A', 'work', '2031-s-hjemmearbejde'],
      ['B', 'society', '2031-s-efteruddannelse'],
      ['C', 'health', '2031-s-sociale-medier'],
    ]);
    expect(topicForLetter(pack, likelySet, 'B')?.id).toBe('2031-s-efteruddannelse');
    // A topic id the pack lacks is left out rather than crashing.
    const gap = { ...likelySet, topics: ['nope', likelySet.topics[1], likelySet.topics[2]] as [string, string, string] };
    expect(setTopics(pack, gap).map((r) => r.letter)).toEqual(['B', 'C']);
    expect(topicForLetter(pack, gap, 'A')).toBeUndefined();
  });

  it('finds a topic’s day and the other two topics on it', () => {
    expect(setOf(pack, '2030-v-skaerme')?.id).toBe(usedSet.id);
    expect(setOf(pack, '2028-v-genbrug')).toBeUndefined();
    expect(alsoOnDay(pack, likelySet, '2031-s-efteruddannelse').map((r) => [r.letter, r.topic.id])).toEqual([
      ['A', '2031-s-hjemmearbejde'],
      ['C', '2031-s-sociale-medier'],
    ]);
  });

  it('counts practised topics per set and across likely sets', () => {
    const practised = { '2031-s-hjemmearbejde': '2031-01-01', '2030-s-cykler': '2031-01-01' };
    expect(setProgress(likelySet, practised)).toBe(1);
    expect(setProgress(usedSet, {})).toBe(0);
    expect(likelyProgress(pack, practised)).toEqual({ done: 1, total: 3 });
    // A topic in two likely sets counts once.
    const twice = { sets: [likelySet, { ...likelySet, id: 'y' }] };
    expect(likelyProgress(twice, practised)).toEqual({ done: 1, total: 3 });
    expect(likelyProgress({}, practised)).toEqual({ done: 0, total: 0 });
  });

  it('lists topics in no set', () => {
    expect(topicsOutsideSets(pack).map(id)).toEqual(['2028-v-genbrug']);
    expect(topicsOutsideSets({ topics }).map(id)).toEqual(topics.map(id));
  });

  it('draws a likely set, avoiding the last one when it can', () => {
    expect(pickLikelySet(pack, () => 0.99)?.id).toBe(likelySet.id);
    expect(pickLikelySet(pack, () => 0, likelySet.id)?.id).toBe(likelySet.id);
    const two = { sets: [likelySet, { ...likelySet, id: 'z' }, usedSet] };
    expect(pickLikelySet(two, () => 0, likelySet.id)?.id).toBe('z');
    expect(pickLikelySet({ sets: [usedSet] })).toBeNull();
  });

  it('labels a day without time-zone shifts', () => {
    expect(dayLabel('2024-12-02')).toBe('2 Dec 2024');
    expect(dayLabel('2025-01-31')).toBe('31 Jan 2025');
    expect(dayLabel('soon')).toBe('soon');
    expect(setLabel({ from: '2024-12-02' })).toBe('Set from 2 Dec 2024');
  });

  it('groups prep by area, likely topics first, the rest under other', () => {
    expect(prepByArea(pack).map((g) => [g.area, g.topics.map(id)])).toEqual([
      ['work', ['2031-s-hjemmearbejde']],
      ['other', ['2028-v-genbrug']],
    ]);
    // A used-set topic with prep comes after the likely one in its area.
    // (cykler comes first in the pack's topic list.)
    const more = {
      ...pack,
      prep: { ...pack.prep, '2030-s-cykler': pack.prep!['2031-s-hjemmearbejde'] },
    };
    expect(prepByArea(more)[0].topics.map(id)).toEqual(['2031-s-hjemmearbejde', '2030-s-cykler']);
    expect(prepByArea({ topics, sets: [] })).toEqual([]);
  });
});

describe('pickAnySet', () => {
  it('draws from every set, likely or seen, and avoids the one just used', async () => {
    const { FIXTURE_PACK: D2_FIXTURE } = await import('./d2Fixture');
    const sets = D2_FIXTURE.sets ?? [];
    const ids = new Set([0, 0.5, 0.99].map((r) => pickAnySet(D2_FIXTURE, () => r)?.id));
    for (const x of sets) expect(ids.has(x.id)).toBe(true);
    if (sets.length > 1) expect(pickAnySet(D2_FIXTURE, () => 0, sets[0].id)?.id).not.toBe(sets[0].id);
  });
});

describe('exam-day cheat sheet', () => {
  it('finds the set marked as the exam day, and validates cheat-sheet key words', async () => {
    const { FIXTURE_PACK } = await import('./d2Fixture');
    const { validateD2Pack } = await import('../content/speaking/delproeve2');
    const { examDaySet } = await import('./d2Session');
    const pack = structuredClone(FIXTURE_PACK);
    expect(examDaySet(pack)).toBeUndefined();
    const set = pack.sets![0];
    set.examDay = '2026-12-08';
    expect(examDaySet(pack)?.id).toBe(set.id);
    const t = pack.topics.find((x) => x.id === set.topics[0])!;
    t.second.question.keys = ['fordel', 'ulempe'];
    expect(validateD2Pack(pack)).toEqual([]);
    t.second.question.keys = ['det her er en hel sætning med alt for mange ord'];
    expect(validateD2Pack(pack).join('\n')).toMatch(/2–5 key words|is a sentence/);
  });
});

describe('the describe-the-pictures step', () => {
  it('is recorded (examiner voice for the question) and validated when a topic has one', async () => {
    const { FIXTURE_PACK } = await import('./d2Fixture');
    const { d2SpokenTexts, d2ExaminerTexts, validateD2Pack } = await import('../content/speaking/delproeve2');
    const pack = structuredClone(FIXTURE_PACK);
    const q = 'Vil du godt beskrive kort, hvad der sker i de to situationer?';
    pack.topics[0].describe = { q, a: Array(8).fill('På billedet ser jeg nogle mennesker.').join(' '), en: 'Describe.' };
    expect(d2SpokenTexts(pack)).toContain(q);
    expect(d2ExaminerTexts(pack).has(q)).toBe(true);
    expect(validateD2Pack(pack)).toEqual([]);
    pack.topics[0].describe = { q, a: '', en: '' };
    expect(validateD2Pack(pack).join('\n')).toMatch(/describe/);
  });
});
