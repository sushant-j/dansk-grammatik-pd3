import { describe, expect, it } from 'vitest';
import { CRITERIA_GROUPS, CRITERIA_SOURCES, criteriaFor, validateCriteria } from './criteria';

describe('PD3 oral criteria', () => {
  it('is complete, sourced and links over https', () => {
    expect(validateCriteria()).toEqual([]);
  });

  it('uses every source it lists', () => {
    const used = new Set(CRITERIA_GROUPS.flatMap((g) => g.items.map((c) => c.source)));
    for (const s of CRITERIA_SOURCES) expect(used.has(s.key)).toBe(true);
  });

  it('flags a broken item', () => {
    const bad = [{ title: 'X', titleEn: 'X', intro: '', items: [{ da: 'a', en: '', tip: 't', source: 'nope' as never }] }];
    expect(validateCriteria(bad)).toHaveLength(3); // incomplete, unknown source, and nothing for Delprøve 2
  });

  it('splits the groups by part, with the language group in both', () => {
    const one = criteriaFor(1).map((g) => g.title);
    const two = criteriaFor(2).map((g) => g.title);
    expect(one).toContain('Præsentationen');
    expect(one).not.toContain('Spørgsmål til emnet');
    expect(two).toEqual(['Spørgsmål til emnet', 'Dit sprog']);
  });
});
