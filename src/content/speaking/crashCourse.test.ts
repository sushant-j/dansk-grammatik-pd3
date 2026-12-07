import { describe, expect, it } from 'vitest';
import * as cc from './crashCourse';

describe('speaking crash course', () => {
  it('is complete', () => {
    expect(cc.validateCrashCourse()).toEqual([]);
  });

  it('has a play button text for every phrase, question and model answer', () => {
    const texts = new Set(cc.crashSpokenTexts());
    for (const g of cc.PHRASE_GROUPS) for (const p of g.phrases) expect(texts.has(p.da)).toBe(true);
    for (const q of cc.QUESTION_TYPES) expect(texts.has(q.example.q) && texts.has(q.example.a)).toBe(true);
  });

  it('never reads a separator aloud', () => {
    for (const x of cc.crashSpokenTexts()) expect(x).not.toMatch(/[\/·]/);
    expect(cc.spoken('ofte · tit')).toBe('ofte, tit');
    expect(cc.spoken('er/har gået')).toBe('er, har gået');
  });

  it('stays generic: nothing from the learner’s own topic', () => {
    const all = JSON.stringify(cc).toLowerCase();
    expect(all.length).toBeGreaterThan(20000);
    for (const word of ['herlev', 'hindu', 'indien', 'folkekirke', 'kirke']) expect(all).not.toContain(word);
  });
});
