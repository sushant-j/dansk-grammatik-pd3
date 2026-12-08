/**
 * Delprøve 2 on the Speak tab: unprepared questions on two pictures, as in
 * the exam. The past topics, the examiner's questions and model answers come
 * from the owner-only pack (src/speaking/d2Store.ts).
 *
 *   Simulate  choose an exam day and A, B or C (or draw a topic), look at the
 *             pictures for 10 s, then answer the examiner's questions by ear,
 *             recording yourself if you like
 *   Prep      topics with background notes, words, phrases and reading, by area
 *   Patterns  the question types that keep coming back, with answer frames
 *   Topics    the likely exam days, the used ones, then the rest by theme
 *   Scoring   SIRI's criteria for Delprøve 2
 *
 * A topic on Topics or Prep opens its topic page (./TopicPage.tsx) in place
 * of the pane, with buttons that start it in Simulate.
 */

import React, { useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View, useWindowDimensions } from 'react-native';
import type { D2Pack, D2Pattern } from '../../../content/speaking/delproeve2';
import { usePrivateD2 } from '../../../speaking/d2Store';
import { Screen } from '../../Screen';
import { Segmented } from '../../Segmented';
import { Button, Card, Label, Txt, s } from '../../primitives';
import { useTheme } from '../../theme';
import { SpeakButton } from '../../vocab/SpeakButton';
import { ScoringPane } from '../ScoringPane';
import { RevealAllFab } from '../Listening';
import { SelectionPlayer } from '../SelectionPlayer';
import { PrepPane, TopicsPane } from './Browse';
import { SimulatePane, type Mode } from './Simulate';
import { TopicPage } from './TopicPage';
import { TodaySheet } from './TodaySheet';
import { examDaySet } from '../../../speaking/d2Session';

type Pane = 'today' | 'simulate' | 'prep' | 'patterns' | 'topics' | 'scoring';

const PANES: { key: Pane; label: string }[] = [
  { key: 'simulate', label: 'Simulate' },
  { key: 'prep', label: 'Prep' },
  { key: 'patterns', label: 'Patterns' },
  { key: 'topics', label: 'Topics' },
  { key: 'scoring', label: 'Scoring' },
];

export function SpeakingD2({ switcher }: { switcher: React.ReactNode }) {
  const t = useTheme();
  const [pane, setPane] = useState<Pane | null>(null);
  /** A topic to start in Simulate, from its topic page (with a counter so the same one can be chosen again). */
  const [chosen, setChosen] = useState<{ id: string; n: number; mode?: Mode } | null>(null);
  /** The topic page open in place of the Topics or Prep pane. */
  const [detail, setDetail] = useState<string | null>(null);
  const scroll = useRef<ScrollView>(null);
  const toTop = () => scroll.current?.scrollTo({ y: 0, animated: false });
  const { pack, state, retry } = usePrivateD2();
  /** A run is under way in Simulate: the intro gives way, so both pictures fit on a phone screen. */
  const [running, setRunning] = useState(false);
  const { width: vw } = useWindowDimensions();

  // With the learner's exam-day set known, the cheat sheet comes first and opens by default.
  const hasToday = !!(pack && examDaySet(pack));
  const panes = hasToday ? [{ key: 'today' as Pane, label: 'Today' }, ...PANES] : PANES;
  const current: Pane = pane ?? (hasToday ? 'today' : 'simulate');

  const open = (id: string) => {
    setDetail(id);
    toTop();
  };

  if (!pack) {
    return (
      <Screen contentContainerStyle={{ padding: t.space(4), gap: t.space(3) }}>
        {switcher}
        {state === 'loading' ? (
          <ActivityIndicator color={t.c.textMuted} style={{ marginTop: t.space(8) }} />
        ) : (
          <Card tone={state === 'offline' ? 'warning' : 'sunken'}>
            <Label>{state === 'offline' ? 'Couldn’t load the Delprøve 2 topics' : 'No Delprøve 2 practice yet'}</Label>
            <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1.5), lineHeight: 22 }}>
              {state === 'offline'
                ? 'Check your connection and try again.'
                : state === 'signedOut'
                  ? 'Sign in to practise Delprøve 2.'
                  : 'Past Delprøve 2 topics (two pictures, the examiner’s questions and model answers) appear here once they have been added to your account.'}
            </Txt>
            {state === 'offline' ? (
              <Button label="Try again" tone="ghost" onPress={retry} style={{ marginTop: t.space(3) }} />
            ) : null}
          </Card>
        )}
      </Screen>
    );
  }

  return (
    <Screen
      ref={scroll}
      // A run on a wide screen: pictures and question side by side need more than the reading width.
      maxWidth={running && current === 'simulate' && vw >= 1000 ? 1240 : undefined}
      contentContainerStyle={{
        padding: t.space(4),
        paddingBottom: t.space(12),
        gap: running && current === 'simulate' ? t.space(3) : t.space(4),
      }}
    >
      {switcher}
      {running && current === 'simulate' ? null : (
        <View>
          <Label color={t.c.accent}>PD3 mundtlig · Delprøve 2 · {pack.topics.length} topics</Label>
          <Txt variant="display" style={{ fontSize: 26, lineHeight: 32, marginTop: t.space(1) }}>
            Questions on two pictures
          </Txt>
          <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1.5), lineHeight: 22 }}>
            About 4½ minutes, unprepared. You draw a topic, look at two pictures, then the examiner asks about one of them and
            asks a broader question on advantages and disadvantages. The examiner only speaks.
          </Txt>
        </View>
      )}

      <Segmented
        options={panes}
        value={current}
        onChange={(p) => {
          setDetail(null);
          setPane(p);
        }}
        compact
      />

      <SelectionPlayer timings={pack.audioTimings}>
        {/* Kept mounted (hidden) on the other panes, so a run and its recordings survive a look at Patterns. */}
        <View style={current === 'simulate' ? undefined : { display: 'none' }}>
          <SimulatePane pack={pack} chosen={chosen} onActive={setRunning} />
        </View>
        {detail && current !== 'simulate' ? (
          <TopicPage
            pack={pack}
            topicId={detail}
            backLabel={current === 'prep' ? 'Prep' : 'Topics'}
            onBack={() => setDetail(null)}
            onPractise={(mode) => {
              setChosen((c) => ({ id: detail, n: (c?.n ?? 0) + 1, mode }));
              setDetail(null);
              setPane('simulate');
              toTop();
            }}
          />
        ) : (
          <>
            {current === 'today' ? (
              <TodaySheet
                pack={pack}
                onPractise={(id, mode) => {
                  setChosen((c) => ({ id, n: (c?.n ?? 0) + 1, mode }));
                  setPane('simulate');
                  toTop();
                }}
              />
            ) : null}
            {current === 'prep' ? <PrepPane pack={pack} onOpen={open} /> : null}
            {current === 'patterns' ? <PatternsPane pack={pack} /> : null}
            {current === 'topics' ? <TopicsPane pack={pack} onOpen={open} /> : null}
          </>
        )}
        {current === 'scoring' ? <ScoringPane part={2} /> : null}
        {(current === 'simulate' && running) || (detail && (current === 'prep' || current === 'topics')) ? <RevealAllFab /> : null}
      </SelectionPlayer>
    </Screen>
  );
}

/* ── Patterns ─────────────────────────────────────────────────────── */

function PatternsPane({ pack }: { pack: D2Pack }) {
  const t = useTheme();
  const sorted = [...pack.patterns].sort((a, b) => (b.count ?? 0) - (a.count ?? 0));
  return (
    <View style={{ gap: t.space(3) }}>
      <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
        The examiner’s questions follow a few patterns. Learn a frame for each, so you can start answering at once and fill in the
        content as you go.
      </Txt>
      {sorted.length ? (
        sorted.map((p) => <PatternCard key={p.id} pattern={p} />)
      ) : (
        <Card tone="sunken">
          <Txt variant="body" color={t.c.textMuted}>
            No patterns in this pack yet.
          </Txt>
        </Card>
      )}
    </View>
  );
}

function PatternCard({ pattern: p }: { pattern: D2Pattern }) {
  const t = useTheme();
  return (
    <Card>
      <View style={[s.rowBetween, { gap: t.space(2), alignItems: 'flex-start' }]}>
        <Txt variant="heading" style={{ flex: 1 }}>
          {p.pattern}
        </Txt>
        {p.count ? (
          <Txt variant="label" color={t.c.textFaint}>
            asked in {p.count} {p.count === 1 ? 'topic' : 'topics'}
          </Txt>
        ) : null}
      </View>
      <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
        {p.wants}
      </Txt>
      <View
        style={{
          marginTop: t.space(2.5),
          backgroundColor: t.c.accentSoft,
          borderRadius: t.radius.md,
          padding: t.space(3),
        }}
      >
        <Label color={t.c.accent}>Answer frame</Label>
        <View
          style={[
            s.row,
            {
              gap: t.space(2),
              alignItems: 'flex-start',
              marginTop: t.space(1),
            },
          ]}
        >
          <Txt variant="body" style={{ flex: 1, lineHeight: 23 }}>
            {p.frame}
          </Txt>
          <SpeakButton text={p.frame} label="the answer frame" size="sm" />
        </View>
      </View>
      {p.phrases.length ? (
        <View style={{ marginTop: t.space(2) }}>
          <Label>Useful phrases</Label>
          {p.phrases.map((ph) => (
            <View key={ph.da} style={[s.row, { gap: t.space(2), marginTop: t.space(2) }]}>
              <View style={{ flex: 1 }}>
                <Txt variant="body" style={{ fontWeight: '600' }}>
                  {ph.da}
                </Txt>
                <Txt variant="label" color={t.c.textMuted}>
                  {ph.en}
                </Txt>
              </View>
              <SpeakButton text={ph.da} size="sm" />
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}
