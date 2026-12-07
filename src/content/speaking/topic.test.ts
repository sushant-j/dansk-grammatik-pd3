/**
 * The speaking-topic validator, on a small inline fixture so it always runs.
 * The real (private) topic is checked in private.test.ts when present.
 */
import { describe, expect, it } from 'vitest';
import { exampleShares, spokenTexts, validateSpeakingTopic, type ExampleTalk, type SpeakingTopic } from './topic';

const sentence = 'Det her er en helt almindelig dansk sætning med ti ord i alt.'; // 13 words
const fixture = (): SpeakingTopic => ({
  id: 'fixture',
  title: 'Et emne',
  version: 'Draft 1',
  monologue: Array.from({ length: 4 }, (_, i) => ({
    heading: `Del ${i + 1}`,
    seconds: 30,
    da: Array(5).fill(sentence).join(' '),
    en: 'English.',
    notes: ['nøgleord – nøgleord'],
  })),
  kinds: {
    clarify: { title: 'Clarify', danish: '…', hint: '…' },
    elaborate: { title: 'Elaborate', danish: '…', hint: '…' },
    explain: { title: 'Explain', danish: '…', hint: '…' },
    position: { title: 'Position', danish: '…', hint: '…' },
  },
  followUps: (['clarify', 'elaborate', 'explain', 'position'] as const).map((kind) => ({ kind, q: `${kind}?`, a: 'Svar, fordi …', en: 'Answer.' })),
  rescue: [],
  words: [{ title: 'Ord', items: [{ da: 'kirke', gender: 'en', en: 'church' }] }],
  reading: [{ title: 'Kilde', outlet: 'X', date: '2026', url: 'https://example.dk/a', paywall: false, summaryDa: '…', summaryEn: '…', facts: [] }],
  factChecks: [{ claim: 'Fakta', source: 'X', url: 'https://example.dk/a' }],
});

describe('validateSpeakingTopic', () => {
  it('accepts a well-formed topic', () => {
    expect(validateSpeakingTopic(fixture())).toEqual([]);
  });

  it('flags a monologue that is too long, a missing question kind and an unsourced fact', () => {
    const t = fixture();
    t.monologue[0].da += ' ' + Array(10).fill(sentence).join(' ');
    t.followUps = t.followUps.filter((f) => f.kind !== 'position');
    t.factChecks.push({ claim: 'Ny', source: 'Y', url: 'https://example.dk/b' });
    const p = validateSpeakingTopic(t).join('\n');
    expect(p).toMatch(/words; aim for 240–300/);
    expect(p).toMatch(/kind "position"/);
    expect(p).toMatch(/missing from the reading pack/);
  });

  it('flags notes written as full sentences', () => {
    const t = fixture();
    t.monologue[1].notes = [sentence];
    expect(validateSpeakingTopic(t).join('\n')).toMatch(/not key words/);
  });

  it('lists every text with a play button once', () => {
    const texts = spokenTexts(fixture());
    expect(new Set(texts).size).toBe(texts.length);
    expect(texts).toContain('kirke');
  });

  it('checks example talks without the 2-minute rule, and flags missing analysis', () => {
    const ex: ExampleTalk = {
      id: 'ex',
      title: 'Eksempel',
      grade: '4',
      caveat: '…',
      sections: [{ heading: 'Del', da: Array(40).fill(sentence).join(' '), en: 'English.', comment: '' }],
      strengths: [],
      improve: [],
      factChecks: [],
      forYou: [],
      followUps: [{ q: 'Hvorfor?', a: 'Fordi …', en: 'Because …', followUp: { q: 'Og så?', a: '', en: '…' } }],
      words: [],
    };
    const t = fixture();
    t.examples = [ex];
    const p = validateSpeakingTopic(t).join('\n');
    expect(p).not.toMatch(/240–300/);
    expect(p).toMatch(/needs Danish, English and a comment/);
    expect(p).toMatch(/incomplete follow-up/);
    expect(spokenTexts(t)).toContain('Og så?');
  });

  it('measures each example section’s share of the talk', () => {
    const shares = exampleShares({
      sections: [
        { heading: 'a', da: 'en to tre', en: '', comment: '' },
        { heading: 'b', da: 'fire', en: '', comment: '' },
      ],
    } as ExampleTalk);
    expect(shares.map((x) => x.words)).toEqual([3, 1]);
    expect(shares[0].share).toBeCloseTo(0.75);
  });
});

describe('follow-up probes', () => {
  it('records a probe and flags an incomplete one', async () => {
    const { spokenTexts, validateSpeakingTopic } = await import('./topic');
    const base = fixture();
    base.followUps[0].followUp = { q: 'Hvordan det?', a: 'Sådan her, fordi det giver mening.', en: 'Like this.' };
    expect(spokenTexts(base)).toContain('Hvordan det?');
    expect(validateSpeakingTopic(base)).toEqual(validateSpeakingTopic(fixture()));
    base.followUps[0].followUp = { q: 'Hvordan?', a: '', en: '' };
    expect(validateSpeakingTopic(base).some((p: string) => p.startsWith('probe incomplete'))).toBe(true);
  });
});

describe('the talk map', () => {
  const branch = (name: string) => ({ name, opener: 'Først …', keywords: ['nøgleord'], link: 'Derfor', result: 'et resultat' });

  it('accepts one branch per monologue section', () => {
    const t = fixture();
    t.map = { hub: 'Emnet', branches: t.monologue.map((m) => branch(m.heading)) };
    expect(validateSpeakingTopic(t)).toEqual([]);
  });

  it('flags a branch count that does not match the talk, and a sentence as a key word', () => {
    const t = fixture();
    t.map = { hub: 'Emnet', branches: [branch('A'), { ...branch('B'), keywords: ['det her er en hel sætning med alt for mange ord'] }] };
    const p = validateSpeakingTopic(t).join('\n');
    expect(p).toMatch(/2 branches for 4 monologue sections/);
    expect(p).toMatch(/is a sentence, not key words/);
  });
});
