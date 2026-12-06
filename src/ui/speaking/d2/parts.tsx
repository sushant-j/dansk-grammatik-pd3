/**
 * Building blocks of the Delprøve 2 screens: a picture with its caption, the
 * examiner's voice (several lines in a row), a play button for a recording,
 * and the learner's answer controls (timer, recorder, model answer).
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import * as Speech from 'expo-speech';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Image, Pressable, View } from 'react-native';
import type { D2Picture, D2Question } from '../../../content/speaking/delproeve2';
import { clock } from '../../../speaking/d2Session';
import { useD2Pictures } from '../../../speaking/d2Store';
import { Txt, s } from '../../primitives';
import { useTheme } from '../../theme';
import { ownsClip, stopClip, toggleClip, useClips, type ClipState } from '../../vocab/clips';
import { speakDanish } from '../../vocab/danishVoice';
import { SpeakButton } from '../../vocab/SpeakButton';
import { SayBlock } from '../SelectionPlayer';
import { forgetRecording, useRecorder } from './recorder';

/* ── Pictures ─────────────────────────────────────────────────────── */

/** One of the two pictures with its caption, as on the candidate's sheet. */
export function PictureCard({
  pic,
  small,
  picked,
  width,
  onPress,
}: {
  pic: D2Picture;
  small?: boolean;
  picked?: boolean;
  /** A fixed width (desktop: sized so both pictures fit the window); else the card shares the row. */
  width?: number;
  /** Free practice: tap a picture to be asked about it. */
  onPress?: () => void;
}) {
  const t = useTheme();
  const url = useD2Pictures((st) => (pic.image ? st.urls[pic.image] : undefined));
  const card = (
    <View
      style={{
        ...(width ? { width } : { flex: 1 }),
        minWidth: 0,
        borderWidth: picked ? 2 : 1,
        borderColor: picked ? t.c.accent : t.c.border,
        borderRadius: t.radius.md,
        backgroundColor: t.c.surface,
        padding: small ? t.space(1.5) : t.space(2.5),
        gap: small ? t.space(1) : t.space(2),
      }}
    >
      <Txt variant="label" color={picked ? t.c.accent : t.c.textMuted} style={{ fontWeight: '700' }}>
        Billede {pic.situation}
        {picked ? ' · asked about' : ''}
      </Txt>
      {url ? (
        <Image
          source={{ uri: url }}
          accessibilityLabel={pic.caption}
          resizeMode="contain"
          style={{
            width: '100%',
            aspectRatio: 4 / 3,
            borderRadius: t.radius.sm,
            backgroundColor: t.c.surfaceSunken,
          }}
        />
      ) : (
        <View
          style={{
            width: '100%',
            // No drawing for this picture: a slim placeholder; the caption carries it.
            aspectRatio: small ? 2 : 4,
            borderRadius: t.radius.sm,
            backgroundColor: t.c.surfaceSunken,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="image-outline" size={small ? 20 : 32} color={t.c.textFaint} />
        </View>
      )}
      <Txt variant={small ? 'label' : 'body'} style={{ lineHeight: small ? 18 : 22 }} numberOfLines={small ? 3 : undefined}>
        {pic.caption}
      </Txt>
    </View>
  );
  if (!onPress) return card;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: !!picked }} style={width ? undefined : { flex: 1, minWidth: 0 }}>
      {card}
    </Pressable>
  );
}

/* ── The examiner's voice: several lines in a row ─────────────────── */

/**
 * Play the examiner's lines one after another (recorded clips where there are
 * any, else the device voice). Pressing again stops. Nothing plays by itself:
 * phones only allow audio that starts from a tap.
 */
export function ExaminerPlay({ texts, label = 'Hear the examiner' }: { texts: string[]; label?: string }) {
  const t = useTheme();
  const me = useRef({}).current;
  const run = useRef(0);
  const [on, setOn] = useState(false);

  const halt = useCallback(() => {
    run.current++;
    if (ownsClip(me)) stopClip();
    void Speech.stop();
    setOn(false);
  }, [me]);

  // Leaving, or a new question: whatever was playing belongs to the old one.
  const key = texts.join('\n');
  useEffect(() => halt, [key, halt]);

  const play = () => {
    if (on) return halt();
    void Speech.stop();
    const mine = ++run.current;
    setOn(true);
    const step = (i: number) => {
      if (run.current !== mine) return;
      if (i >= texts.length) return setOn(false);
      const text = texts[i];
      let movedOn = false;
      const next = () => {
        movedOn = true;
        step(i + 1);
      };
      const voice = () => {
        movedOn = true;
        if (run.current !== mine) return;
        speakDanish(text, {
          onDone: () => step(i + 1),
          onError: () => step(i + 1),
        });
      };
      const url = useClips.getState().urls[text];
      if (url) {
        toggleClip(
          me,
          url,
          (st: ClipState) => {
            // Idle without moving on (checked once the player is done): another button stopped it.
            if (st === 'idle')
              queueMicrotask(() => {
                if (!movedOn && run.current === mine) {
                  run.current++;
                  setOn(false);
                }
              });
          },
          voice,
          next,
        );
      } else {
        stopClip();
        voice();
      }
    };
    step(0);
  };

  return (
    <Pressable
      onPress={play}
      accessibilityRole="button"
      accessibilityLabel={on ? 'Stop the examiner' : label}
      style={({ pressed }) => [
        s.row,
        {
          gap: t.space(2),
          alignSelf: 'flex-start',
          paddingVertical: t.space(2.5),
          paddingHorizontal: t.space(4),
          borderRadius: 999,
          backgroundColor: on ? t.c.accentSoft : t.c.accent,
          borderWidth: 1.5,
          borderColor: t.c.accent,
          opacity: pressed ? 0.85 : 1,
        },
      ]}
    >
      <Ionicons name={on ? 'stop' : 'play'} size={18} color={on ? t.c.accent : '#fff'} />
      <Txt variant="body" color={on ? t.c.accent : '#fff'} style={{ fontWeight: '700' }}>
        {on ? 'Stop' : label}
      </Txt>
    </Pressable>
  );
}

/* ── A recording of the learner's answer ──────────────────────────── */

export interface Recording {
  url: string;
  seconds: number;
}

/** Play / pause one of the learner's recordings through the shared player. */
export function RecordingButton({ rec, label }: { rec: Recording; label: string }) {
  const t = useTheme();
  const me = useRef({}).current;
  const [state, setState] = useState<ClipState>('idle');
  useEffect(
    () => () => {
      if (ownsClip(me)) stopClip();
    },
    [me],
  );
  const icon = state === 'playing' ? 'pause' : 'play';
  return (
    <Pressable
      onPress={() => {
        void Speech.stop();
        toggleClip(me, rec.url, setState, () => setState('idle'));
      }}
      accessibilityRole="button"
      accessibilityLabel={`${state === 'playing' ? 'Pause' : 'Play'} ${label}`}
      style={[
        s.row,
        {
          gap: t.space(1.5),
          paddingVertical: t.space(1.5),
          paddingHorizontal: t.space(3),
          borderRadius: 999,
          borderWidth: 1,
          borderColor: state === 'idle' ? t.c.border : t.c.accent,
          backgroundColor: state === 'idle' ? t.c.surface : t.c.accentSoft,
          alignSelf: 'flex-start',
        },
      ]}
    >
      <Ionicons name={icon} size={16} color={t.c.accent} />
      <Txt variant="label" color={t.c.text}>
        {label} · {clock(rec.seconds)}
      </Txt>
    </Pressable>
  );
}

/** Free every recording's memory (on reset and when leaving the screen). */
export function forgetAll(recs: Record<string, Recording[]>) {
  for (const list of Object.values(recs)) for (const r of list) forgetRecording(r.url);
}

/* ── Answer controls: timer, recorder, model answer ───────────────── */

/** A stopwatch for this answer: running from when the question appears. */
export function AnswerTimer() {
  const t = useTheme();
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const from = Date.now();
    const id = setInterval(() => setSec((Date.now() - from) / 1000), 250);
    return () => clearInterval(id);
  }, []);
  return (
    <View style={[s.row, { gap: t.space(1.5) }]}>
      <Ionicons name="time-outline" size={16} color={t.c.textMuted} />
      <Txt variant="label" color={t.c.textMuted} style={{ fontVariant: ['tabular-nums'] }}>
        This answer {clock(sec)}
      </Txt>
    </View>
  );
}

/** Record my answer: start / stop, then the takes of this question to replay. */
export function RecordControl({ takes, onTake, label }: { takes: Recording[]; onTake: (r: Recording) => void; label: string }) {
  const t = useTheme();
  const r = useRecorder((url, seconds) => onTake({ url, seconds }));
  if (!r.supported) return null;
  const recording = r.state === 'recording';
  return (
    <View style={{ gap: t.space(2) }}>
      <Pressable
        onPress={recording ? r.stop : r.start}
        accessibilityRole="button"
        accessibilityLabel={recording ? 'Stop recording' : 'Record my answer'}
        style={({ pressed }) => [
          s.row,
          {
            gap: t.space(2),
            alignSelf: 'flex-start',
            paddingVertical: t.space(2),
            paddingHorizontal: t.space(3.5),
            borderRadius: 999,
            borderWidth: 1.5,
            borderColor: recording ? t.c.warning : t.c.borderStrong,
            backgroundColor: recording ? t.c.warningSoft : t.c.surface,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <Ionicons name={recording ? 'stop-circle' : 'mic-outline'} size={20} color={recording ? t.c.warning : t.c.text} />
        <Txt
          variant="body"
          style={{ fontWeight: '600', fontVariant: ['tabular-nums'] }}
          color={recording ? t.c.warning : t.c.text}
        >
          {recording ? `Stop · ${clock(r.seconds)}` : takes.length ? 'Record again' : 'Record my answer'}
        </Txt>
      </Pressable>
      {r.state === 'denied' ? (
        <Txt variant="label" color={t.c.warning} style={{ lineHeight: 19 }}>
          The browser didn’t allow the microphone. Allow it for this site (the icon in the address bar) to record, or just answer
          out loud.
        </Txt>
      ) : r.state === 'error' ? (
        <Txt variant="label" color={t.c.warning} style={{ lineHeight: 19 }}>
          Couldn’t record on this device. You can still answer out loud.
        </Txt>
      ) : null}
      {takes.length ? (
        <View style={[s.wrap, { gap: t.space(2) }]}>
          {takes.map((take, i) => (
            <RecordingButton key={take.url} rec={take} label={takes.length > 1 ? `${label}, take ${i + 1}` : label} />
          ))}
        </View>
      ) : null}
      <Txt variant="label" color={t.c.textFaint} style={{ lineHeight: 18 }}>
        Recordings stay on this page only: never uploaded or saved.
      </Txt>
    </View>
  );
}

/** Show model answer: the text (select to hear part), a play button and the English gist. */
export function ModelAnswer({ q }: { q: D2Question }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={[s.row, { gap: 4 }]}
      >
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={t.c.accent} />
        <Txt variant="label" color={t.c.accent}>
          {open ? 'Hide model answer' : 'Show model answer'}
        </Txt>
      </Pressable>
      {open ? (
        <View style={{ marginTop: t.space(2), gap: t.space(1.5) }}>
          <View style={[s.row, { gap: t.space(2), alignItems: 'flex-start' }]}>
            <SayBlock text={q.a} style={{ flex: 1 }}>
              <Txt variant="body" style={{ lineHeight: 23 }}>
                {q.a}
              </Txt>
            </SayBlock>
            <SpeakButton text={q.a} label="the model answer" size="sm" />
          </View>
          <Txt variant="label" color={t.c.textMuted} style={{ lineHeight: 19 }}>
            {q.en}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}

/** A big countdown for looking at the pictures. */
export function Countdown({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const t = useTheme();
  const [left, setLeft] = useState(seconds);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    const until = Date.now() + seconds * 1000;
    const id = setInterval(() => {
      const l = Math.max(0, Math.ceil((until - Date.now()) / 1000));
      setLeft(l);
      if (l <= 0) {
        clearInterval(id);
        done.current();
      }
    }, 200);
    return () => clearInterval(id);
  }, [seconds]);
  return (
    <View style={[s.rowBetween, { gap: t.space(3) }]}>
      <View style={{ flex: 1 }}>
        <Txt variant="heading">Look at the pictures</Txt>
        <Txt variant="label" color={t.c.textMuted} style={{ lineHeight: 19 }}>
          In the exam you get about 10 seconds. Then the examiner asks about one of them.
        </Txt>
      </View>
      <Txt
        variant="display"
        color={left <= 3 ? t.c.warning : t.c.accent}
        style={{ fontSize: 40, lineHeight: 46, fontVariant: ['tabular-nums'] }}
      >
        {left}
      </Txt>
    </View>
  );
}
