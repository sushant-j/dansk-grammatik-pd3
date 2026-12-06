/**
 * The Delprøve 2 practice pack (content-private/speaking, kept out of git) is
 * well-formed, its clip manifest covers every spoken text, and every picture
 * it names is there. Runs only where the pack exists: the machine that builds
 * and uploads it. Failures name topics by id and texts by position, never by
 * their (private) wording.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { timingProblems, type WordTiming } from '../../speaking/wordTimings';
import { d2SpokenTexts, validateD2Pack, type D2Pack } from './delproeve2';

const DIR = path.join(__dirname, '../../../content-private/speaking');
const PACK = path.join(DIR, 'delproeve2.json');
const AUDIO = path.join(DIR, 'audio-d2.json');

// Parsed inside each test, so a half-written file fails one test, not the whole run.
const pack = () => JSON.parse(fs.readFileSync(PACK, 'utf8')) as D2Pack;
const manifest = () =>
  JSON.parse(fs.readFileSync(AUDIO, 'utf8')) as { files: Record<string, string>; timings?: Record<string, WordTiming[]> };

describe.skipIf(!fs.existsSync(PACK))('private Delprøve 2 pack (content-private/speaking)', () => {
  it('passes the validator', () => {
    expect(validateD2Pack(pack())).toEqual([]);
  });

  it('has every picture it names in d2-pictures/', () => {
    const missing = pack().topics.flatMap((t) =>
      t.pictures.filter((p) => p.image && !fs.existsSync(path.join(DIR, 'd2-pictures', p.image))).map((p) => `${t.id} picture ${p.situation}`),
    );
    expect(missing).toEqual([]);
  });

  it.skipIf(!fs.existsSync(AUDIO))('has a recorded clip for every spoken text (else run npm run speaking:audio)', () => {
    const files = manifest().files;
    const missing = d2SpokenTexts(pack())
      .map((text, i) => ({ i, name: files[text] }))
      .filter((x) => !x.name || !fs.existsSync(path.join(DIR, 'audio-d2', path.basename(x.name))))
      .map((x) => `text #${x.i}`);
    expect(missing).toEqual([]);
  });

  it.skipIf(!fs.existsSync(AUDIO))('has word timings that fit their texts (else run npm run speaking:audio -- --timings)', () => {
    const m = manifest();
    const bad = Object.entries(m.files)
      .map(([text, name]) => ({ name, p: m.timings?.[name] ? timingProblems(text, m.timings[name]) : [] }))
      .filter((x) => x.p.length)
      .map((x) => `${x.name}: ${x.p[0]}`);
    expect(bad).toEqual([]);
  });
});
