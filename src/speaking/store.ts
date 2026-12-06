/**
 * Where the learner's own speaking topic comes from.
 *
 * A prepared monologue is personal, so it is not in the repo or the static
 * bundle: it lives in the Supabase table `speaking_items`, readable only by
 * its owner, with recorded audio in the private bucket `speaking-audio`
 * (migration 0005). The topic is cached per account on the device and shown
 * while refetching or offline. Audio links are signed on each load (they
 * expire) and registered with the clip player.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useState } from 'react';
import { useSession } from '../auth/session';
import { supabase } from '../auth/supabase';
import { D2_PACK_ID } from '../content/speaking/delproeve2';
import type { SpeakingTopic } from '../content/speaking/topic';
import type { WordTiming } from './wordTimings';
import { useClips } from '../ui/vocab/clips';

/**
 * A topic as stored: plus spoken text → object path of its recorded clip, and
 * spoken text → when each word is said in that clip (for playing a selection;
 * texts of two words or more, see scripts/speaking-audio.mjs).
 */
export type StoredTopic = SpeakingTopic & {
  audio?: Record<string, string>;
  audioVoice?: string;
  audioTimings?: Record<string, WordTiming[]>;
};

/** 'none': signed in, but this account has no speaking topic. */
export type SpeakingLoadState = 'loading' | 'ready' | 'none' | 'offline' | 'signedOut';

const BUCKET = 'speaking-audio';
/** Signed audio links last this long; a page left open longer falls back to the device voice. */
const SIGNED_FOR_SECONDS = 12 * 60 * 60;

const cacheKey = (userId: string) => `skema-speaking-v1-${userId}`;

let memory: { userId: string; topic: StoredTopic | null } | null = null;
let signed: { userId: string; version: string; until: number } | null = null;

async function readCache(userId: string): Promise<StoredTopic | null | undefined> {
  if (memory?.userId === userId) return memory.topic;
  try {
    const raw = await AsyncStorage.getItem(cacheKey(userId));
    if (raw === null) return undefined;
    const topic = JSON.parse(raw) as StoredTopic | null;
    memory = { userId, topic };
    return topic;
  } catch {
    return undefined;
  }
}

async function writeCache(userId: string, topic: StoredTopic | null) {
  memory = { userId, topic };
  try {
    await AsyncStorage.setItem(cacheKey(userId), JSON.stringify(topic));
  } catch {
    // A full or unavailable cache only costs a refetch next time.
  }
}

async function fetchTopic(userId: string): Promise<StoredTopic | null> {
  if (!supabase) throw new Error('Accounts aren’t set up for this copy of the app.');
  const { data, error } = await supabase.from('speaking_items')
    .select('content, updated_at')
    // The Delprøve 2 pack is a row of its own (src/speaking/d2Store.ts), never the learner's topic.
    .neq('id', D2_PACK_ID)
    .order('updated_at', { ascending: false }).limit(1);
  // PGRST205: the table doesn't exist (migration 0005 not applied), so there is
  // no topic to show; that is not a connection problem.
  if (error?.code === 'PGRST205') return null;
  if (error) throw new Error(error.message);
  const topic = (data?.[0]?.content as StoredTopic | undefined) ?? null;
  await writeCache(userId, topic);
  return topic;
}

/** Sign every clip of the topic in one call and hand text → URL to the player. */
async function signAudio(userId: string, topic: StoredTopic) {
  const audio = topic.audio ?? {};
  // The paths too: re-recorded clips (word timings) get new names, and the old ones are deleted.
  const version = `${topic.version}|${topic.audioVoice ?? ''}|${Object.values(audio).sort().join(',')}`;
  if (signed && signed.userId === userId && signed.version === version && signed.until > Date.now()) return;
  if (!supabase || !Object.keys(audio).length) return;
  const texts = Object.keys(audio);
  const { data, error } = await supabase.storage.from(BUCKET).createSignedUrls(
    texts.map((t) => audio[t]),
    SIGNED_FOR_SECONDS,
  );
  if (error || !data) return; // Buttons fall back to the device voice.
  const byPath = new Map(data.filter((d) => d.signedUrl).map((d) => [d.path, d.signedUrl]));
  const urls: Record<string, string> = {};
  for (const t of texts) {
    const u = byPath.get(audio[t]);
    if (u) urls[t] = u;
  }
  useClips.getState().setUrls('d1', urls);
  // Renew a little before they run out.
  signed = { userId, version, until: Date.now() + (SIGNED_FOR_SECONDS - 600) * 1000 };
}

export function usePrivateSpeaking(): { topic: StoredTopic | null; state: SpeakingLoadState; retry: () => void } {
  const status = useSession((s) => s.status);
  const userId = useSession((s) => s.userId);
  const signedIn = status === 'signedIn' && !!userId;
  const [topic, setTopic] = useState<StoredTopic | null>(() => (memory && memory.userId === userId ? memory.topic : null));
  const [state, setState] = useState<SpeakingLoadState>(signedIn || status === 'loading' ? 'loading' : 'signedOut');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (status === 'loading') {
      setState('loading');
      return;
    }
    if (!signedIn || !userId) {
      setTopic(null);
      useClips.getState().setUrls('d1', {});
      signed = null;
      setState('signedOut');
      return;
    }
    let live = true;
    void (async () => {
      // Never show another account's topic while this one's loads.
      if (memory?.userId !== userId) {
        setTopic(null);
        useClips.getState().setUrls('d1', {});
        signed = null;
      }
      const cached = await readCache(userId);
      if (cached !== undefined && live) {
        setTopic(cached);
        setState(cached ? 'ready' : 'loading');
      }
      try {
        const fresh = await fetchTopic(userId);
        if (!live) return;
        setTopic(fresh);
        setState(fresh ? 'ready' : 'none');
        if (fresh) await signAudio(userId, fresh);
      } catch {
        if (live) setState(cached ? 'ready' : 'offline');
      }
    })();
    return () => {
      live = false;
    };
  }, [status, signedIn, userId, attempt]);

  const retry = useCallback(() => setAttempt((n) => n + 1), []);
  return { topic, state, retry };
}
