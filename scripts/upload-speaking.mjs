#!/usr/bin/env node
/**
 * Upload the learner's own speaking topic (Delprøve 1), the Delprøve 2
 * practice pack, and their audio and pictures to Supabase.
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
 *   delproeve2.json the Delprøve 2 pack (D2Pack, validated first), with
 *   audio-d2.json   its clip manifest and audio-d2/*.mp3, and
 *   d2-pictures/    the pictures its topics name
 * The pack is the `speaking_items` row "delproeve-2"; its clips go under
 * `<owner id>/d2/` and pictures under `<owner id>/d2/pictures/`, so neither
 * set's stale-file cleanup touches the other's.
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
const d2PackPath = path.join(dir, 'delproeve2.json');
const d2ManifestPath = path.join(dir, 'audio-d2.json');
const hasD1 = fs.existsSync(topicPath);
const hasD2 = fs.existsSync(d2PackPath);
if (!hasD1 && !hasD2) fail(`Nothing to upload: neither ${path.relative(root, topicPath)} nor ${path.relative(root, d2PackPath)} exists.`);

// The Delprøve 2 pack is checked before anything is uploaded.
let d2Pack = null;
if (hasD2) {
  const { validateD2Pack, d2SpokenTexts } = await import('../src/content/speaking/delproeve2.ts');
  d2Pack = JSON.parse(fs.readFileSync(d2PackPath, 'utf8'));
  const problems = validateD2Pack(d2Pack);
  if (problems.length) fail(`The Delprøve 2 pack has ${problems.length} problems, e.g.:\n  ${problems.slice(0, 10).join('\n  ')}`);
  const m = fs.existsSync(d2ManifestPath) ? JSON.parse(fs.readFileSync(d2ManifestPath, 'utf8')) : { files: {} };
  const missing = d2SpokenTexts(d2Pack).filter((t) => !m.files[t]).length;
  const noPic = d2Pack.topics.flatMap((t) =>
    t.pictures.filter((p) => p.image && !fs.existsSync(path.join(dir, 'd2-pictures', p.image))).map((p) => `${t.id} ${p.situation}`),
  );
  if (noPic.length) fail(`Pictures missing from content-private/speaking/d2-pictures/ for: ${noPic.join(', ')}`);
  if (missing) console.warn(`Note: ${missing} Delprøve 2 texts have no clip yet (run npm run speaking:audio); they use the device voice.`);
}

const client = createClient(url, secret, { auth: { persistSession: false } });

let owner = null;
for (let page = 1; !owner; page++) {
  const { data, error } = await client.auth.admin.listUsers({ page, perPage: 1000 });
  if (error) fail(`Could not look up ${ownerEmail}: ${error.message}`);
  owner = data.users.find((u) => u.email?.toLowerCase() === ownerEmail)?.id ?? null;
  if (data.users.length < 1000) break;
}
if (!owner) fail(`No account with e-mail ${ownerEmail}.`);

// ── Delprøve 1: the learner's own topic (clips in <owner>/) ──────────────
if (hasD1) {
  const topic = JSON.parse(fs.readFileSync(topicPath, 'utf8'));
  const manifest = fs.existsSync(manifestPath) ? JSON.parse(fs.readFileSync(manifestPath, 'utf8')) : { voice: '', files: {} };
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
}

// ── Delprøve 2: the practice pack (clips in <owner>/d2/, pictures in <owner>/d2/pictures/) ──
if (d2Pack) {
  const m = fs.existsSync(d2ManifestPath) ? JSON.parse(fs.readFileSync(d2ManifestPath, 'utf8')) : { files: {} };
  /** Every object name in one folder (not recursive), a page at a time. */
  const listAll = async (folder) => {
    const names = [];
    for (let offset = 0; ; offset += 1000) {
      const { data, error } = await client.storage.from(BUCKET).list(folder, { limit: 1000, offset });
      if (error) fail(`Could not list ${folder}: ${error.message}`);
      names.push(...(data ?? []).map((o) => o.name));
      if ((data ?? []).length < 1000) return names;
    }
  };
  /** Upload the wanted files missing from `folder`, remove the ones it no longer needs. */
  const sync = async (folder, wanted, localDir, contentType, isMine) => {
    const present = new Set(await listAll(folder));
    let up = 0;
    for (const name of wanted) {
      if (present.has(name)) continue;
      const file = path.join(localDir, name);
      if (!fs.existsSync(file)) fail(`Missing ${path.relative(root, file)}.`);
      const { error } = await client.storage
        .from(BUCKET)
        .upload(`${folder}/${name}`, fs.readFileSync(file), { contentType: contentType(name), upsert: true });
      if (error) fail(`Upload of ${folder}/${name} failed: ${error.message}`);
      up++;
    }
    const old = [...present].filter((n) => isMine(n) && !wanted.has(n));
    if (old.length) {
      const { error } = await client.storage.from(BUCKET).remove(old.map((n) => `${folder}/${n}`));
      if (error) fail(`Could not remove stale files in ${folder}: ${error.message}`);
    }
    return { up, kept: wanted.size - up, removed: old.length };
  };

  const clipDir = `${owner}/d2`;
  const picDir = `${owner}/d2/pictures`;
  const clips = await sync(clipDir, new Set(Object.values(m.files)), path.join(dir, 'audio-d2'), () => 'audio/mpeg', (n) => n.endsWith('.mp3'));

  const picNames = new Set(d2Pack.topics.flatMap((t) => t.pictures.map((p) => p.image).filter(Boolean)));
  const picLocal = path.join(dir, 'd2-pictures');
  const picType = (n) => (/\.png$/i.test(n) ? 'image/png' : /\.webp$/i.test(n) ? 'image/webp' : 'image/jpeg');
  const pics = await sync(picDir, picNames, picLocal, picType, (n) => /\.(jpe?g|png|webp)$/i.test(n));

  const audio = Object.fromEntries(Object.entries(m.files).map(([text, name]) => [text, `${clipDir}/${name}`]));
  const timings = m.timings ?? {};
  const audioTimings = Object.fromEntries(
    Object.entries(m.files)
      .filter(([text, name]) => timings[name]?.length > 1 && /\s/.test(text.trim()))
      .map(([text, name]) => [text, timings[name]]),
  );
  const pictures = Object.fromEntries([...picNames].map((n) => [n, `${picDir}/${n}`]));
  const voices = m.voices ?? {};
  const content = { ...d2Pack, audio, audioVoice: `${voices.examiner ?? ''}+${voices.answer ?? ''}`, audioTimings, pictures };
  const { error } = await client
    .from('speaking_items')
    .upsert({ id: d2Pack.id, content, owner, updated_at: new Date().toISOString() }, { onConflict: 'id' });
  if (error) fail(`Could not save the Delprøve 2 pack: ${error.message}`);
  // Apps built before the D2 row existed load the newest speaking_items row as
  // the Delprøve 1 topic, so keep the topic the newest row.
  if (hasD1) {
    const { id: topicId } = JSON.parse(fs.readFileSync(topicPath, 'utf8'));
    const { error: touchError } = await client
      .from('speaking_items')
      .update({ updated_at: new Date(Date.now() + 1000).toISOString() })
      .eq('id', topicId);
    if (touchError) fail(`Could not keep the topic the newest row: ${touchError.message}`);
  }
  console.log(
    `Delprøve 2 pack (${d2Pack.version}, ${d2Pack.topics.length} topics) saved. Audio: ${clips.up} uploaded, ${clips.kept} already there, ` +
      `${clips.removed} stale removed; pictures: ${pics.up} uploaded, ${pics.kept} already there, ${pics.removed} stale removed; ` +
      `word timings for ${Object.keys(audioTimings).length} texts.`,
  );
}
