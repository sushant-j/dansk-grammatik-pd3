import * as Speech from 'expo-speech';
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { Card, Label, Txt, s } from '../primitives';
import { useTheme } from '../theme';
import {
  isNatural,
  loadVoices,
  pickDanishVoice,
  rankDanishVoices,
  speakDanish,
  useVoicePref,
  type DanishVoice,
} from './danishVoice';

const SAMPLE = 'Hej! Sådan lyder denne stemme, når den læser dansk højt.';

/** Settings section: which Danish voice reads text aloud on this device. */
export function VoicePicker() {
  const t = useTheme();
  const voiceId = useVoicePref((st) => st.voiceId);
  const setVoiceId = useVoicePref((st) => st.setVoiceId);
  const [voices, setVoices] = useState<DanishVoice[] | null>(null);

  useEffect(() => {
    let live = true;
    void loadVoices().then((vs) => live && setVoices(vs));
    return () => {
      live = false;
    };
  }, []);

  const danish = voices ? rankDanishVoices(voices) : [];
  const active = voices ? pickDanishVoice(voices, voiceId) : undefined;

  const choose = (id: string | null) => {
    setVoiceId(id);
    void Speech.stop();
    // Speak with the new choice straight away so the difference can be heard.
    setTimeout(() => speakDanish(SAMPLE), 0);
  };

  return (
    <View style={{ gap: t.space(2) }}>
      <View style={{ marginTop: t.space(2) }}>
        <Txt variant="display" style={{ fontSize: 26 }}>
          Danish voice
        </Txt>
        <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1) }}>
          The voice that reads Danish aloud on this device. Tap one to hear it.
        </Txt>
      </View>

      {voices === null ? (
        <Txt variant="label" color={t.c.textMuted}>
          Looking for voices…
        </Txt>
      ) : danish.length === 0 ? (
        <Card tone="warning">
          <Txt variant="body">No Danish voice was found on this device, so read-aloud may sound wrong or be silent.</Txt>
        </Card>
      ) : (
        <View style={{ gap: t.space(2) }}>
          <VoiceRow
            title="Best available"
            detail={active ? `Now: ${active.name}` : undefined}
            selected={voiceId === null}
            onPress={() => choose(null)}
          />
          {danish.map((v) => (
            <VoiceRow
              key={v.id}
              title={v.name}
              detail={isNatural(v) ? 'Natural (neural) voice' : 'Standard voice'}
              selected={voiceId === v.id}
              onPress={() => choose(v.id)}
            />
          ))}
        </View>
      )}

      {voices !== null && !isNatural(active) ? (
        <Card tone="sunken">
          <Label>Want a more natural voice?</Label>
          <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1.5), lineHeight: 22 }}>
            {Platform.OS === 'web'
              ? 'Open the app in Microsoft Edge: it has free neural Danish voices (Christel and Jeppe) that sound like a real speaker. In other browsers, a higher-quality Danish voice downloaded in your computer’s speech settings may also show up here.'
              : 'Download a higher-quality Danish voice in your phone’s accessibility or text-to-speech settings; it will then show up here.'}
          </Txt>
        </Card>
      ) : null}
    </View>
  );
}

function VoiceRow({ title, detail, selected, onPress }: { title: string; detail?: string; selected: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityState={{ selected }}>
      <View
        style={[
          s.row,
          {
            gap: t.space(3),
            borderWidth: 1.5,
            borderColor: selected ? t.c.accent : t.c.border,
            backgroundColor: selected ? t.c.accentSoft : t.c.surface,
            borderRadius: t.radius.md,
            paddingVertical: t.space(2.5),
            paddingHorizontal: t.space(3),
          },
        ]}
      >
        <View style={{ flex: 1 }}>
          <Txt variant="heading" color={selected ? t.c.accent : t.c.text} style={{ fontSize: 15 }}>
            {title}
          </Txt>
          {detail ? (
            <Txt variant="label" color={t.c.textMuted}>
              {detail}
            </Txt>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
}
