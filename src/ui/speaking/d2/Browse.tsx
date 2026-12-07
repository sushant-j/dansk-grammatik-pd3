/**
 * The Delprøve 2 lists: Topics (exam days most likely for the learner first,
 * then days already seen this sitting (they can repeat), then the other topics by theme) and
 * Prep (topics with preparation notes, by area). A tap opens the topic page.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { D2_AREAS, type D2Pack, type D2Set, type D2Topic } from '../../../content/speaking/delproeve2';
import { useSpeakPrefs } from '../../../speaking/d2Prefs';
import {
  groupByTheme,
  likelyProgress,
  orderSets,
  prepByArea,
  setLabel,
  setOf,
  setProgress,
  setTopics,
  topicWhen,
  topicsOutsideSets,
} from '../../../speaking/d2Session';
import { Card, Txt, s } from '../../primitives';
import { useTheme } from '../../theme';

/* ── Topics ───────────────────────────────────────────────────────── */

export function TopicsPane({ pack, onOpen }: { pack: D2Pack; onOpen: (id: string) => void }) {
  const t = useTheme();
  const practised = useSpeakPrefs((st) => st.practised);
  const { likely, used } = orderSets(pack.sets);
  const hasSets = likely.length + used.length > 0;
  const others = hasSets ? topicsOutsideSets(pack) : pack.topics;
  const groups = groupByTheme(others);
  const done = pack.topics.filter((x) => practised[x.id]).length;
  const lp = likelyProgress(pack, practised);
  return (
    <View style={{ gap: t.space(4) }}>
      <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
        {done} of {pack.topics.length} practised on this device. Tap a topic for its notes, questions and model answers.
      </Txt>

      {likely.length ? (
        <View style={{ gap: t.space(2) }}>
          <SectionHead title={`Most likely for your exam (${likely.length} ${likely.length === 1 ? 'set' : 'sets'})`} />
          <Txt variant="label" color={t.c.textMuted} style={{ paddingHorizontal: t.space(1) }}>
            {lp.done} of {lp.total} likely topics practised
          </Txt>
          {likely.map((set) => (
            <SetGroup key={set.id} pack={pack} set={set} practised={practised} onOpen={onOpen} />
          ))}
        </View>
      ) : null}

      {used.length ? (
        <View style={{ gap: t.space(2) }}>
          <SectionHead title={`Seen this sitting: can repeat (${used.length})`} />
          {used.map((set) => (
            <SetGroup key={set.id} pack={pack} set={set} practised={practised} onOpen={onOpen} />
          ))}
        </View>
      ) : null}

      {groups.length ? (
        <View style={{ gap: t.space(4) }}>
          {hasSets ? <SectionHead title="Other topics" /> : null}
          {groups.map((g) => {
            const n = g.topics.filter((x) => practised[x.id]).length;
            return (
              <View key={g.theme} style={{ gap: t.space(1.5) }}>
                <View style={[s.rowBetween, { paddingHorizontal: t.space(1) }]}>
                  <Txt variant="heading">{g.theme}</Txt>
                  <Txt variant="label" color={t.c.textMuted}>
                    {n}/{g.topics.length}
                  </Txt>
                </View>
                <Card style={{ padding: 0 }}>
                  {g.topics.map((x, i) => (
                    <TopicRow key={x.id} topic={x} first={!i} done={!!practised[x.id]} onPress={() => onOpen(x.id)} />
                  ))}
                </Card>
              </View>
            );
          })}
        </View>
      ) : null}

      <Pressable
        onPress={() =>
          Linking.openURL('https://danskogproever.dk/borger/danskproever/om-proeve-i-dansk-3-indhold-og-bedoemmelse/')
        }
        accessibilityRole="link"
      >
        <Txt variant="label" color={t.c.accent} style={{ paddingHorizontal: t.space(1) }}>
          About the oral exam on danskogproever.dk ↗
        </Txt>
      </Pressable>
    </View>
  );
}

function SetGroup({
  pack,
  set,
  practised,
  onOpen,
}: {
  pack: D2Pack;
  set: D2Set;
  practised: Record<string, string>;
  onOpen: (id: string) => void;
}) {
  const t = useTheme();
  const n = setProgress(set, practised);
  return (
    <View style={{ gap: t.space(1) }}>
      <View style={[s.rowBetween, { paddingHorizontal: t.space(1), gap: t.space(2) }]}>
        <Txt variant="body" style={{ fontWeight: '600' }}>
          {setLabel(set)}
        </Txt>
        <Txt variant="label" color={n === 3 ? t.c.success : t.c.textMuted}>
          {n} of 3 practised
        </Txt>
      </View>
      <Card style={{ padding: 0 }}>
        {setTopics(pack, set).map((r, i) => (
          <TopicRow
            key={r.letter}
            topic={r.topic}
            letter={r.letter}
            sub={r.area.title}
            first={!i}
            done={!!practised[r.topic.id]}
            onPress={() => onOpen(r.topic.id)}
          />
        ))}
      </Card>
    </View>
  );
}

/* ── Prep ─────────────────────────────────────────────────────────── */

export function PrepPane({ pack, onOpen }: { pack: D2Pack; onOpen: (id: string) => void }) {
  const t = useTheme();
  const practised = useSpeakPrefs((st) => st.practised);
  const groups = prepByArea(pack);
  if (!groups.length) {
    return (
      <Card tone="sunken">
        <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
          No preparation notes yet. Background notes, words, phrases and reading for the likely topics appear here once they
          have been added.
        </Txt>
      </Card>
    );
  }
  return (
    <View style={{ gap: t.space(4) }}>
      <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
        Background for each topic: notes for your answers, words, ready phrases and something to read. Topics from the likely
        exam days come first.
      </Txt>
      {groups.map((g) => {
        const area = D2_AREAS.find((a) => a.key === g.area);
        return (
          <View key={g.area} style={{ gap: t.space(1.5) }}>
            <View style={{ paddingHorizontal: t.space(1) }}>
              <Txt variant="heading">{area ? area.title : 'Other topics'}</Txt>
              {area ? (
                <Txt variant="label" color={t.c.textMuted}>
                  {area.danish}
                </Txt>
              ) : null}
            </View>
            <Card style={{ padding: 0 }}>
              {g.topics.map((x, i) => {
                const set = setOf(pack, x.id);
                return (
                  <TopicRow
                    key={x.id}
                    topic={x}
                    sub={`${topicWhen(x)}${set ? (set.status === 'likely' ? ' · likely' : ' · used') : ''}`}
                    first={!i}
                    done={!!practised[x.id]}
                    onPress={() => onOpen(x.id)}
                  />
                );
              })}
            </Card>
          </View>
        );
      })}
    </View>
  );
}

/* ── Shared ───────────────────────────────────────────────────────── */

function SectionHead({ title }: { title: string }) {
  const t = useTheme();
  return (
    <Txt variant="title" style={{ paddingHorizontal: t.space(1) }}>
      {title}
    </Txt>
  );
}

function TopicRow({
  topic,
  letter,
  sub,
  first,
  done,
  onPress,
}: {
  topic: D2Topic;
  letter?: string;
  sub?: string;
  first: boolean;
  done: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const subline = sub ?? topicWhen(topic);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${letter ? `${letter}, ` : ''}${topic.title}, ${subline}${done ? ', practised' : ''}. Open`}
      style={({ pressed }) => [
        s.row,
        {
          gap: t.space(3),
          paddingVertical: t.space(3),
          paddingHorizontal: t.space(3.5),
          borderTopWidth: first ? 0 : 1,
          borderTopColor: t.c.border,
          backgroundColor: pressed ? t.c.surfaceSunken : 'transparent',
        },
      ]}
    >
      {letter ? (
        <Txt variant="heading" color={t.c.accent} style={{ width: 18 }}>
          {letter}
        </Txt>
      ) : null}
      <View style={{ flex: 1 }}>
        <Txt variant="body" style={{ fontWeight: '600' }}>
          {topic.title}
        </Txt>
        <Txt variant="label" color={t.c.textMuted}>
          {subline}
        </Txt>
      </View>
      {done ? <Ionicons name="checkmark-circle" size={20} color={t.c.success} /> : null}
      <Ionicons name="chevron-forward" size={18} color={t.c.textFaint} />
    </Pressable>
  );
}
