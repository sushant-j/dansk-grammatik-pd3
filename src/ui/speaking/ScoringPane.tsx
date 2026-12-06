import React from 'react';
import { Linking, Pressable, View } from 'react-native';
import { CRITERIA_SOURCES, criteriaFor, type Criterion } from '../../content/speaking/criteria';
import { Card, Label, Txt, s } from '../primitives';
import { useTheme } from '../theme';
import { SpeakButton } from '../vocab/SpeakButton';

/* ── Scoring: the official criteria, quoted, with English ────────── */

/** The official criteria for one part of the oral exam (the language group is shared). */
export function ScoringPane({ part = 1 }: { part?: 1 | 2 }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(3) }}>
      <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
        {part === 1
          ? 'How the examiner and censor grade Delprøve 1, quoted from SIRI’s public pages and guides. Each quote has an English translation and what it means for your talk. The oral grade counts double in your final average.'
          : 'How the examiner and censor grade Delprøve 2, quoted from SIRI’s public page. Each quote has an English translation and what it means for your answers. Delprøve 1 and 2 give one oral grade together, which counts double in your final average.'}
      </Txt>
      {criteriaFor(part).map((g) => (
        <Card key={g.title}>
          <Label color={t.c.accent}>{g.titleEn}</Label>
          <Txt variant="title" style={{ marginTop: t.space(0.5) }}>
            {g.title}
          </Txt>
          <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
            {g.intro}
          </Txt>
          {g.items.map((c) => (
            <CriterionRow key={c.da} item={c} />
          ))}
        </Card>
      ))}
      <Card tone="sunken">
        <Label>Sources</Label>
        {CRITERIA_SOURCES.map((x) => (
          <Pressable
            key={x.key}
            onPress={() => Linking.openURL(x.url)}
            accessibilityRole="link"
            style={{ marginTop: t.space(1.5) }}
          >
            <Txt variant="body" color={t.c.accent} style={{ fontSize: 15, lineHeight: 21 }}>
              {x.title} ↗
            </Txt>
            <Txt variant="label" color={t.c.textMuted}>
              {x.publisher} · {x.date}
            </Txt>
          </Pressable>
        ))}
        <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(2), lineHeight: 19 }}>
          SIRI’s full grading guide (bedømmelsesvejledningen) is on its assessor-training site, which needs a teacher login, so it
          isn’t quoted here.
        </Txt>
      </Card>
    </View>
  );
}

function CriterionRow({ item: c }: { item: Criterion }) {
  const t = useTheme();
  return (
    <View
      style={{
        marginTop: t.space(3),
        paddingTop: t.space(3),
        borderTopWidth: 1,
        borderTopColor: t.c.border,
        gap: t.space(1),
      }}
    >
      <View style={[s.row, { gap: t.space(2), alignItems: 'flex-start' }]}>
        <Txt variant="body" style={{ flex: 1, fontWeight: '600', lineHeight: 22 }}>
          “{c.da}”
        </Txt>
        <SpeakButton text={c.da} label="the criterion" size="sm" />
      </View>
      <Txt variant="body" color={t.c.textMuted} style={{ fontSize: 15, lineHeight: 21 }}>
        {c.en}
      </Txt>
      <View
        style={{
          marginTop: t.space(1),
          backgroundColor: t.c.surfaceSunken,
          borderRadius: t.radius.md,
          padding: t.space(2.5),
        }}
      >
        <Label>In practice</Label>
        <Txt variant="body" style={{ marginTop: 2, fontSize: 15, lineHeight: 21 }}>
          {c.tip}
        </Txt>
      </View>
    </View>
  );
}
