/**
 * The learner's own speaking topic (content-private/speaking, kept out of git)
 * is well-formed, and its audio manifest covers every spoken text. Runs only
 * where that folder exists: the machine that writes and uploads it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { timingProblems, type WordTiming } from '../../speaking/wordTimings';
import { spokenTexts, validateSpeakingTopic, type SpeakingTopic } from './topic';

const DIR = path.join(__dirname, '../../../content-private/speaking');
const TOPIC = path.join(DIR, 'my-topic.json');
const AUDIO = path.join(DIR, 'audio.json');

describe.skipIf(!fs.existsSync(TOPIC))('private speaking topic (content-private/speaking)', () => {
  const topic = JSON.parse(fs.readFileSync(TOPIC, 'utf8')) as SpeakingTopic;

  it('passes the validator', () => {
    expect(validateSpeakingTopic(topic)).toEqual([]);
  });

  it.skipIf(!fs.existsSync(AUDIO))('has a recorded clip for every spoken text (else run npm run speaking:audio)', () => {
    const audio = JSON.parse(fs.readFileSync(AUDIO, 'utf8')) as { files: Record<string, string> };
    const missing = spokenTexts(topic).filter((t) => !audio.files[t] || !fs.existsSync(path.join(DIR, 'audio', path.basename(audio.files[t]))));
    expect(missing).toEqual([]);
  });

  it.skipIf(!fs.existsSync(AUDIO))('has word timings that fit their texts (else run npm run speaking:audio -- --timings)', () => {
    const audio = JSON.parse(fs.readFileSync(AUDIO, 'utf8')) as { files: Record<string, string>; timings?: Record<string, WordTiming[]> };
    // Report by position, not text: test output shouldn't quote the private topic.
    const bad = Object.entries(audio.files)
      .map(([text, name]) => ({ name, p: audio.timings?.[name] ? timingProblems(text, audio.timings[name]) : [] }))
      .filter((x) => x.p.length)
      .map((x) => `${x.name}: ${x.p[0]}`);
    expect(bad).toEqual([]);
  });
});
