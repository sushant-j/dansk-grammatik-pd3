import { describe, expect, it } from 'vitest';
import { CRITERIA_GROUPS, CRITERIA_SOURCES, validateCriteria } from './criteria';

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
    expect(validateCriteria(bad)).toHaveLength(2);
  });
});
