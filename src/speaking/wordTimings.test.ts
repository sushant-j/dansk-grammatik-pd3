import { describe, expect, it } from 'vitest';
import { alignBoundaries, clipWindow, timingProblems, trimSelection, type BoundaryEvent, type WordTiming } from './wordTimings';

// Invented sentences only: the learner's own texts never go in tests.
const TEXT = 'Æbler og pærer gror i Søs have, når solen skinner.';

const ms = (n: number) => n * 10_000;
const word = (text: string, t: number, d: number): BoundaryEvent => ({ text, audioOffset: ms(t), duration: ms(d), boundaryType: 'WordBoundary' });

const EVENTS: BoundaryEvent[] = [
  word('Æbler', 50, 400),
  word('og', 460, 120),
  word('pærer', 600, 380),
  word('gror', 1000, 300),
  word('i', 1310, 80),
  word('Søs', 1400, 250),
  word('have', 1660, 300),
  { text: ',', audioOffset: ms(1960), duration: ms(10), boundaryType: 'PunctuationBoundary' },
  word('når', 2200, 200),
  word('solen', 2410, 330),
  word('skinner', 2750, 450),
  { text: '.', audioOffset: ms(3200), duration: ms(10), boundaryType: 'PunctuationBoundary' },
];

const TIMINGS = alignBoundaries(TEXT, EVENTS);
const at = (w: string) => TEXT.indexOf(w);

describe('alignBoundaries', () => {
  it('finds every word, æøå included, and converts ticks to ms', () => {
    expect(TIMINGS).toHaveLength(10);
    expect(TIMINGS[0]).toEqual([0, 5, 50, 400]);
    expect(TIMINGS[2]).toEqual([at('pærer'), 5, 600, 380]);
    expect(TIMINGS[5]).toEqual([at('Søs'), 3, 1400, 250]);
    expect(TIMINGS[7]).toEqual([at('når'), 3, 2200, 200]);
    expect(timingProblems(TEXT, TIMINGS)).toEqual([]);
  });

  it('drops punctuation and skips words it cannot place without losing the rest', () => {
    const t = alignBoundaries('Der er 3 katte her.', [word('Der', 0, 100), word('er', 100, 100), word('tre', 200, 200), word('katte', 400, 300), word('her', 700, 200)]);
    expect(t.map(([s, l]) => 'Der er 3 katte her.'.slice(s, s + l))).toEqual(['Der', 'er', 'katte', 'her']);
  });

  it('matches repeated words in order and ignores case differences', () => {
    const text = 'Ja, ja og ja.';
    const t = alignBoundaries(text, [word('ja', 0, 100), word('ja', 200, 100), word('og', 300, 100), word('ja', 400, 100)]);
    expect(t.map(([s]) => s)).toEqual([0, 4, 7, 10]);
  });
});

describe('trimSelection', () => {
  it('drops spaces and punctuation at the edges', () => {
    const s = at('have');
    expect(trimSelection(TEXT, s - 1, s + 6)).toEqual({ start: s, end: s + 4 });
  });
  it('accepts a backwards selection and clamps to the text', () => {
    expect(trimSelection(TEXT, TEXT.length + 10, at('skinner'))).toEqual({ start: at('skinner'), end: at('skinner') + 7 });
    expect(trimSelection(TEXT, -5, 3)).toEqual({ start: 0, end: 3 });
  });
  it('returns null for only spaces or punctuation', () => {
    expect(trimSelection(TEXT, at(','), at(',') + 2)).toBeNull();
    expect(trimSelection(TEXT, 4, 4)).toBeNull();
  });
});

describe('clipWindow', () => {
  it('pads one word only into the silence around it, never into its neighbours', () => {
    // pærer: 600–980 ms; "og" ends at 580 and "gror" starts at 1000.
    const s = at('pærer');
    expect(clipWindow(TEXT, TIMINGS, s, s + 5)).toEqual({ startMs: 580, endMs: 1000, first: 2, last: 2 });
  });

  it('pads fully where there is a long pause', () => {
    // når: 2200–2400 ms, after "have," which ends at 1960.
    const s = at('når');
    expect(clipWindow(TEXT, TIMINGS, s, s + 3)).toMatchObject({ startMs: 2120, endMs: 2410 });
  });

  it('widens a part of a word to the whole word', () => {
    const s = at('skinner');
    expect(clipWindow(TEXT, TIMINGS, s + 2, s + 4, { padMs: 0 })).toEqual({ startMs: 2750, endMs: 3200, first: 9, last: 9 });
  });

  it('spans a phrase across a comma, from the first word to the end of the last', () => {
    const w = clipWindow(TEXT, TIMINGS, at('Søs'), at('solen') + 5, { padMs: 0 })!;
    expect([w.first, w.last, w.startMs, w.endMs]).toEqual([5, 8, 1400, 2740]);
  });

  it('keeps the padding inside the clip', () => {
    expect(clipWindow(TEXT, TIMINGS, 0, 5, { padMs: 80 })!.startMs).toBe(0);
    expect(clipWindow(TEXT, TIMINGS, at('skinner'), TEXT.length, { padMs: 80, clipMs: 3250 })!.endMs).toBe(3250);
  });

  it('is null without timings or without a word in the selection', () => {
    expect(clipWindow(TEXT, undefined, 0, 5)).toBeNull();
    expect(clipWindow(TEXT, [], 0, 5)).toBeNull();
    expect(clipWindow(TEXT, TIMINGS, at(','), at(',') + 1)).toBeNull();
    const gap: WordTiming[] = [[0, 5, 0, 100]];
    expect(clipWindow(TEXT, gap, at('have'), at('have') + 4)).toBeNull();
  });
});

describe('timingProblems', () => {
  it('flags words past the end of the text or out of order', () => {
    expect(timingProblems('kort', [[0, 9, 0, 100]])).toHaveLength(1);
    expect(timingProblems('to ord', [[3, 3, 500, 100], [0, 2, 100, 100]]).length).toBeGreaterThan(0);
  });
});
