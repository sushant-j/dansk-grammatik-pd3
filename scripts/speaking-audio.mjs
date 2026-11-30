#!/usr/bin/env node
/**
 * Generate neural Danish audio for the Speak tab with Azure AI Speech.
 *
 *   npm run speaking:audio            # make missing clips, delete stale ones
 *   npm run speaking:audio -- --voice da-DK-JeppeNeural   # switch voice (regenerates all)
 *
 * Reads AZURE_SPEECH_KEY and AZURE_SPEECH_REGION from .env.local (never
 * EXPO_PUBLIC_: the key must not reach the app bundle). Every text with a play
 * button in content-private/speaking/my-topic.json becomes one MP3 in
 * content-private/speaking/audio/, named by a hash of voice + text, so editing
 * a sentence only re-generates that sentence. The manifest audio.json next to
 * it maps each text to its file. All of it stays out of git and the bundle;
 * `npm run speaking:upload` puts it in owner-only Supabase storage.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'content-private/speaking');
const topicPath = join(dir, 'my-topic.json');
const outDir = join(dir, 'audio');
const manifestPath = join(dir, 'audio.json');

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
      ...t.followUps.flatMap((f) => [f.q, f.a]),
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

async function synthesize(text, voice, key, region) {
  const ssml =
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="da-DK">` +
    `<voice name="${voice}"><prosody rate="-5%">${xml(text)}</prosody></voice></speak>`;
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, {
      method: 'POST',
      headers: {
        'Ocp-Apim-Subscription-Key': key,
        'Content-Type': 'application/ssml+xml',
        'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
        'User-Agent': 'speaking-audio-script',
      },
      body: ssml,
    });
    if (res.ok) return Buffer.from(await res.arrayBuffer());
    // The free F0 tier allows only a few requests a minute: wait as asked and retry.
    if (res.status === 429 && attempt < 12) {
      const wait = Number(res.headers.get('retry-after')) || 10;
      process.stdout.write(`(rate limit, waiting ${wait}s)`);
      await new Promise((r) => setTimeout(r, wait * 1000));
      continue;
    }
    throw new Error(`Azure TTS ${res.status}: ${(await res.text()).slice(0, 200)}`);
  }
}

async function main() {
  loadEnv();
  const key = process.env.AZURE_SPEECH_KEY;
  const region = process.env.AZURE_SPEECH_REGION;
  if (!key || !region) {
    console.error('Set AZURE_SPEECH_KEY and AZURE_SPEECH_REGION in .env.local first.');
    process.exit(1);
  }
  const vi = process.argv.indexOf('--voice');
  const old = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, 'utf8')) : { voice: '', files: {} };
  const voice = vi > 0 ? process.argv[vi + 1] : old.voice || 'da-DK-ChristelNeural';

  mkdirSync(outDir, { recursive: true });
  const texts = speakingTexts();
  const files = {};
  let made = 0;
  let chars = 0;
  for (const text of texts) {
    const name = createHash('sha1').update(`${voice}|${text}`).digest('hex').slice(0, 16) + '.mp3';
    files[text] = name;
    if (existsSync(join(outDir, name))) continue;
    writeFileSync(join(outDir, name), await synthesize(text, voice, key, region));
    made++;
    chars += text.length;
    process.stdout.write('.');
  }
  const keep = new Set(Object.values(files));
  let removed = 0;
  for (const f of readdirSync(outDir)) {
    if (f.endsWith('.mp3') && !keep.has(f)) {
      rmSync(join(outDir, f));
      removed++;
    }
  }
  writeFileSync(manifestPath, JSON.stringify({ voice, files }, null, 2) + '\n');
  console.log(`\n${voice}: ${texts.length} clips (${made} new, ${chars} characters sent; ${removed} stale removed).`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
