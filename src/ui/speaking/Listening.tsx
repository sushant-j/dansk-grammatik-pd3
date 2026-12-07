import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useState } from 'react';
import { Platform, Pressable, View, type ViewStyle } from 'react-native';
import { createPortal } from 'react-dom';
import { useListening } from '../../speaking/listening';
import { Txt, s } from '../primitives';
import { useTheme } from '../theme';
import { SpeakButton } from '../vocab/SpeakButton';
import { SayBlock } from './SelectionPlayer';

/* ── Listening first: hear the question before reading it ─────────── */

/** On/off for listening practice: question text hidden until revealed. */
export function ListenToggle() {
  const t = useTheme();
  const on = useListening((st) => st.listenFirst);
  const set = useListening((st) => st.setListenFirst);
  return (
    <Pressable
      onPress={() => set(!on)}
      accessibilityRole="switch"
      aria-checked={on}
      style={[
        s.row,
        {
          gap: t.space(2.5),
          padding: t.space(3),
          borderRadius: t.radius.md,
          borderWidth: 1.5,
          borderColor: on ? t.c.accent : t.c.border,
          backgroundColor: on ? t.c.accentSoft : t.c.surface,
        },
      ]}
    >
      <Ionicons name={on ? 'ear' : 'ear-outline'} size={22} color={on ? t.c.accent : t.c.textMuted} />
      <View style={{ flex: 1 }}>
        <Txt variant="body" style={{ fontWeight: '600' }} color={on ? t.c.accent : t.c.text}>
          Listening practice {on ? 'on' : 'off'}
        </Txt>
        <Txt variant="label" color={t.c.textMuted} style={{ lineHeight: 19 }}>
          {on
            ? 'Questions are hidden: press play, understand it by ear, answer, then reveal the text to check.'
            : 'Questions are shown as text. Tap to hide them and practise by ear.'}
        </Txt>
      </View>
    </Pressable>
  );
}

/** A question: as text, or, in listening practice, only as audio until revealed. */
export function HeardQuestion({ q }: { q: string }) {
  const t = useTheme();
  const listenFirst = useListening((st) => st.listenFirst);
  const revealAll = useListening((st) => st.revealAll);
  const [revealed, setRevealed] = useState(false);
  const hidden = listenFirst && !revealed && !revealAll;
  return (
    <View>
      <View style={[s.row, { gap: t.space(2), alignItems: hidden ? 'center' : 'flex-start' }]}>
        {hidden ? (
          <Txt variant="body" color={t.c.textMuted} style={{ flex: 1, fontStyle: 'italic', lineHeight: 22 }}>
            Listen to the question…
          </Txt>
        ) : (
          <SayBlock text={q} style={{ flex: 1 }}>
            <Txt variant="body" style={{ fontWeight: '600', lineHeight: 22 }}>
              {q}
            </Txt>
          </SayBlock>
        )}
        <SpeakButton text={q} label="the question" size={hidden ? 'md' : 'sm'} />
      </View>
      {listenFirst && !revealAll ? (
        <Pressable
          onPress={() => setRevealed((v) => !v)}
          accessibilityRole="button"
          accessibilityState={{ expanded: revealed }}
          style={[s.row, { gap: 4, marginTop: t.space(1.5) }]}
        >
          <Ionicons name={revealed ? 'eye-off-outline' : 'eye-outline'} size={16} color={t.c.accent} />
          <Txt variant="label" color={t.c.accent}>
            {revealed ? 'Hide text' : 'Reveal text'}
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

/**
 * A floating "Reveal all text" button for listening practice: shows every
 * hidden question on the screen at once, and hides them again. Only while
 * listening practice is on. Portalled to the page body, because the
 * screen's ScrollView (react-native-web) pins `position: fixed` to itself.
 */
export function RevealAllFab() {
  const t = useTheme();
  const listenFirst = useListening((st) => st.listenFirst);
  const revealAll = useListening((st) => st.revealAll);
  const setRevealAll = useListening((st) => st.setRevealAll);
  if (!listenFirst || Platform.OS !== 'web' || typeof document === 'undefined') return null;
  const fab = (
    <Pressable
      onPress={() => setRevealAll(!revealAll)}
      accessibilityRole="switch"
      aria-checked={revealAll}
      accessibilityLabel={revealAll ? 'Hide all question text' : 'Reveal all question text'}
      style={({ pressed }) =>
        ({
          position: 'fixed',
          right: 20,
          bottom: 88,
          zIndex: 30,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          paddingVertical: 12,
          paddingHorizontal: 18,
          borderRadius: 999,
          backgroundColor: revealAll ? t.c.surface : t.c.accent,
          borderWidth: 1.5,
          borderColor: t.c.accent,
          opacity: pressed ? 0.85 : 1,
          shadowColor: '#000',
          shadowOpacity: 0.25,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 3 },
        }) as unknown as ViewStyle
      }
    >
      <Ionicons name={revealAll ? 'eye-off' : 'eye'} size={18} color={revealAll ? t.c.accent : '#fff'} />
      <Txt variant="chip" color={revealAll ? t.c.accent : '#fff'} style={{ fontSize: 14, fontWeight: '700' }}>
        {revealAll ? 'Hide all text' : 'Reveal all text'}
      </Txt>
    </Pressable>
  );
  return createPortal(fab, document.body);
}
