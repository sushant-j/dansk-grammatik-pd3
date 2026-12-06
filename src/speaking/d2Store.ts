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

const cacheKey = (userId: string) => `skema-speaking-d2-v1-${userId}`;

let memory: { userId: string; pack: StoredD2Pack | null } | null = null;
let signed: { userId: string; version: string; until: number } | null = null;

/** Signed picture links (file name → URL), shared by every screen showing the pack. */
export const useD2Pictures = create<{ urls: Record<string, string> }>()(() => ({
  urls: {},
}));

async function readCache(userId: string): Promise<StoredD2Pack | null | undefined> {
  if (memory?.userId === userId) return memory.pack;
  try {
    const raw = await AsyncStorage.getItem(cacheKey(userId));
    if (raw === null) return undefined;
    const pack = JSON.parse(raw) as StoredD2Pack | null;
    memory = { userId, pack };
    return pack;
  } catch {
    return undefined;
  }
}

async function writeCache(userId: string, pack: StoredD2Pack | null) {
  memory = { userId, pack };
  try {
    await AsyncStorage.setItem(cacheKey(userId), JSON.stringify(pack));
  } catch {
    // A full or unavailable cache only costs a refetch next time.
  }
}

async function fetchPack(userId: string): Promise<StoredD2Pack | null> {
  if (!supabase) throw new Error('Accounts aren’t set up for this copy of the app.');
  const { data, error } = await supabase.from('speaking_items').select('content').eq('id', D2_PACK_ID).limit(1);
  if (error?.code === 'PGRST205') return null; // No speaking table: nothing to show.
  if (error) throw new Error(error.message);
  const pack = (data?.[0]?.content as StoredD2Pack | undefined) ?? null;
  await writeCache(userId, pack);
  return pack;
}

/** Sign many paths, a chunk at a time: path → URL (missing ones left out). */
async function signPaths(paths: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!supabase) return out;
  for (let i = 0; i < paths.length; i += SIGN_CHUNK) {
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(paths.slice(i, i + SIGN_CHUNK), SIGNED_FOR_SECONDS);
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

async function signLinks(userId: string, pack: StoredD2Pack) {
  const audio = pack.audio ?? {};
  const pictures = pack.pictures ?? {};
  const version = `${pack.version}|${pack.audioVoice ?? ''}|${Object.values(audio).sort().join(',')}|${Object.values(pictures).sort().join(',')}`;
  if (signed && signed.userId === userId && signed.version === version && signed.until > Date.now()) return;
  const byPath = await signPaths([...Object.values(audio), ...Object.values(pictures)]);
  const pick = (m: Record<string, string>) => {
    const urls: Record<string, string> = {};
    for (const [k, p] of Object.entries(m)) {
      const u = byPath.get(p);
      if (u) urls[k] = u;
    }
    return urls;
  };
  useClips.getState().setUrls('d2', pick(audio));
  useD2Pictures.setState({ urls: pick(pictures) });
  signed = {
    userId,
    version,
    until: Date.now() + (SIGNED_FOR_SECONDS - 600) * 1000,
  };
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
        setPack(cached);
        setState(cached ? 'ready' : 'loading');
      }
      try {
        const fresh = await fetchPack(userId);
        if (!live) return;
        setPack(fresh);
        setState(fresh ? 'ready' : 'none');
        if (fresh) await signLinks(userId, fresh);
      } catch {
        if (live) setState(cached ? 'ready' : 'offline');
      }
    })();
    return () => {
      live = false;
    };
  }, [status, signedIn, userId, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { pack, state, retry };
}
