#!/usr/bin/env node
/**
 * Generate neural Danish audio for the Speak tab with Azure AI Speech, with
 * the time each word is said (for playing a selected phrase).
 *
 *   npm run speaking:audio            # make missing clips, delete stale ones
 *   npm run speaking:audio -- --timings   # also add word timings to clips made before timings existed
 *   npm run speaking:audio -- --voice da-DK-JeppeNeural   # switch voice (regenerates all)
 *
 * Reads AZURE_SPEECH_KEY and AZURE_SPEECH_REGION from .env.local (never
 * EXPO_PUBLIC_: the key must not reach the app bundle). Every text with a play
 * button in content-private/speaking/my-topic.json becomes one MP3 in
 * content-private/speaking/audio/, named by a hash of voice + text, so editing
 * a sentence only re-generates that sentence. The manifest audio.json next to
 * it maps each text to its file, and each file to its word timings:
 *   { voice, files: { text → file }, timings: { file → [[char start, char length, ms, ms], …] } }
 *
 * If content-private/speaking/delproeve2.json (the Delprøve 2 pack) exists,
 * its texts (d2SpokenTexts) get clips too, in audio-d2/ with the manifest
 * audio-d2.json ({ voices, fileVoices: { file → voice }, files, timings }):
 * the examiner's lines (d2ExaminerTexts) in da-DK-JeppeNeural, model answers
 * and phrases in the Delprøve 1 voice. Each set only cleans up its own folder.
 * The crash course (src/content/speaking/crashCourse.ts) is generic, so its
 * clips are public: public/audio/crash/ with the bundled manifest
 * src/content/speaking/crash-audio.json; the questions it plays as heard
 * (crashHeardTexts) in the examiner's voice. `--only d1|d2|crash` makes one
 * set; `--parallel N` (default 4) sends N requests at once.
 *
 * The Delprøve 1 and 2 clips stay out of git and the bundle; `npm run speaking:upload` puts
 * it in owner-only Supabase storage.
 *
 * Word timings come from the Speech SDK's word-boundary events (the REST API
 * has none), so clips are made through the SDK. `--timings` re-synthesises
 * clips that have no timings yet (about the topic's length in characters,
 * once: well inside the free tier's 0.5M a month). If the new audio is
 * byte-for-byte the old clip, only the timings are added; otherwise the new
 * audio is kept under a new name (`<hash>-<content hash>.mp3`), so the upload
 * replaces the clip and its timings always describe the audio actually played.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as sdk from 'microsoft-cognitiveservices-speech-sdk';
import { alignBoundaries } from '../src/speaking/wordTimings.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'content-private/speaking');
const topicPath = join(dir, 'my-topic.json');
const outDir = join(dir, 'audio');
const manifestPath = join(dir, 'audio.json');
/** Delprøve 2: the pack, and its clips in a folder of their own, so neither set's cleanup touches the other's. */
const d2PackPath = join(dir, 'delproeve2.json');
const d2OutDir = join(dir, 'audio-d2');
const d2ManifestPath = join(dir, 'audio-d2.json');
/** The crash course (generic, public): clips in public/ (served with the web app), manifest bundled. */
const crashOutDir = join(root, 'public/audio/crash');
const crashManifestPath = join(root, 'src/content/speaking/crash-audio.json');
/** The examiner's voice in Delprøve 2 (model answers keep the Delprøve 1 voice). */
const EXAMINER_VOICE = 'da-DK-JeppeNeural';

function loadEnv() {
  const p = join(root, '.env.local');
  if (!existsSync(p)) return;
  for (const line of readFileSync(p, 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

/** The texts with a play button on the Speak tab (same list as spokenTexts() in src/content/speaking/topic.ts). */
function speakingTexts() {
  const t = JSON.parse(readFileSync(topicPath, 'utf8'));
  return [
    ...new Set([
      t.monologue.map((m) => m.da).join(' '),
      ...t.monologue.map((m) => m.da),
      ...t.followUps.flatMap((f) => [f.q, f.a, ...(f.followUp ? [f.followUp.q, f.followUp.a] : [])]),
      ...t.words.flatMap((g) => g.items.map((w) => w.da)),
      ...(t.examples ?? []).flatMap((e) => [
        ...e.sections.map((s) => s.da),
        ...e.followUps.flatMap((f) => [f.q, f.a, ...(f.followUp ? [f.followUp.q, f.followUp.a] : [])]),
        ...e.words.map((w) => w.da),
      ]),
    ]),
  ];
}

const xml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Synthesise one text: the MP3 and its word timings ([char start, char length, start ms, duration ms]). */
async function synthesize(text, voice, key, region) {
  const ssml =
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="da-DK">` +
    `<voice name="${voice}"><prosody rate="-5%">${xml(text)}</prosody></voice></speak>`;
  const config = sdk.SpeechConfig.fromSubscription(key, region);
  config.speechSynthesisOutputFormat = sdk.SpeechSynthesisOutputFormat.Audio24Khz48KBitRateMonoMp3;
  for (let attempt = 1; ; attempt++) {
    // No audio config: keep the audio in memory instead of playing it.
    const synth = new sdk.SpeechSynthesizer(config, null);
    const events = [];
    synth.wordBoundary = (_, e) =>
      events.push({
        text: e.text,
        audioOffset: e.audioOffset,
        duration: e.duration,
        boundaryType: e.boundaryType,
      });
    const result = await new Promise((resolve, reject) => synth.speakSsmlAsync(ssml, resolve, reject)).finally(() =>
      synth.close(),
    );
    if (result.reason === sdk.ResultReason.SynthesizingAudioCompleted) {
      return {
        audio: Buffer.from(result.audioData),
        timings: alignBoundaries(text, events),
      };
    }
    const why = sdk.CancellationDetails.fromResult(result);
    const details = String(why.errorDetails ?? result.errorDetails ?? '');
    // The free F0 tier allows only a few requests a minute: wait and retry. Over
    // the SDK's websocket a throttle can also arrive as a connection error.
    const throttled =
      why.ErrorCode === sdk.CancellationErrorCode.TooManyRequests || /429|too ?many ?requests|throttl|1006|unable to contact server/i.test(details);
    if (throttled && attempt < 12) {
      process.stdout.write('(rate limit, waiting 10s)');
      await new Promise((r) => setTimeout(r, 10_000));
      continue;
    }
    throw new Error(`Azure TTS: ${details.slice(0, 200)}`);
  }
}

const sha = (buf) => createHash('sha1').update(buf).digest('hex').slice(0, 8);

/**
 * Make the clips for one set of texts in `outDir`, reusing what is there and
 * deleting clips of that folder the set no longer uses. `voiceOf(text)` picks
 * the voice; a clip's name hashes voice + text. `save(files, timings)` writes
 * the manifest. Returns counts for the report.
 */
async function syncClips({ texts, voiceOf, outDir, old, save, backfill, key, region, parallel = 1 }) {
  mkdirSync(outDir, { recursive: true });
  const oldTimings = old.timings ?? {};
  const files = {};
  const timings = {};
  let made = 0;
  let timed = 0;
  let replaced = 0;
  let chars = 0;
  // A pool of `parallel` workers takes the texts in turn; a throttled request waits and retries on its own.
  const queue = [...texts];
  let failed = null;
  const work = async (text) => {
    const voice = voiceOf(text);
    const base = createHash('sha1').update(`${voice}|${text}`).digest('hex').slice(0, 16);
    // A clip re-recorded for its timings carries a content hash: keep using it.
    const prev = old.files?.[text];
    let name = prev && prev.startsWith(base) && existsSync(join(outDir, prev)) ? prev : `${base}.mp3`;
    const have = existsSync(join(outDir, name));
    if (have && (oldTimings[name] || !backfill)) {
      files[text] = name;
      if (oldTimings[name]) timings[name] = oldTimings[name];
      return;
    }
    const got = await synthesize(text, voice, key, region);
    chars += text.length;
    if (!have) {
      writeFileSync(join(outDir, name), got.audio);
      made++;
    } else if (!readFileSync(join(outDir, name)).equals(got.audio)) {
      // Different audio from the same text: the timings fit only the new one.
      name = `${base}-${sha(got.audio)}.mp3`;
      writeFileSync(join(outDir, name), got.audio);
      replaced++;
    } else {
      timed++;
    }
    files[text] = name;
    timings[name] = got.timings;
    process.stdout.write('.');
  };
  const worker = async () => {
    while (queue.length && !failed) {
      const text = queue.shift();
      try {
        await work(text);
      } catch (e) {
        failed = failed ?? e;
      }
    }
  };
  try {
    await Promise.all(Array.from({ length: Math.max(1, parallel) }, worker));
    if (failed) throw failed;
  } catch (e) {
    // Keep what is done if a run stops part-way: the clips are on disk, and their timings cost a synthesis each.
    save({ ...old.files, ...files }, { ...oldTimings, ...timings });
    console.error(`\nStopped after ${made + timed + replaced} clips; progress saved, run again to continue.`);
    throw e;
  }
  const keep = new Set(Object.values(files));
  let removed = 0;
  for (const f of readdirSync(outDir)) {
    if (f.endsWith('.mp3') && !keep.has(f)) {
      rmSync(join(outDir, f));
      removed++;
    }
  }
  save(files, timings);
  const untimed = texts.filter((t) => !timings[files[t]]).length;
  return { count: texts.length, made, timed, replaced, chars, removed, untimed };
}

const report = (what, r) =>
  console.log(
    `\n${what}: ${r.count} clips (${r.made} new, ${r.timed} given timings, ${r.replaced} re-recorded with timings, ` +
      `${r.chars} characters sent; ${r.removed} stale removed).` +
      (r.untimed ? `\n${r.untimed} clips have no word timings: run npm run speaking:audio -- --timings` : ''),
  );

async function main() {
  loadEnv();
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) {
    console.error('Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in .env.local first.');
    process.exit(1);
  }
  const vi = process.argv.indexOf('--voice');
  const backfill = process.argv.includes('--timings');
  const pi = process.argv.indexOf('--parallel');
  const parallel = pi > 0 ? Number(process.argv[pi + 1]) || 1 : 4;
  const only = process.argv.indexOf('--only') > 0 ? process.argv[process.argv.indexOf('--only') + 1] : null;
  const old = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { voice: '', files: {} };
  const voice = vi > 0 ? process.argv[vi + 1] : old.voice || 'da-DK-ChristelNeural';

  // ── Delprøve 1: the learner's own topic ──
  if ((!only || only === 'd1') && existsSync(topicPath)) {
    const r = await syncClips({
      texts: speakingTexts(),
      voiceOf: () => voice,
      outDir,
      old,
      save: (files, timings) => writeFileSync(manifestPath, JSON.stringify({ voice, files, timings }, null, 2) + '\n'),
      backfill,
      key,
      region,
      parallel,
    });
    report(`Delprøve 1, ${voice}`, r);
  }

  // ── Delprøve 2: the practice pack. Examiner lines in a second voice; own folder and manifest ──
  if ((!only || only === 'd2') && existsSync(d2PackPath)) {
    const { d2SpokenTexts, d2ExaminerTexts } = await import('../src/content/speaking/delproeve2.ts');
    const pack = JSON.parse(readFileSync(d2PackPath, 'utf8'));
    const examiner = d2ExaminerTexts(pack);
    const voices = { examiner: EXAMINER_VOICE, answer: voice };
    const oldD2 = existsSync(d2ManifestPath) ? JSON.parse(readFileSync(d2ManifestPath, 'utf8')) : { files: {} };
    const voiceOf = (text) => (examiner.has(text) ? voices.examiner : voices.answer);
    const r = await syncClips({
      texts: d2SpokenTexts(pack),
      voiceOf,
      outDir: d2OutDir,
      old: oldD2,
      save: (files, timings) =>
        writeFileSync(
          d2ManifestPath,
          JSON.stringify(
            { voices, fileVoices: Object.fromEntries(Object.entries(files).map(([text, f]) => [f, voiceOf(text)])), files, timings },
            null,
            2,
          ) + '\n',
        ),
      backfill,
      key,
      region,
      parallel,
    });
    report(`Delprøve 2, examiner ${voices.examiner}, answers ${voices.answer}`, r);
  }

  // ── The crash course: public and generic, so its clips are static files served with the app ──
  if (!only || only === 'crash') {
    const { crashSpokenTexts, crashHeardTexts } = await import('../src/content/speaking/crashCourse.ts');
    const heard = crashHeardTexts();
    const voices = { examiner: EXAMINER_VOICE, answer: voice };
    const old = existsSync(crashManifestPath) ? JSON.parse(readFileSync(crashManifestPath, 'utf8')) : { files: {} };
    const r = await syncClips({
      texts: crashSpokenTexts(),
      voiceOf: (text) => (heard.has(text) ? voices.examiner : voices.answer),
      outDir: crashOutDir,
      old,
      save: (files, timings) => writeFileSync(crashManifestPath, JSON.stringify({ voices, files, timings }) + '\n'),
      backfill,
      key,
      region,
      parallel,
    });
    report(`Crash course, questions ${voices.examiner}, the rest ${voices.answer}`, r);
  }
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
