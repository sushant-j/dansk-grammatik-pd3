import Ionicons from '@expo/vector-icons/Ionicons';
import * as Speech from 'expo-speech';
import React, { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { clipWindow, trimSelection, type WordTiming } from '../../speaking/wordTimings';
import { Txt } from '../primitives';
import { useTheme } from '../theme';
import { ownsClip, playClipRange, stopClip, useClips, type ClipState } from '../vocab/clips';
import { speakDanish } from '../vocab/danishVoice';

/**
 * Select a word, phrase or sentence of a Danish text and a small player
 * appears next to it: hear just that part, slower (0.75×) or over and over,
 * to drill the sounds and rhythm of a difficult stretch.
 *
 * With a recorded clip and its word timings (src/speaking/wordTimings.ts),
 * the selection is cut from the clip of the whole text, so it keeps the
 * rhythm and linking it has in context. Without them (no clip or timings
 * yet, an expired link, or a selection that runs across two texts) the
 * device voice reads the selected words.
 *
 * Texts are marked with <SayBlock text=…>; the player listens to selections
 * inside <SelectionPlayer>. Like the exam's "Add to set" pill
 * (src/ui/exam/SelectionCapture.web.tsx), the player sits above the
 * selection (below it on a touch screen, where the system's own menu is
 * above) and is portalled to the body, because react-native-web's ScrollView
 * has a transform that would pin `position: fixed` to it.
 */

/** data-say id → the exact text the block shows. */
const blocks = new Map<string, string>();

export const SELECTION_PLAYS = true;

export function SayBlock({ text, children, style }: { text: string; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const id = useId();
  useEffect(() => {
    blocks.set(id, text);
    return () => {
      blocks.delete(id);
    };
  }, [id, text]);
  return (
    <View style={style} {...({ dataSet: { say: id } } as object)}>
      {children}
    </View>
  );
}

/** What the learner picked: a stretch of one marked text, or words from across texts. */
type Picked = { kind: 'clip'; text: string; start: number; end: number; words: string } | { kind: 'voice'; words: string };

const SLOW = 0.75;
/** Device voice rates: its normal (see speakDanish) and slowed down to match. */
const VOICE_RATE = 0.9;
const LOOP_GAP_MS = 700;

const blockOf = (n: Node | null): HTMLElement | null =>
  ((n && n.nodeType === Node.TEXT_NODE ? n.parentElement : (n as Element | null))?.closest?.('[data-say]') as HTMLElement | null) ?? null;

/** Characters from the start of `block` to (node, offset). */
function offsetIn(block: HTMLElement, node: Node, offset: number): number {
  const r = document.createRange();
  r.selectNodeContents(block);
  r.setEnd(node, offset);
  return r.toString().length;
}

function readSelection(container: HTMLElement): { picked: Picked; rect: DOMRect } | null {
  const sel = window.getSelection();
  if (!sel || sel.isCollapsed || !sel.rangeCount) return null;
  const range = sel.getRangeAt(0);
  if (!container.contains(range.startContainer) || !container.contains(range.endContainer)) return null;
  const a = blockOf(range.startContainer);
  const b = blockOf(range.endContainer);
  if (!a && !b) return null; // English, headings, buttons: nothing to say.
  const raw = sel.toString().replace(/\s+/g, ' ').trim();
  const rect = range.getBoundingClientRect();
  const text = a ? blocks.get(a.dataset.say ?? '') : undefined;
  if (a && a === b && text !== undefined && a.textContent === text) {
    const start = offsetIn(a, range.startContainer, range.startOffset);
    const end = offsetIn(a, range.endContainer, range.endOffset);
    const trimmed = trimSelection(text, start, end);
    if (!trimmed) return null;
    return { picked: { kind: 'clip', text, ...trimmed, words: text.slice(trimmed.start, trimmed.end) }, rect };
  }
  if (!/[\p{L}\p{N}]/u.test(raw)) return null;
  return { picked: { kind: 'voice', words: raw }, rect };
}

export function SelectionPlayer({ timings, children }: { timings?: Record<string, WordTiming[]>; children: React.ReactNode }) {
  const t = useTheme();
  const box = useRef<View>(null);
  const pillRef = useRef<View>(null);
  const me = useRef({}).current;
  const [pill, setPill] = useState<{ x: number; y: number; below: boolean; picked: Picked } | null>(null);
  const [slow, setSlow] = useState(false);
  const [loop, setLoop] = useState(false);
  const [playing, setPlaying] = useState(false);
  // Device speech this player started, and the repeat it has queued (a new play or a stop cancels both).
  const voiceRun = useRef(0);
  const loopRef = useRef(loop);
  loopRef.current = loop;

  const stop = () => {
    voiceRun.current++;
    if (ownsClip(me)) stopClip();
    void Speech.stop();
    setPlaying(false);
  };
  const stopRef = useRef(stop);
  stopRef.current = stop;

  useEffect(() => {
    const container = box.current as unknown as HTMLElement | null;
    if (!container) return;
    const pillEl = () => pillRef.current as unknown as HTMLElement | null;
    const inPill = (n: EventTarget | null) => !!n && (pillEl()?.contains(n as Node) ?? false);
    const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    /** As in SelectionCapture: only mouse/key ends hide the pill, so a collapsing selection can't remove it mid-tap. */
    const read = (hideIfNone: boolean) => {
      const got = readSelection(container);
      if (!got) {
        if (hideIfNone) setPill(null);
        return;
      }
      const { rect, picked } = got;
      const half = Math.min(130, window.innerWidth / 2 - 8);
      setPill({
        x: Math.min(Math.max(rect.left + rect.width / 2, half + 8), window.innerWidth - half - 8),
        y: touch ? rect.bottom : rect.top,
        below: touch,
        picked,
      });
    };
    const onUp = (e: Event) => {
      if (!inPill(e.target)) read(true);
    };
    let settle: ReturnType<typeof setTimeout> | null = null;
    const onSelectionChange = () => {
      if (settle) clearTimeout(settle);
      settle = setTimeout(() => read(false), 250);
    };
    const onTouchEnd = (e: Event) => {
      if (!inPill(e.target)) setTimeout(() => read(false), 0);
    };
    /** Leaving the selection ends a loop; a single play is left to finish. */
    const dismiss = (e: Event) => {
      if (inPill(e.target)) return;
      setPill(null);
      if (loopRef.current) stopRef.current();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPill(null);
        stopRef.current();
      } else if (!inPill(e.target)) read(true);
    };
    document.addEventListener('mouseup', onUp);
    document.addEventListener('keyup', onKey);
    document.addEventListener('touchend', onTouchEnd);
    document.addEventListener('selectionchange', onSelectionChange);
    document.addEventListener('mousedown', dismiss);
    document.addEventListener('scroll', dismiss, true);
    return () => {
      if (settle) clearTimeout(settle);
      document.removeEventListener('mouseup', onUp);
      document.removeEventListener('keyup', onKey);
      document.removeEventListener('touchend', onTouchEnd);
      document.removeEventListener('selectionchange', onSelectionChange);
      document.removeEventListener('mousedown', dismiss);
      document.removeEventListener('scroll', dismiss, true);
    };
  }, []);

  // Pressing the player must not clear the highlighted selection (mouse only: on touch it would block the tap).
  useEffect(() => {
    const el = pillRef.current as unknown as HTMLElement | null;
    if (!el) return;
    const keep = (e: MouseEvent) => e.preventDefault();
    el.addEventListener('mousedown', keep);
    return () => el.removeEventListener('mousedown', keep);
  }, [pill !== null]);

  // Leaving the screen stops whatever this player started.
  useEffect(() => () => stopRef.current(), []);

  const sayWithVoice = (words: string) => {
    const run = ++voiceRun.current;
    const once = () => {
      if (run !== voiceRun.current) return;
      speakDanish(words, {
        rate: slow ? VOICE_RATE * SLOW : VOICE_RATE,
        onDone: () => {
          if (run !== voiceRun.current) return;
          if (loopRef.current) setTimeout(once, LOOP_GAP_MS);
          else setPlaying(false);
        },
        onStopped: () => {
          if (run === voiceRun.current) setPlaying(false);
        },
        // Chrome reports a cancelled utterance as an error ("interrupted").
        onError: () => {
          if (run === voiceRun.current) setPlaying(false);
        },
      });
    };
    stopClip();
    void Speech.stop();
    setPlaying(true);
    once();
  };

  const play = (p: Picked) => {
    if (p.kind === 'voice') return sayWithVoice(p.words);
    const url = useClips.getState().urls[p.text];
    const win = url ? clipWindow(p.text, timings?.[p.text], p.start, p.end) : null;
    if (!url || !win) return sayWithVoice(p.words);
    voiceRun.current++;
    void Speech.stop();
    const report = (s: ClipState) => setPlaying(s === 'playing');
    playClipRange(me, url, { startMs: win.startMs, endMs: win.endMs, rate: slow ? SLOW : 1, loop }, report, () => sayWithVoice(p.words));
  };

  // Changing the speed while it plays starts the phrase again at the new speed.
  const playingRef = useRef(playing);
  playingRef.current = playing;
  const pillRefState = useRef(pill);
  pillRefState.current = pill;
  useEffect(() => {
    if (playingRef.current && pillRefState.current) play(pillRefState.current.picked);
    // Only when the speed changes; play() reads the new value.
  }, [slow]);

  const toggleLoop = () => {
    // Turning repeat off stops a running loop; turning it on applies to the next play.
    if (loop && playing) stop();
    setLoop(!loop);
  };

  const onHear = () => {
    if (!pill) return;
    if (playing) stop();
    else play(pill.picked);
  };

  const chip = (on: boolean) => ({
    paddingHorizontal: t.space(2.5),
    paddingVertical: t.space(1.5),
    borderRadius: 999,
    backgroundColor: on ? t.c.accentSoft : 'transparent',
  });

  const pillView = pill ? (
    <View
      ref={pillRef}
      style={
        {
          position: 'fixed',
          left: pill.x,
          top: pill.below ? pill.y + 12 : Math.max(8, pill.y - 8),
          transform: [{ translateX: '-50%' }, { translateY: pill.below ? '0%' : '-100%' }],
          zIndex: 20,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 2,
          padding: 3,
          borderRadius: 999,
          backgroundColor: t.c.surface,
          borderWidth: 1,
          borderColor: t.c.borderStrong,
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
        } as unknown as ViewStyle
      }
    >
      <Pressable
        onPress={onHear}
        accessibilityRole="button"
        accessibilityLabel={playing ? 'Stop' : `Hear “${pill.picked.words}” in Danish`}
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: t.space(3),
          paddingVertical: t.space(1.5),
          borderRadius: 999,
          backgroundColor: t.c.accent,
          opacity: pressed ? 0.85 : 1,
        })}
      >
        <Ionicons name={playing ? 'stop' : 'volume-high'} size={16} color="#fff" />
        <Txt variant="chip" color="#fff" style={{ fontSize: 14, fontWeight: '700' }}>
          {playing ? 'Stop' : 'Hear'}
        </Txt>
      </Pressable>
      <Pressable
        onPress={() => setSlow((v) => !v)}
        accessibilityRole="switch"
        accessibilityLabel="Slower, at three quarters speed"
        aria-checked={slow}
        style={chip(slow)}
      >
        <Txt variant="chip" color={slow ? t.c.accent : t.c.textMuted} style={{ fontSize: 14, fontWeight: '700' }}>
          0.75×
        </Txt>
      </Pressable>
      <Pressable
        onPress={toggleLoop}
        accessibilityRole="switch"
        accessibilityLabel="Repeat"
        aria-checked={loop}
        style={chip(loop)}
      >
        <Ionicons name="repeat" size={18} color={loop ? t.c.accent : t.c.textMuted} />
      </Pressable>
    </View>
  ) : null;

  return (
    <View ref={box}>
      {children}
      {pillView ? createPortal(pillView, document.body) : null}
    </View>
  );
}
