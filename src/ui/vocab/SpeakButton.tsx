import Ionicons from '@expo/vector-icons/Ionicons';
import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform, Pressable, type GestureResponderEvent } from 'react-native';
import { useTheme } from '../theme';
import { ownsClip, stopClip, toggleClip, useClipFor, type ClipState } from './clips';
import { loadVoices, speakDanish } from './danishVoice';

/**
 * Speech on the web goes through the browser's speechSynthesis; some browsers
 * (and embedded webviews) lack it, and a button that does nothing is worse
 * than no button.
 */
const canSpeak =
  Platform.OS !== 'web' || (typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined');

/**
 * Hear a Danish word or sentence read aloud. Safe inside another Pressable
 * (the flip card): the press does not reach the parent.
 *
 * With a recorded clip, the button is play / pause / resume. With the device
 * voice (no clip), pressing again stops it: speech engines can't reliably
 * pause.
 */
export function SpeakButton({
  text,
  label,
  size = 'md',
}: {
  text: string;
  /** What the accessibility label names, when `text` is long (a sentence). */
  label?: string;
  size?: 'sm' | 'md';
}) {
  const t = useTheme();
  const clip = useClipFor(text);
  const [state, setState] = useState<ClipState>('idle');
  // This button's identity for the shared clip player.
  const me = useRef({}).current;
  // Device speech this button started (read in cleanup, which must not see stale state).
  const speakingRef = useRef(false);

  // Load the device's voices early, so the first press can use the best one.
  useEffect(() => {
    void loadVoices();
  }, []);

  useEffect(
    () => () => {
      // Only stop what this button started: leaving one card must not cut off another's.
      if (speakingRef.current) void Speech.stop();
      if (ownsClip(me)) stopClip();
    },
    [me],
  );

  const speak = useCallback(() => {
    speakingRef.current = true;
    setState('playing');
    const done = () => {
      speakingRef.current = false;
      setState('idle');
    };
    speakDanish(text, { onDone: done, onStopped: done, onError: done });
  }, [text]);

  const onPress = useCallback(
    (e: GestureResponderEvent) => {
      // On web the press would bubble to the flip card and turn it over.
      e.stopPropagation?.();
      if (speakingRef.current) {
        void Speech.stop();
        return;
      }
      // Speech otherwise queues behind anything already speaking.
      void Speech.stop();
      if (clip) {
        toggleClip(me, clip, setState, speak);
        return;
      }
      stopClip();
      speak();
    },
    [clip, me, speak],
  );

  if (!canSpeak && !clip) return null;

  const active = state !== 'idle';
  const icon = state === 'paused' ? 'play' : state === 'playing' ? (clip ? 'pause' : 'volume-high') : 'volume-medium-outline';
  const action = state === 'paused' ? 'Resume' : state === 'playing' ? (clip ? 'Pause' : 'Stop') : 'Hear';
  const box = size === 'sm' ? 30 : 38;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${action} "${label ?? text}" in Danish`}
      accessibilityState={{ busy: state === 'playing' }}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => ({
        width: box,
        height: box,
        borderRadius: box / 2,
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: active ? t.c.accentSoft : pressed ? t.c.surfaceSunken : 'transparent',
      })}
    >
      <Ionicons name={icon} size={size === 'sm' ? 18 : 22} color={active ? t.c.accent : t.c.textMuted} />
    </Pressable>
  );
}
