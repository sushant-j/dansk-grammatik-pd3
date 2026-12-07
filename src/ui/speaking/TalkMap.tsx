/**
 * The Delprøve 1 talk as a mind-map, under the talk text: the topic in the
 * middle and one coloured branch per paragraph (its first words, a few key
 * words and the linking word that closes it), read clockwise, then a bar of
 * how the two minutes divide. The words come from the owner-only topic
 * (`SpeakingTopic.map`), so nothing personal is in the bundle.
 *
 * Wide (the reading column on a laptop): branches 1–3 above the topic, 4 and
 * 5 below it, right to left, so the eye goes round. Narrow (a phone): the
 * topic, then the branches down a spine.
 */

import React, { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import type { SpeakingTopic, TalkMap as Map } from '../../content/speaking/topic';
import { Card, Label, Txt, s } from '../primitives';
import { useTheme } from '../theme';

type Branch = Map['branches'][number] & { n: number; seconds: number; color: string };

const WIDE = 600;

export function TalkMap({ topic }: { topic: SpeakingTopic }) {
  const t = useTheme();
  const [w, setW] = useState(0);
  const map = topic.map;
  if (!map) return null;
  // The sentence-diagram hues: five distinct colours that work in both themes.
  const hues = [
    t.field('finitVerbum'),
    t.field('infinitVerbum'),
    t.field('objekt'),
    t.field('subjekt'),
    t.field('centraladverbial'),
  ];
  const branches: Branch[] = map.branches.map((b, i) => ({
    ...b,
    n: i + 1,
    seconds: topic.monologue[i]?.seconds ?? 0,
    color: hues[i % hues.length],
  }));
  const wide = w >= WIDE && branches.length === 5;
  const onLayout = (e: LayoutChangeEvent) => setW(e.nativeEvent.layout.width);

  const hub = (
    <View
      style={{
        backgroundColor: t.c.text,
        borderRadius: t.radius.lg,
        paddingVertical: t.space(3),
        paddingHorizontal: t.space(4),
        alignItems: wide ? 'center' : 'flex-start',
      }}
    >
      <Txt variant="heading" color={t.c.bg} style={{ fontSize: 19, textAlign: wide ? 'center' : 'left' }}>
        {map.hub}
      </Txt>
      {map.sub ? (
        <Txt variant="label" color={t.c.bg} style={{ opacity: 0.8, marginTop: 2 }}>
          {map.sub}
        </Txt>
      ) : null}
    </View>
  );

  return (
    <View style={{ gap: t.space(3), marginTop: t.space(4) }} onLayout={onLayout}>
      <View style={{ paddingHorizontal: t.space(1) }}>
        <Txt variant="title">The talk as a mind-map</Txt>
        <Txt variant="label" color={t.c.textMuted} style={{ marginTop: 2, lineHeight: 19 }}>
          Read it clockwise from 1. Say each opener and its key words out loud; a branch that feels empty is the one to
          practise.
        </Txt>
      </View>

      {wide ? (
        <View>
          <View style={[s.row, { gap: t.space(2), alignItems: 'stretch' }]}>
            {branches.slice(0, 3).map((b) => (
              <View key={b.n} style={{ flex: 1 }}>
                <BranchCard b={b} />
                <Stem color={b.color} />
              </View>
            ))}
          </View>
          {hub}
          <View style={[s.row, { gap: t.space(2), alignItems: 'stretch' }]}>
            {/* Right to left, so the eye carries on round: 4 under 3, then 5. */}
            {[branches[4], branches[3]].map((b) => (
              <View key={b.n} style={{ flex: 1 }}>
                <Stem color={b.color} />
                <BranchCard b={b} />
              </View>
            ))}
          </View>
        </View>
      ) : (
        <View style={{ gap: t.space(2.5) }}>
          {hub}
          <View style={{ gap: t.space(2.5), paddingLeft: t.space(3), borderLeftWidth: 4, borderLeftColor: t.c.border, marginLeft: t.space(2) }}>
            {branches.map((b) => (
              <BranchCard key={b.n} b={b} />
            ))}
          </View>
        </View>
      )}

      <TimeBar branches={branches} />
    </View>
  );
}

function Stem({ color }: { color: string }) {
  return <View style={{ alignSelf: 'center', width: 5, height: 18, backgroundColor: color, opacity: 0.7 }} />;
}

function BranchCard({ b }: { b: Branch }) {
  const t = useTheme();
  return (
    <Card style={{ flex: 1, borderTopWidth: 5, borderTopColor: b.color, padding: t.space(3) }}>
      <View style={[s.row, { gap: t.space(2) }]}>
        <View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: b.color,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Txt variant="chip" color="#fff" style={{ fontSize: 14 }}>
            {b.n}
          </Txt>
        </View>
        <Txt variant="heading" style={{ flex: 1 }}>
          {b.name}
        </Txt>
        <Txt variant="label" color={t.c.textFaint}>
          {b.seconds} s
        </Txt>
      </View>
      <Txt variant="label" color={t.c.textMuted} style={{ fontStyle: 'italic', marginTop: t.space(1.5) }}>
        “{b.opener}”
      </Txt>
      <View style={[s.row, { flexWrap: 'wrap', gap: 6, marginTop: t.space(2) }]}>
        {b.keywords.map((k) => (
          <View
            key={k}
            style={{ backgroundColor: b.color + '22', borderRadius: 999, paddingVertical: 3, paddingHorizontal: 9 }}
          >
            <Txt variant="label" style={{ fontWeight: '600' }}>
              {k}
            </Txt>
          </View>
        ))}
      </View>
      <Txt variant="label" color={b.color} style={{ fontWeight: '700', marginTop: t.space(2) }}>
        {b.link.toUpperCase()} ⇒ {b.result}
      </Txt>
    </Card>
  );
}

const mmss = (x: number) => `${Math.floor(x / 60)}:${String(x % 60).padStart(2, '0')}`;

/** How the two minutes divide, paragraph by paragraph, with the spare seconds to 2:00. */
function TimeBar({ branches }: { branches: Branch[] }) {
  const t = useTheme();
  const total = branches.reduce((n, b) => n + b.seconds, 0);
  let at = 0;
  return (
    <View>
      <Label>Where the two minutes go</Label>
      <View
        style={[
          s.row,
          { marginTop: t.space(1.5), borderRadius: t.radius.md, overflow: 'hidden', borderWidth: 1, borderColor: t.c.border },
        ]}
      >
        {branches.map((b) => {
          at += b.seconds;
          return (
            <View
              key={b.n}
              style={{ flex: b.seconds, backgroundColor: b.color + '30', paddingVertical: t.space(1.5), paddingHorizontal: t.space(1.5) }}
            >
              <Txt variant="label" style={{ fontWeight: '700' }} numberOfLines={1}>
                {b.n} {b.name}
              </Txt>
              <Txt variant="label" color={t.c.textMuted} numberOfLines={1} style={{ fontSize: 12 }}>
                ends {mmss(at)}
              </Txt>
            </View>
          );
        })}
        {total < 120 ? (
          <View style={{ flex: 120 - total, minWidth: 38, backgroundColor: t.c.surfaceSunken, paddingVertical: t.space(1.5), paddingHorizontal: 4, alignItems: 'center' }}>
            <Txt variant="label" color={t.c.textMuted} numberOfLines={1} style={{ fontSize: 12 }}>
              +{120 - total} s
            </Txt>
            <Txt variant="label" color={t.c.textFaint} numberOfLines={1} style={{ fontSize: 12 }}>
              2:00
            </Txt>
          </View>
        ) : null}
      </View>
    </View>
  );
}
