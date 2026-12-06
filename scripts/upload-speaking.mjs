#!/usr/bin/env node
/**
 * Upload the learner's own speaking topic and its audio to Supabase.
 *
 *   npm run speaking:upload        (validates first, then uploads)
 *
 * Reads content-private/speaking/ (kept out of git: a prepared monologue is
 * personal):
 *   my-topic.json   the SpeakingTopic
 *   audio.json      { voice, files: { spoken text → mp3 file name },
 *                     timings: { mp3 file name → word timings } }
 *   audio/*.mp3     made by `npm run speaking:audio`
 *
 * The topic goes into `speaking_items` and the clips into the private bucket
 * `speaking-audio` under `<owner id>/`, both readable only by the owner (see
 * migration 0005). Only clips missing from the bucket are uploaded, and clips
 * the topic no longer uses are removed.
 *
 * Needs, in .env.local:
 *   EXPO_PUBLIC_SUPABASE_URL   (already there for the app)
 *   SUPABASE_SECRET_KEY        secret (service-role) key; never EXPO_PUBLIC_
 *   SPEAKING_OWNER             e-mail of the account the topic belongs to
 *                              (falls back to WRITING_SAMPLES_OWNER)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const dir = path.join(root, 'content-private/speaking');
const BUCKET = 'speaking-audio';

function loadEnv(file) {
  if (!fs.existsSync(file)) return;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
loadEnv(path.join(root, '.env.local'));

const fail = (msg) => {
  console.error(msg);
  process.exit(1);
};

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) fail('Set EXPO_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.');
const ownerEmail = (process.env.SPEAKING_OWNER || process.env.WRITING_SAMPLES_OWNER || '').trim().toLowerCase();
if (!ownerEmail) fail('Set SPEAKING_OWNER (or WRITING_SAMPLES_OWNER) in .env.local.');

const topicPath = path.join(dir, 'my-topic.json');
const manifestPath = path.join(dir, 'audio.json');
if (!fs.existsSync(topicPath)) fail(`Nothing to upload: ${path.relative(root, topicPath)} does not exist.`);
const topic = JSON.parse(fs.readFileSync(topicPath, 'utf8'));
const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { voice: '', files: {} };

const client = createClient(url, secret, { auth: { persistSession: false } });

let owner = null;
for (let page = 1; !owner; page++) {
  const { data, error } = await client.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) fail(`Could not look up ${ownerEmail}: ${error.message}`);
  owner = data.users.find((u) => u.email?.toLowerCase() === ownerEmail)?.id ?? null;
  if (data.users.length < 1000) break;
}
if (!owner) fail(`No account with e-mail ${ownerEmail}.`);

// ── Audio ────────────────────────────────────────────────────────────────
const wanted = new Set(Object.values(manifest.files));
const { data: listed, error: listError } = await client.storage.from(BUCKET).list(owner, { limit: 1000 });
if (listError) fail(`Could not list the ${BUCKET} bucket: ${listError.message}. Has migration 0005 been run?`);
const present = new Set((listed ?? []).map((o) => o.name));

let uploaded = 0;
for (const name of wanted) {
  if (present.has(name)) continue;
  const file = path.join(dir, 'audio', name);
  if (!fs.existsSync(file)) fail(`Missing ${path.relative(root, file)}: run npm run speaking:audio.`);
  const { error } = await client.storage
    .from(BUCKET)
    .upload(`${owner}/${name}`, fs.readFileSync(file), { contentType: 'audio/mpeg', upsert: true });
  if (error) fail(`Upload of ${name} failed: ${error.message}`);
  uploaded++;
}
const stale = [...present].filter((n) => n.endsWith('.mp3') && !wanted.has(n));
if (stale.length) {
  const { error } = await client.storage.from(BUCKET).remove(stale.map((n) => `${owner}/${n}`));
  if (error) fail(`Could not remove stale clips: ${error.message}`);
}

// ── Topic ────────────────────────────────────────────────────────────────
const audio = Object.fromEntries(Object.entries(manifest.files).map(([text, name]) => [text, `${owner}/${name}`]));
// Word timings, for playing a selected phrase: only texts of two words or more
// (a single word is played whole by its button), keyed by text like `audio`.
const timings = manifest.timings ?? {};
const audioTimings = Object.fromEntries(
  Object.entries(manifest.files)
    .filter(([text, name]) => timings[name]?.length > 1 && /\s/.test(text.trim()))
    .map(([text, name]) => [text, timings[name]]),
);
const content = { ...topic, audio, audioVoice: manifest.voice, audioTimings };
const { error: upsertError } = await client
  .from('speaking_items')
  .upsert({ id: topic.id, content, owner, updated_at: new Date().toISOString() }, { onConflict: 'id' });
if (upsertError) fail(`Could not save the topic: ${upsertError.message}. Has migration 0005 been run?`);

console.log(
  `Topic "${topic.id}" (${topic.version}) saved. Audio: ${uploaded} uploaded, ${wanted.size - uploaded} already there, ${stale.length} stale removed; ` +
    `word timings for ${Object.keys(audioTimings).length} texts.`,
);
