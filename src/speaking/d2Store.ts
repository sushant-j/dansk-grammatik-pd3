/**
 * Where the Delprøve 2 practice pack comes from.
 *
 * The past topics, examiner questions and the pictures' drawings are not ours
 * to publish, so the pack is not in the repo or the bundle: it is the
 * `speaking_items` row with id "delproeve-2" (owner-only, migration 0005),
 * with its clips and pictures in the private `speaking-audio` bucket under
 * `<owner>/d2/` (scripts/upload-speaking.mjs). Like the Delprøve 1 topic
 * (./store.ts) it is cached per account on the device, and its links are
 * signed on each load: clips go to the shared clip player (as source 'd2', so
 * Delprøve 1's clips stay), pictures come back as file name → URL.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { create } from 'zustand';
import { useSession } from '../auth/session';
import { supabase } from '../auth/supabase';
import { D2_PACK_ID, type D2Pack } from '../content/speaking/delproeve2';
import { useClips } from '../ui/vocab/clips';
import type { SpeakingLoadState } from './store';
import type { WordTiming } from './wordTimings';

/** The pack as stored: plus text → clip path, word timings, and picture file name → object path. */
export type StoredD2Pack = D2Pack & {
  audio?: Record<string, string>;
  audioVoice?: string;
  audioTimings?: Record<string, WordTiming[]>;
  pictures?: Record<string, string>;
};

const BUCKET = 'speaking-audio';
const SIGNED_FOR_SECONDS = 12 * 60 * 60;
/** Paths per createSignedUrls call: a pack has a few thousand texts. */
const SIGN_CHUNK = 500;

const cacheKey = (userId: string) => `skema-speaking-d2-v2-${userId}`;
/** Signed links survive a reload: they last 12 hours, and signing ~1,800 paths is the slow part of a visit. */
const linksKey = (userId: string) => `skema-speaking-d2-links-v1-${userId}`;

/** The cached pack and the row's `updated_at`, so an unchanged pack isn't downloaded again. */
type Cached = { pack: StoredD2Pack | null; updatedAt: string | null };

let memory: ({ userId: string } & Cached) | null = null;
let signed: { userId: string; version: string; until: number } | null = null;

/** Signed picture links (file name → URL), shared by every screen showing the pack. */
export const useD2Pictures = create<{ urls: Record<string, string> }>()(() => ({
  urls: {},
}));

async function readCache(userId: string): Promise<Cached | undefined> {
  if (memory?.userId === userId) return memory;
  // The first cache format kept a second 1.4 MB copy; browsers allow ~5 MB per site.
  void AsyncStorage.removeItem(`skema-speaking-d2-v1-${userId}`).catch(() => undefined);
  try {
    const raw = await AsyncStorage.getItem(cacheKey(userId));
    if (raw === null) return undefined;
    const cached = JSON.parse(raw) as Cached;
    memory = { userId, ...cached };
    return cached;
  } catch {
    return undefined;
  }
}

async function writeCache(userId: string, cached: Cached) {
  memory = { userId, ...cached };
  try {
    await AsyncStorage.setItem(cacheKey(userId), JSON.stringify(cached));
  } catch {
    // A full or unavailable cache only costs a refetch next time.
  }
}

/**
 * The current pack: first a tiny query for the row's `updated_at`, and the
 * full pack (over a megabyte) only when it has changed since the cached copy.
 */
async function fetchPack(userId: string, cached: Cached | undefined): Promise<Cached> {
  if (!supabase) throw new Error('Accounts aren’t set up for this copy of the app.');
  const head = await supabase.from('speaking_items').select('updated_at').eq('id', D2_PACK_ID).limit(1);
  if (head.error?.code === 'PGRST205') return { pack: null, updatedAt: null }; // No speaking table.
  if (head.error) throw new Error(head.error.message);
  const updatedAt = (head.data?.[0]?.updated_at as string | undefined) ?? null;
  if (!updatedAt) {
    await writeCache(userId, { pack: null, updatedAt: null });
    return { pack: null, updatedAt: null };
  }
  if (cached?.pack && cached.updatedAt === updatedAt) return cached;
  const { data, error } = await supabase.from('speaking_items').select('content, updated_at').eq('id', D2_PACK_ID).limit(1);
  if (error) throw new Error(error.message);
  const fresh: Cached = {
    pack: (data?.[0]?.content as StoredD2Pack | undefined) ?? null,
    updatedAt: (data?.[0]?.updated_at as string | undefined) ?? updatedAt,
  };
  await writeCache(userId, fresh);
  return fresh;
}

/** Sign many paths, in parallel chunks: path → URL (missing ones left out). */
async function signPaths(paths: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!supabase) return out;
  const client = supabase;
  const chunks: string[][] = [];
  for (let i = 0; i < paths.length; i += SIGN_CHUNK) chunks.push(paths.slice(i, i + SIGN_CHUNK));
  const results = await Promise.all(
    chunks.map((c) => client.storage.from(BUCKET).createSignedUrls(c, SIGNED_FOR_SECONDS)),
  );
  for (const { data, error } of results) {
    if (error || !data) continue; // Those buttons fall back to the device voice.
    for (const d of data) if (d.signedUrl && d.path) out.set(d.path, d.signedUrl);
  }
  return out;
}

function clearLinks() {
  useClips.getState().setUrls('d2', {});
  useD2Pictures.setState({ urls: {} });
  signed = null;
}

type SavedLinks = { version: string; until: number; audio: Record<string, string>; pictures: Record<string, string> };

function packVersion(pack: StoredD2Pack): string {
  const audio = pack.audio ?? {};
  const pictures = pack.pictures ?? {};
  return `${pack.version}|${pack.audioVoice ?? ''}|${Object.keys(audio).length}|${Object.values(audio).sort().join(',')}|${Object.values(pictures).sort().join(',')}`;
}

/** One signing at a time per pack version: the cached and the fresh pack are usually the same. */
let inflight: { key: string; done: Promise<void> } | null = null;

function signLinks(userId: string, pack: StoredD2Pack): Promise<void> {
  const key = `${userId}|${packVersion(pack)}`;
  if (inflight?.key === key) return inflight.done;
  const done = signLinksNow(userId, pack).finally(() => {
    if (inflight?.done === done) inflight = null;
  });
  inflight = { key, done };
  return done;
}

async function signLinksNow(userId: string, pack: StoredD2Pack) {
  const version = packVersion(pack);
  if (signed && signed.userId === userId && signed.version === version && signed.until > Date.now()) return;
  const apply = (links: SavedLinks) => {
    useClips.getState().setUrls('d2', links.audio);
    useD2Pictures.setState({ urls: links.pictures });
    signed = { userId, version, until: links.until };
  };
  // Links signed on an earlier visit, still valid for this exact pack: no network at all.
  try {
    const raw = await AsyncStorage.getItem(linksKey(userId));
    const saved = raw ? (JSON.parse(raw) as SavedLinks) : null;
    if (saved && saved.version === version && saved.until > Date.now()) return apply(saved);
  } catch {
    // Sign afresh below.
  }
  const audio = pack.audio ?? {};
  const pictures = pack.pictures ?? {};
  const byPath = await signPaths([...Object.values(audio), ...Object.values(pictures)]);
  const pick = (m: Record<string, string>) => {
    const urls: Record<string, string> = {};
    for (const [k, p] of Object.entries(m)) {
      const u = byPath.get(p);
      if (u) urls[k] = u;
    }
    return urls;
  };
  // Renew a little before they run out.
  const links: SavedLinks = { version, until: Date.now() + (SIGNED_FOR_SECONDS - 600) * 1000, audio: pick(audio), pictures: pick(pictures) };
  apply(links);
  try {
    await AsyncStorage.setItem(linksKey(userId), JSON.stringify(links));
  } catch {
    // Only costs a re-sign next visit.
  }
}

export function usePrivateD2(): {
  pack: StoredD2Pack | null;
  state: SpeakingLoadState;
  retry: () => void;
} {
  const status = useSession((s) => s.status);
  const userId = useSession((s) => s.userId);
  const signedIn = status === 'signedIn' && !!userId;
  const [pack, setPack] = useState<StoredD2Pack | null>(() => (memory && memory.userId === userId ? memory.pack : null));
  const [state, setState] = useState<SpeakingLoadState>(signedIn || status === 'loading' ? 'loading' : 'signedOut');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (status === 'loading') {
      setState('loading');
      return;
    }
    if (!signedIn || !userId) {
      setPack(null);
      clearLinks();
      setState('signedOut');
      return;
    }
    let live = true;
    void (async () => {
      // Never show another account's pack while this one's loads.
      if (memory?.userId !== userId) {
        setPack(null);
        clearLinks();
      }
      const cached = await readCache(userId);
      if (cached !== undefined && live) {
        setPack(cached.pack);
        setState(cached.pack ? 'ready' : 'loading');
        // Pictures and audio straight from the cached pack, without waiting for the check below.
        if (cached.pack) void signLinks(userId, cached.pack);
      }
      try {
        const fresh = await fetchPack(userId, cached);
        if (!live) return;
        if (fresh !== cached) setPack(fresh.pack);
        setState(fresh.pack ? 'ready' : 'none');
        if (fresh.pack) await signLinks(userId, fresh.pack);
      } catch {
        if (live) setState(cached?.pack ? 'ready' : 'offline');
      }
    })();
    return () => {
      live = false;
    };
  }, [status, signedIn, userId, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { pack, state, retry };
}
