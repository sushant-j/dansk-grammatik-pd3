/**
 * One Delprøve 2 topic on a page of its own (opened from the Topics and Prep
 * panes): when it was set, its area and theme, buttons to practise it in
 * Simulate, then its preparation (summary, notes, words, phrases, reading)
 * and the examiner's questions with model answers, listening first.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { D2_AREAS, type D2Chain, type D2Pack, type D2Prep, type D2Topic } from '../../../content/speaking/delproeve2';
import { ordnetUrl } from '../../../content/speaking/topic';
import { useSpeakPrefs } from '../../../speaking/d2Prefs';
import { SET_LETTERS, setLabel, setOf, topicWhen } from '../../../speaking/d2Session';
import { Button, Card, Label, Txt, s } from '../../primitives';
import { useTheme } from '../../theme';
import { SpeakButton } from '../../vocab/SpeakButton';
import { HeardQuestion, ListenToggle } from '../Listening';
import { SayBlock } from '../SelectionPlayer';
import { ModelAnswer, PictureCard } from './parts';
import type { Mode } from './Simulate';

export function TopicPage({
  pack,
  topicId,
  backLabel,
  onBack,
  onPractise,
}: {
  pack: D2Pack;
  topicId: string;
  backLabel: string;
  onBack: () => void;
  onPractise: (mode: Mode) => void;
}) {
  const t = useTheme();
  const practised = useSpeakPrefs((st) => !!st.practised[topicId]);
  const topic = pack.topics.find((x) => x.id === topicId);
  const back = (
    <Pressable onPress={onBack} accessibilityRole="button" hitSlop={8} style={[s.row, { gap: 4, alignSelf: 'flex-start' }]}>
      <Ionicons name="chevron-back" size={16} color={t.c.accent} />
      <Txt variant="label" color={t.c.accent}>
        {backLabel}
      </Txt>
    </Pressable>
  );
  if (!topic) {
    return (
      <View style={{ gap: t.space(3) }}>
        {back}
        <Card tone="sunken">
          <Txt variant="body" color={t.c.textMuted}>
            This topic is no longer in the pack.
          </Txt>
        </Card>
      </View>
    );
  }
  const set = setOf(pack, topic.id);
  const i = set ? set.topics.indexOf(topic.id) : -1;
  const area = i >= 0 ? D2_AREAS[i] : undefined;
  const prep = pack.prep?.[topic.id];

  return (
    <View style={{ gap: t.space(3) }}>
      {back}
      <View>
        <Label color={t.c.accent}>
          {topicWhen(topic)} · {topic.theme}
        </Label>
        <Txt variant="display" style={{ fontSize: 26, lineHeight: 32, marginTop: t.space(1) }}>
          {topic.title}
        </Txt>
        <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
          {area && set
            ? `${area.title} · Emne ${SET_LETTERS[i]} · ${setLabel(set)}${set.status === 'likely' ? ' (likely)' : ' (seen this sitting, can repeat)'}`
            : 'Not in a known exam day'}
          {practised ? ' · practised ✓' : ''}
        </Txt>
      </View>
      <View style={[s.wrap, { gap: t.space(2) }]}>
        <Button label="Practise (free)" onPress={() => onPractise('practice')} style={{ flexGrow: 1 }} />
        <Button label="Exam simulation" tone="ghost" onPress={() => onPractise('exam')} style={{ flexGrow: 1 }} />
      </View>

      {prep ? <PrepBlocks prep={prep} /> : (
        <Card tone="sunken">
          <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
            No preparation notes for this topic yet. The pictures and the examiner’s questions are below.
          </Txt>
        </Card>
      )}

      <Questions topic={topic} />
    </View>
  );
}

/* ── Prep: summary, notes, words, phrases, links ──────────────────── */

function PrepBlocks({ prep }: { prep: D2Prep }) {
  const t = useTheme();
  return (
    <>
      <Card tone="accent">
        <Label>Why it matters</Label>
        <Txt variant="body" style={{ marginTop: t.space(1), lineHeight: 22 }}>
          {prep.summary}
        </Txt>
      </Card>

      {prep.notes.length ? (
        <Card>
          <Label>Notes</Label>
          {prep.notes.map((n, k) => (
            <View key={k} style={{ marginTop: t.space(2.5) }}>
              <Txt variant="heading">{n.heading}</Txt>
              {n.points.map((p, j) => (
                <View key={j} style={[s.row, { gap: t.space(2), alignItems: 'flex-start', marginTop: t.space(1) }]}>
                  <Txt variant="body" color={t.c.textMuted}>
                    •
                  </Txt>
                  <SayBlock text={p} style={{ flex: 1 }}>
                    <Txt variant="body" style={{ lineHeight: 22 }}>
                      {p}
                    </Txt>
                  </SayBlock>
                  <SpeakButton text={p} size="sm" />
                </View>
              ))}
            </View>
          ))}
        </Card>
      ) : null}

      {prep.words.length ? (
        <Card>
          <Label>Words</Label>
          <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
            “ordnet ↗” opens Den Danske Ordbog, with a native speaker’s recording for most words.
          </Txt>
          {prep.words.map((w) => (
            <View key={w.da} style={[s.row, { gap: t.space(2), marginTop: t.space(2) }]}>
              <View style={{ width: 24 }}>
                {w.gender ? (
                  <Txt variant="label" color={w.gender === 'en' ? t.c.accent : t.c.success} style={{ fontWeight: '700' }}>
                    {w.gender}
                  </Txt>
                ) : null}
              </View>
              <View style={{ flex: 1 }}>
                <SayBlock text={w.da}>
                  <Txt variant="body" style={{ fontWeight: '600' }}>
                    {w.da}
                  </Txt>
                </SayBlock>
                <Txt variant="label" color={t.c.textMuted}>
                  {w.en}
                </Txt>
              </View>
              <Pressable
                onPress={() => Linking.openURL(ordnetUrl(w))}
                accessibilityRole="link"
                accessibilityLabel={`Hear ${w.da} by a native speaker on ordnet.dk`}
                hitSlop={6}
              >
                <Txt variant="label" color={t.c.accent} style={{ fontWeight: '600' }}>
                  ordnet ↗
                </Txt>
              </Pressable>
              <SpeakButton text={w.da} size="sm" />
            </View>
          ))}
        </Card>
      ) : null}

      {prep.phrases.length ? (
        <Card>
          <Label>Phrases</Label>
          {prep.phrases.map((ph) => (
            <View key={ph.da} style={[s.row, { gap: t.space(2), marginTop: t.space(2), alignItems: 'flex-start' }]}>
              <View style={{ flex: 1 }}>
                <SayBlock text={ph.da}>
                  <Txt variant="body" style={{ fontWeight: '600', lineHeight: 22 }}>
                    {ph.da}
                  </Txt>
                </SayBlock>
                <Txt variant="label" color={t.c.textMuted}>
                  {ph.en}
                </Txt>
              </View>
              <SpeakButton text={ph.da} size="sm" />
            </View>
          ))}
        </Card>
      ) : null}

      {prep.links.length ? (
        <Card>
          <Label>Read more</Label>
          {prep.links.map((l) => (
            <Pressable
              key={l.url}
              onPress={() => Linking.openURL(l.url)}
              accessibilityRole="link"
              style={[s.row, { gap: t.space(2), marginTop: t.space(2), alignItems: 'flex-start' }]}
            >
              <View style={{ flex: 1 }}>
                <Txt variant="body" color={t.c.accent} style={{ fontWeight: '600', lineHeight: 22 }}>
                  {l.title} ↗
                </Txt>
                <Txt variant="label" color={t.c.textMuted}>
                  {l.outlet}
                </Txt>
              </View>
              <View
                style={{
                  borderWidth: 1,
                  borderColor: t.c.border,
                  borderRadius: 999,
                  paddingHorizontal: 8,
                  paddingVertical: 1,
                  marginTop: 2,
                }}
              >
                <Txt variant="label" color={t.c.textMuted} style={{ fontSize: 12, fontWeight: '600' }}>
                  {l.lang.toUpperCase()}
                </Txt>
              </View>
            </Pressable>
          ))}
        </Card>
      ) : null}
    </>
  );
}

/* ── The examiner's questions with model answers ──────────────────── */

function Questions({ topic }: { topic: D2Topic }) {
  const t = useTheme();
  const chains: { title: string; chain: D2Chain }[] = [
    ...(topic.first.A ? [{ title: 'Question 1 · billede A', chain: topic.first.A }] : []),
    ...(topic.first.B ? [{ title: 'Question 1 · billede B', chain: topic.first.B }] : []),
    { title: 'Question 2 · the broader question', chain: topic.second },
  ];
  return (
    <>
      <View style={{ marginTop: t.space(2), paddingHorizontal: t.space(1) }}>
        <Txt variant="title">The examiner’s questions</Txt>
      </View>
      <View style={[s.row, { gap: t.space(2), alignItems: 'stretch' }]}>
        {topic.pictures.map((p) => (
          <PictureCard key={p.situation} pic={p} small />
        ))}
      </View>
      <ListenToggle />
      <Card tone="sunken">
        <Txt variant="label" color={t.c.textMuted}>
          The examiner opens
        </Txt>
        <View style={{ marginTop: t.space(1.5) }}>
          <HeardQuestion q={topic.intro} />
        </View>
      </Card>
      {chains.map(({ title, chain }, k) => (
        <Card key={k}>
          <Label color={t.c.accent}>{title}</Label>
          <View style={{ marginTop: t.space(2), gap: t.space(2) }}>
            {chain.lead ? <HeardQuestion q={chain.lead} /> : null}
            <HeardQuestion q={chain.question.q} />
            <ModelAnswer q={chain.question} />
          </View>
          {chain.followUps.map((f, j) => (
            <View
              key={j}
              style={{ marginTop: t.space(3), paddingTop: t.space(2.5), borderTopWidth: 1, borderTopColor: t.c.border, gap: t.space(2) }}
            >
              <Txt variant="label" color={t.c.textMuted}>
                Follow-up {k === chains.length - 1 ? 2 : 1}.{j + 1}
              </Txt>
              <HeardQuestion q={f.q} />
              <ModelAnswer q={f} />
            </View>
          ))}
        </Card>
      ))}
    </>
  );
}
