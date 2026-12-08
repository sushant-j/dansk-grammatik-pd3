/**
 * The exam-day cheat sheet: when the learner's own day's set is known (a set
 * with `examDay`), its three topics on one page, each with both pictures and
 * every examiner question in order (1 for picture A, 1 for picture B, each
 * with its follow-ups, then the broader 2 and its follow-ups). Under each
 * question are a few key words to answer from, the examiner's voice, and the
 * model answer behind a tap. Buttons start a topic in Simulate.
 */

import React from 'react';
import { View } from 'react-native';
import type { D2Chain, D2Pack, D2Question, D2Topic } from '../../../content/speaking/delproeve2';
import { SET_LETTERS, dayLabel, examDaySet, topicWhen } from '../../../speaking/d2Session';
import { Button, Card, Label, Txt, s } from '../../primitives';
import { useTheme } from '../../theme';
import { SpeakButton } from '../../vocab/SpeakButton';
import { SayBlock } from '../SelectionPlayer';
import { ModelAnswer, PictureCard } from './parts';
import type { Mode } from './Simulate';

export function TodaySheet({
  pack,
  onPractise,
}: {
  pack: D2Pack;
  onPractise: (topicId: string, mode: Mode) => void;
}) {
  const t = useTheme();
  const set = examDaySet(pack);
  if (!set) return null;
  const topics = set.topics.map((id) => pack.topics.find((x) => x.id === id));
  return (
    <View style={{ gap: t.space(4) }}>
      <Card tone="accent">
        <Label color={t.c.accent}>Exam day · {dayLabel(set.examDay!)}</Label>
        <Txt variant="heading" style={{ marginTop: t.space(1) }}>
          Today’s three topics
        </Txt>
        <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 22 }}>
          {set.from === set.examDay ? 'Today’s sheet.' : `The same three topics as on ${dayLabel(set.from)}.`} You draw A, B or C. The examiner asks question 1 about one of the two pictures,
          then always the broader question 2. Read the key words, say a full answer out loud, then check the model.
        </Txt>
      </Card>
      {topics.map((topic, i) =>
        topic ? <TopicSheet key={topic.id} topic={topic} letter={SET_LETTERS[i]} onPractise={(m) => onPractise(topic.id, m)} /> : null,
      )}
    </View>
  );
}

function TopicSheet({ topic, letter, onPractise }: { topic: D2Topic; letter: string; onPractise: (m: Mode) => void }) {
  const t = useTheme();
  return (
    <Card>
      <Label color={t.c.accent}>
        Emne {letter} today · first set {topicWhen(topic).replace('Emne', 'as Emne')}
      </Label>
      <Txt variant="title" style={{ marginTop: t.space(1) }}>
        {topic.title}
      </Txt>
      <View style={[s.row, { gap: t.space(2), marginTop: t.space(3), alignItems: 'stretch' }]}>
        {topic.pictures.map((p) => (
          <PictureCard key={p.situation} pic={p} small />
        ))}
      </View>
      <View style={[s.row, { gap: t.space(2), marginTop: t.space(3), flexWrap: 'wrap' }]}>
        <Button label="Practise (free)" onPress={() => onPractise('practice')} style={{ flexGrow: 1 }} />
        <Button label="Exam simulation" tone="ghost" onPress={() => onPractise('exam')} style={{ flexGrow: 1 }} />
      </View>
      <View style={{ gap: t.space(3), marginTop: t.space(3) }}>
        {topic.describe ? (
          <View style={{ paddingTop: t.space(3), borderTopWidth: 1, borderTopColor: t.c.border, gap: t.space(2) }}>
            <Label color={t.c.accent}>0 · Beskriv billederne (after the 10 seconds)</Label>
            <QuestionBlock q={topic.describe} />
          </View>
        ) : null}
        {topic.first.A ? <ChainBlock tag="1 · Billede A" chain={topic.first.A} /> : null}
        {topic.first.B ? <ChainBlock tag="1 · Billede B" chain={topic.first.B} /> : null}
        <ChainBlock tag="2 · Fordele og ulemper" chain={topic.second} />
      </View>
    </Card>
  );
}

function ChainBlock({ tag, chain }: { tag: string; chain: D2Chain }) {
  const t = useTheme();
  return (
    <View style={{ paddingTop: t.space(3), borderTopWidth: 1, borderTopColor: t.c.border, gap: t.space(2) }}>
      <Label color={t.c.accent}>{tag}</Label>
      {chain.lead ? (
        <Txt variant="label" color={t.c.textMuted} style={{ fontStyle: 'italic', lineHeight: 19 }}>
          {chain.lead}
        </Txt>
      ) : null}
      <QuestionBlock q={chain.question} />
      {chain.followUps.map((f) => (
        <View key={f.q} style={{ marginLeft: t.space(3), paddingLeft: t.space(3), borderLeftWidth: 3, borderLeftColor: t.c.border, gap: t.space(1.5) }}>
          <Label>↳ Follow-up</Label>
          <QuestionBlock q={f} />
        </View>
      ))}
    </View>
  );
}

function QuestionBlock({ q }: { q: D2Question }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(1.5) }}>
      <View style={[s.row, { gap: t.space(2), alignItems: 'flex-start' }]}>
        <SayBlock text={q.q} style={{ flex: 1 }}>
          <Txt variant="body" style={{ fontWeight: '600', lineHeight: 22 }}>
            {q.q}
          </Txt>
        </SayBlock>
        <SpeakButton text={q.q} label="the question" size="sm" />
      </View>
      {q.keys?.length ? (
        <View style={[s.row, { flexWrap: 'wrap', gap: 6 }]}>
          {q.keys.map((k) => (
            <View key={k} style={{ backgroundColor: t.c.successSoft, borderRadius: 999, paddingVertical: 3, paddingHorizontal: 10 }}>
              <Txt variant="label" color={t.c.success} style={{ fontWeight: '600' }}>
                {k}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}
      <ModelAnswer q={q} />
    </View>
  );
}
