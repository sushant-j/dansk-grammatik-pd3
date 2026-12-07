/**
 * Simulate a Delprøve 2: draw a topic, look at the two pictures for 10
 * seconds, then the examiner asks the first question about one picture, its
 * follow-ups, the second question and its follow-ups. Listening first: the
 * questions are heard before they are read (src/speaking/listening.ts).
 * Recordings of the learner's answers live only in this page's memory.
 *
 * A run starts as the exam does: choose an exam day (a set of three topics;
 * the likely ones first), then A, B or C, face down in the exam simulation
 * and face up in free practice. Packs without sets draw a topic instead.
 *
 * Two modes: the exam simulation (10-second look, the examiner picks the
 * picture, questions in order, timed) and free practice (no countdown or
 * timers; pick either picture and jump to any question). On a wide screen
 * the pictures and the question sit side by side so a step fits one screen.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, View, useWindowDimensions } from 'react-native';
import {
  D2_THEMES,
  type D2Pack,
  type D2Set,
  type D2Theme,
  type D2Topic,
  type Situation,
} from '../../../content/speaking/delproeve2';
import {
  D2_EXAM_SECONDS,
  D2_LOOK_SECONDS,
  alsoOnDay,
  buildSteps,
  clock,
  dayLabel,
  filterTopics,
  orderSets,
  pickAnySet,
  pickLikelySet,
  pickSituation,
  pickTopic,
  setLabel,
  setOf,
  setProgress,
  setTopics,
  stepTitle,
  SET_LETTERS,
  topicWhen,
  type TopicFilter,
} from '../../../speaking/d2Session';
import { useSpeakPrefs } from '../../../speaking/d2Prefs';
import { Button, Card, Label, Txt, s } from '../../primitives';
import { useTheme } from '../../theme';
import { stopClip } from '../../vocab/clips';
import { HeardQuestion, ListenToggle } from '../Listening';
import {
  AnswerTimer,
  Countdown,
  ExaminerPlay,
  ModelAnswer,
  PictureCard,
  RecordControl,
  RecordingButton,
  forgetAll,
  type Recording,
} from './parts';

type Phase = 'setup' | 'choose' | 'look' | 'ask' | 'summary';
export type Mode = 'exam' | 'practice';

/** Width from which the pictures and the question go side by side. */
const WIDE = 1000;

interface Run {
  topic: D2Topic;
  situation: Situation;
  /** The exam day it was chosen from, if any. */
  set?: D2Set;
}

export function SimulatePane({
  pack,
  chosen,
  onActive,
}: {
  pack: D2Pack;
  /** A topic opened elsewhere (topic page), straight to its pictures; `mode` switches the mode first. */
  chosen: { id: string; n: number; mode?: Mode } | null;
  /** Told whether a run (pictures, questions or summary) is showing. */
  onActive: (active: boolean) => void;
}) {
  const t = useTheme();
  const practised = useSpeakPrefs((st) => st.practised);
  const markPractised = useSpeakPrefs((st) => st.markPractised);
  const { width: vw, height: vh } = useWindowDimensions();
  const wide = vw >= WIDE;
  const [mode, setMode] = useState<Mode>('exam');
  const [filter, setFilter] = useState<TopicFilter>({ kind: 'random' });
  const [run, setRun] = useState<Run | null>(null);
  /** The exam day being chosen from (A, B or C). */
  const [day, setDay] = useState<D2Set | null>(null);
  const [showUsed, setShowUsed] = useState(false);
  const [phase, setPhase] = useState<Phase>('setup');
  const [step, setStep] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  /** Recordings by question text, so they survive switching picture in free practice. */
  const [recs, setRecs] = useState<Record<string, Recording[]>>({});
  /** Whether this run has reached the questions (free practice can go back to the large pictures and return). */
  const asked = useRef(false);
  const recsRef = useRef(recs);
  recsRef.current = recs;

  // Choosing A, B or C keeps the intro and the reading width; the run itself takes the screen.
  const active = phase !== 'setup' && phase !== 'choose' && !!run;
  useEffect(() => onActive(active), [active, onActive]);

  const steps = useMemo(() => (run ? buildSteps(run.topic, run.situation) : []), [run]);

  const reset = () => {
    stopClip();
    forgetAll(recsRef.current);
    setRecs({});
    setStep(0);
    setElapsed(0);
    asked.current = false;
  };

  const begin = (topic: D2Topic, set?: D2Set) => {
    reset();
    setRun({ topic, situation: pickSituation(topic), set });
    setPhase('look');
  };

  /** Open an exam day's sheet: choose A, B or C. */
  const openDay = (set: D2Set) => {
    reset();
    setDay(set);
    setPhase('choose');
  };

  const toSetup = () => {
    reset();
    setPhase('setup');
  };

  /** Free practice: be asked about the other picture (its first question and follow-ups). */
  const choosePicture = (situation: Situation) => {
    if (!run || run.situation === situation || !run.topic.first[situation]) return;
    stopClip();
    setRun({ ...run, situation });
    setStep(0);
  };

  // Free recordings when leaving the pane.
  useEffect(() => () => forgetAll(recsRef.current), []);

  // A topic opened from its topic page.
  useEffect(() => {
    const topic = chosen && pack.topics.find((x) => x.id === chosen.id);
    if (!topic) return;
    if (chosen?.mode) setMode(chosen.mode);
    begin(topic, setOf(pack, topic.id));
    // Only when a new choice arrives.
  }, [chosen?.n]);

  const draw = () => {
    const topic = pickTopic(pack.topics, filter, practised, Math.random, run?.topic.id);
    if (topic) begin(topic);
  };

  const toAsk = () => {
    // Free practice returning from the large pictures keeps its place.
    if (!asked.current) {
      setStartedAt(Date.now());
      setStep(0);
      asked.current = true;
    }
    setPhase('ask');
  };

  /** Free practice: back to the large pictures, then return to the same question. */
  const toLook = () => {
    stopClip();
    setPhase('look');
  };

  const finish = () => {
    stopClip();
    setElapsed((Date.now() - startedAt) / 1000);
    if (run) markPractised(run.topic.id);
    setPhase('summary');
  };

  const practiceMode = mode === 'practice';

  if (phase === 'choose' && day) {
    const rows = setTopics(pack, day);
    const row = wide || !practiceMode;
    return (
      <View style={{ gap: t.space(3) }}>
        <View style={[s.rowBetween, { gap: t.space(2), alignItems: 'flex-start' }]}>
          <View style={{ flex: 1 }}>
            <Label color={t.c.accent}>
              {setLabel(day)} · {practiceMode ? 'Free practice' : 'Exam simulation'}
            </Label>
            <Txt variant="title" style={{ marginTop: t.space(0.5) }}>
              Choose A, B or C
            </Txt>
          </View>
          <Pressable onPress={toSetup} accessibilityRole="button" hitSlop={8}>
            <Txt variant="label" color={t.c.accent}>
              Other day
            </Txt>
          </Pressable>
        </View>
        <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
          {practiceMode
            ? 'The three topics of this exam day. Pick one to see its pictures.'
            : 'As in the exam: you choose a letter without seeing the topics. Then you see its two pictures for 10 seconds.'}
        </Txt>
        <View style={[row ? s.row : null, { gap: t.space(row ? 2 : 2.5), alignItems: 'stretch' }]}>
          {rows.map((r) => (
            <LetterCard
              key={r.letter}
              letter={r.letter}
              area={practiceMode ? r.area.title : undefined}
              title={practiceMode ? r.topic.title : undefined}
              done={practiceMode && !!practised[r.topic.id]}
              onPress={() => begin(r.topic, day)}
            />
          ))}
        </View>
      </View>
    );
  }

  if (phase === 'setup' || phase === 'choose' || !run) {
    const pool = filterTopics(pack.topics, filter, practised);
    const { likely, used } = orderSets(pack.sets);
    const hasSets = likely.length + used.length > 0;
    const dayRow = (set: D2Set) => (
      <DayRow key={set.id} pack={pack} set={set} practice={practiceMode} practised={practised} onPress={() => openDay(set)} />
    );
    const drawBlock = (
      <>
        <View style={{ marginTop: hasSets ? 0 : t.space(3) }}>
          <Label>{hasSets ? 'Any topic or theme' : 'Which topic?'}</Label>
        </View>
        <View style={[s.wrap, { gap: t.space(2), marginTop: t.space(2) }]}>
          <Chip label="Any topic" on={filter.kind === 'random'} onPress={() => setFilter({ kind: 'random' })} />
          <Chip label="Not practised yet" on={filter.kind === 'fresh'} onPress={() => setFilter({ kind: 'fresh' })} />
        </View>
        <View style={{ marginTop: t.space(3) }}>
          <Label>Or a theme</Label>
        </View>
        <View style={[s.wrap, { gap: t.space(2), marginTop: t.space(2) }]}>
          {D2_THEMES.filter((th) => pack.topics.some((x) => x.theme === th)).map((th: D2Theme) => (
            <Chip
              key={th}
              label={th}
              on={filter.kind === 'theme' && filter.theme === th}
              onPress={() => setFilter({ kind: 'theme', theme: th })}
            />
          ))}
        </View>
        <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(3) }}>
          {pool.length
            ? `${pool.length} ${pool.length === 1 ? 'topic' : 'topics'} to draw from`
            : 'No topics left here: pick another filter.'}
        </Txt>
        <Button
          label="Draw a topic"
          tone={hasSets ? 'ghost' : 'primary'}
          onPress={draw}
          disabled={!pool.length}
          style={{ marginTop: t.space(3) }}
        />
      </>
    );
    return (
      <View style={{ gap: t.space(3) }}>
        <Card>
          <Label>How do you want to practise?</Label>
          <View style={[s.wrap, { gap: t.space(2), marginTop: t.space(2) }]}>
            <Chip label="Exam simulation" on={mode === 'exam'} onPress={() => setMode('exam')} />
            <Chip label="Free practice" on={mode === 'practice'} onPress={() => setMode('practice')} />
          </View>
          <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1.5), lineHeight: 19 }}>
            {mode === 'exam'
              ? hasSets
                ? 'Choose a letter blind, 10 seconds with the pictures, then the examiner picks one and asks the questions in order, timed against 4½ minutes.'
                : '10 seconds with the pictures, then the examiner picks one and asks the questions in order, timed against 4½ minutes.'
              : 'Topics shown, no countdown and no timers. Choose either picture and move freely between the questions.'}
          </Txt>
          {hasSets ? null : drawBlock}
        </Card>
        {hasSets ? (
          <Card>
            <Label>Choose an exam day</Label>
            <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
              Each exam day has one sheet of three topics, A, B and C. Recent sittings reuse whole days from earlier ones.
            </Txt>
            {likely.length ? (
              <>
                <Button
                  label="Random likely day"
                  onPress={() => {
                    const d = pickLikelySet(pack, Math.random, day?.id);
                    if (d) openDay(d);
                  }}
                  style={{ marginTop: t.space(3) }}
                />
                <Button
                  tone="ghost"
                  label="Random exam day (any set, as in the real draw)"
                  onPress={() => {
                    const d = pickAnySet(pack, Math.random, day?.id);
                    if (d) openDay(d);
                  }}
                  style={{ marginTop: t.space(2) }}
                />
                <View style={{ marginTop: t.space(3) }}>
                  <Label color={t.c.accent}>Most likely ({likely.length})</Label>
                </View>
                <View style={{ marginTop: t.space(1) }}>{likely.map(dayRow)}</View>
              </>
            ) : null}
            {used.length ? (
              <>
                <Pressable
                  onPress={() => setShowUsed((v) => !v)}
                  accessibilityRole="button"
                  accessibilityState={{ expanded: showUsed }}
                  style={[s.row, { gap: 4, marginTop: t.space(3) }]}
                >
                  <Ionicons name={showUsed ? 'chevron-up' : 'chevron-down'} size={16} color={t.c.textMuted} />
                  <Label>Seen this sitting: can repeat ({used.length})</Label>
                </Pressable>
                {showUsed ? <View style={{ marginTop: t.space(1) }}>{used.map(dayRow)}</View> : null}
              </>
            ) : null}
          </Card>
        ) : null}
        {hasSets ? <Card tone="sunken">{drawBlock}</Card> : null}
        <Txt variant="label" color={t.c.textMuted} style={{ lineHeight: 19, paddingHorizontal: t.space(1) }}>
          Or open a topic on the Topics or Prep pane. Have the sound on: the examiner’s questions are spoken.
        </Txt>
        <ListenToggle />
      </View>
    );
  }

  const { topic, situation } = run;

  const header = (
    <View style={[s.rowBetween, { gap: t.space(2), alignItems: 'flex-start' }]}>
      <View style={{ flex: 1 }}>
        <Label color={t.c.accent}>
          {run.set
            ? `${setLabel(run.set)} · topic ${SET_LETTERS[run.set.topics.indexOf(topic.id)] ?? '?'} · first asked ${topicWhen(topic).replace(' · Emne', ' as Emne')}`
            : `${topicWhen(topic)} · ${topic.theme}`}
        </Label>
        <Txt variant="title" style={{ marginTop: t.space(0.5) }}>
          {topic.title}
        </Txt>
      </View>
      <Pressable onPress={toSetup} accessibilityRole="button" hitSlop={8}>
        <Txt variant="label" color={t.c.accent}>
          New topic
        </Txt>
      </Pressable>
    </View>
  );

  if (phase === 'look') {
    return (
      <View style={{ gap: t.space(3) }}>
        {header}
        {mode === 'exam' ? (
          <Card tone="sunken">
            <Countdown seconds={D2_LOOK_SECONDS} onDone={toAsk} />
          </Card>
        ) : (
          <Card tone="sunken">
            <View style={[s.rowBetween, { gap: t.space(3), flexWrap: 'wrap' }]}>
              <View style={{ flex: 1, minWidth: 220 }}>
                <Txt variant="heading">Look at the pictures</Txt>
                <Txt variant="label" color={t.c.textMuted} style={{ marginTop: 2, lineHeight: 19 }}>
                  No countdown in free practice: take as long as you like, then go to the questions.
                </Txt>
              </View>
              <Button label={asked.current ? 'Back to the questions' : 'Start the questions'} onPress={toAsk} />
            </View>
          </Card>
        )}
        {wide ? (
          <View style={[s.row, { gap: t.space(3), justifyContent: 'center', alignItems: 'flex-start' }]}>
            {topic.pictures.map((p) => (
              <PictureCard key={p.situation} pic={p} width={lookWidth(vh)} />
            ))}
          </View>
        ) : (
          topic.pictures.map((p) => <PictureCard key={p.situation} pic={p} />)
        )}
        {mode === 'exam' ? <Button label="I’m ready" tone="ghost" onPress={toAsk} /> : null}
      </View>
    );
  }

  if (phase === 'summary') {
    const over = elapsed > D2_EXAM_SECONDS + 30;
    const short = elapsed < D2_EXAM_SECONDS - 90;
    const done = !!practised[topic.id];
    return (
      <View style={{ gap: t.space(3) }}>
        {header}
        {mode === 'exam' ? (
        <Card tone={over ? 'warning' : 'success'}>
          <Label>Time</Label>
          <Txt
            variant="display"
            style={{
              fontSize: 36,
              lineHeight: 42,
              fontVariant: ['tabular-nums'],
            }}
          >
            {clock(elapsed)}{' '}
            <Txt variant="body" color={t.c.textMuted}>
              of about {clock(D2_EXAM_SECONDS)}
            </Txt>
          </Txt>
          <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
            {over
              ? 'Longer than the exam: the examiner would have stopped you before all the follow-ups. Keep answers to about 30–45 seconds.'
              : short
                ? 'Quicker than the exam: there is time to say more. Give a reason and an example in every answer.'
                : 'About the length of the real exam.'}
          </Txt>
        </Card>
        ) : null}
        <Card>
          <Label>Your recordings</Label>
          {Object.keys(recs).length ? (
            Object.entries(recs).map(([q, list]) =>
              list.length ? (
                <View key={q} style={{ marginTop: t.space(2.5), gap: t.space(1.5) }}>
                  <Txt variant="body" style={{ fontWeight: '600' }} numberOfLines={2}>
                    {q}
                  </Txt>
                  <View style={[s.wrap, { gap: t.space(2) }]}>
                    {list.map((r, k) => (
                      <RecordingButton key={r.url} rec={r} label={list.length > 1 ? `Take ${k + 1}` : 'My answer'} />
                    ))}
                  </View>
                </View>
              ) : null,
            )
          ) : (
            <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1.5), lineHeight: 19 }}>
              No recordings this time. Recording yourself and listening back is the quickest way to hear what to fix.
            </Txt>
          )}
        </Card>
        <Pressable
          onPress={() => markPractised(topic.id, !done)}
          accessibilityRole="checkbox"
          aria-checked={done}
          style={[s.row, { gap: t.space(2), paddingHorizontal: t.space(1) }]}
        >
          <Ionicons name={done ? 'checkbox' : 'square-outline'} size={22} color={done ? t.c.success : t.c.textMuted} />
          <Txt variant="body">Practised</Txt>
        </Pressable>
        {run.set ? (
          <Card>
            <Label>Also on this day</Label>
            {alsoOnDay(pack, run.set, topic.id).map((r) => (
              <View key={r.topic.id} style={[s.row, { gap: t.space(2.5), marginTop: t.space(2.5) }]}>
                <Txt variant="heading" color={t.c.accent} style={{ width: 18 }}>
                  {r.letter}
                </Txt>
                <View style={{ flex: 1 }}>
                  <Txt variant="body" style={{ fontWeight: '600' }}>
                    {r.topic.title}
                  </Txt>
                  <Txt variant="label" color={t.c.textMuted}>
                    {r.area.title}
                    {practised[r.topic.id] ? ' · practised' : ''}
                  </Txt>
                </View>
                <Button label="Practise" tone="ghost" onPress={() => begin(r.topic, run.set)} />
              </View>
            ))}
          </Card>
        ) : null}
        <Button label="Same topic again" tone="ghost" onPress={() => begin(topic, run.set)} />
        {run.set ? <Button label="Choose another exam day" onPress={toSetup} /> : <Button label="Draw a new topic" onPress={draw} />}
      </View>
    );
  }

  // phase === 'ask'
  const cur = steps[step];
  const examiner = [...(step === 0 ? [topic.intro] : []), ...(cur.lead ? [cur.lead] : []), cur.question.q];
  const isSecond = cur.kind === 'second' || cur.kind === 'secondFollow';
  const practice = mode === 'practice';
  const go = (n: number) => {
    stopClip();
    setStep(n);
  };
  const recKey = cur.question.q;

  const pictures = (
    <View style={[s.row, { gap: t.space(2), alignItems: 'stretch' }]}>
      {topic.pictures.map((p) => (
        <PictureCard
          key={p.situation}
          pic={p}
          small
          picked={!isSecond && p.situation === situation}
          onPress={practice && topic.first[p.situation] ? () => choosePicture(p.situation) : undefined}
        />
      ))}
    </View>
  );

  const progress = (
    <View style={{ gap: t.space(2) }}>
      <View style={[s.rowBetween, { paddingHorizontal: t.space(1) }]}>
        <Txt variant="label" color={t.c.textMuted}>
          {step + 1} of {steps.length}
          {practice && topic.first.A && topic.first.B ? ' · tap a picture to be asked about it' : ''}
        </Txt>
        {practice ? (
          <Pressable onPress={toLook} accessibilityRole="button" hitSlop={8} style={[s.row, { gap: 4 }]}>
            <Ionicons name="expand-outline" size={15} color={t.c.accent} />
            <Txt variant="label" color={t.c.accent}>
              Show pictures large
            </Txt>
          </Pressable>
        ) : (
          <Elapsed from={startedAt} />
        )}
      </View>
      {practice ? (
        <View style={[s.wrap, { gap: t.space(1.5) }]}>
          {steps.map((st, i) => (
            <Chip key={i} label={stepTitle(st)} on={i === step} onPress={() => go(i)} />
          ))}
        </View>
      ) : null}
    </View>
  );

  const question = (
    <Card key={`${situation}-${step}`}>
      <Label color={t.c.accent}>
        {stepTitle(cur)}
        {cur.kind === 'first' ? ` · billede ${situation}` : cur.kind === 'second' ? ' · the broader question' : ''}
      </Label>
      <View style={{ marginTop: t.space(2.5), gap: t.space(2.5) }}>
        <ExaminerPlay texts={examiner} />
        {examiner.map((line) => (
          <HeardQuestion key={line} q={line} />
        ))}
      </View>
      <View
        style={{
          marginTop: t.space(3.5),
          paddingTop: t.space(3),
          borderTopWidth: 1,
          borderTopColor: t.c.border,
          gap: t.space(3),
        }}
      >
        {practice ? null : <AnswerTimer />}
        <RecordControl
          takes={recs[recKey] ?? []}
          label="My answer"
          onTake={(r) => setRecs((m) => ({ ...m, [recKey]: [...(m[recKey] ?? []), r] }))}
        />
        <ModelAnswer q={cur.question} />
      </View>
    </Card>
  );

  const nav = (
    <View style={[s.row, { gap: t.space(2) }]}>
      {step > 0 ? <Button label="Back" tone="ghost" onPress={() => go(step - 1)} style={{ flex: 1 }} /> : null}
      {step < steps.length - 1 ? (
        <Button label="Next question" onPress={() => go(step + 1)} style={{ flex: 2 }} />
      ) : (
        <Button label="Finish" tone="success" onPress={finish} style={{ flex: 2 }} />
      )}
    </View>
  );

  if (wide) {
    return (
      <View style={{ gap: t.space(3) }}>
        {header}
        <View style={[s.row, { gap: t.space(4), alignItems: 'flex-start' }]}>
          <View style={{ flex: 1, minWidth: 0, gap: t.space(3) }}>
            {pictures}
            {progress}
            <ListenToggle />
          </View>
          <View style={{ flex: 1, minWidth: 0, gap: t.space(3) }}>
            {question}
            {nav}
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={{ gap: t.space(3) }}>
      {header}
      {pictures}
      {progress}
      {question}
      {nav}
      <ListenToggle />
    </View>
  );
}

/** Desktop look phase: each picture as wide as lets both, 4:3, fit under the header. */
function lookWidth(viewportHeight: number): number {
  const imageHeight = Math.min(560, Math.max(220, viewportHeight - 400));
  return Math.round((imageHeight * 4) / 3) + 24;
}

/** Time since the first question, against the exam's 4½ minutes. */
function Elapsed({ from }: { from: number }) {
  const t = useTheme();
  const [sec, setSec] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setSec((Date.now() - from) / 1000), 500);
    return () => clearInterval(id);
  }, [from]);
  return (
    <Txt variant="label" color={sec > D2_EXAM_SECONDS ? t.c.warning : t.c.textMuted} style={{ fontVariant: ['tabular-nums'] }}>
      Total {clock(sec)} / {clock(D2_EXAM_SECONDS)}
    </Txt>
  );
}

/** One exam day in the list: its date, the three titles in free practice, how many are practised. */
function DayRow({
  pack,
  set,
  practice,
  practised,
  onPress,
}: {
  pack: D2Pack;
  set: D2Set;
  practice: boolean;
  practised: Record<string, string>;
  onPress: () => void;
}) {
  const t = useTheme();
  const rows = setTopics(pack, set);
  const n = setProgress(set, practised);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${setLabel(set)}, ${n} of 3 practised. Choose A, B or C`}
      style={({ pressed }) => [
        s.row,
        {
          gap: t.space(3),
          paddingVertical: t.space(2.5),
          paddingHorizontal: t.space(1),
          borderTopWidth: 1,
          borderTopColor: t.c.border,
          backgroundColor: pressed ? t.c.surfaceSunken : 'transparent',
        },
      ]}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Txt variant="body" style={{ fontWeight: '600' }}>
          {setLabel(set)}
        </Txt>
        {practice
          ? rows.map((r) => (
              <Txt key={r.letter} variant="label" color={t.c.textMuted} numberOfLines={1}>
                {r.letter} · {r.topic.title}
                {practised[r.topic.id] ? ' ✓' : ''}
              </Txt>
            ))
          : null}
        {set.seen?.length ? (
          <Txt variant="label" color={t.c.textFaint}>
            Used {set.seen.map(dayLabel).join(', ')}
          </Txt>
        ) : null}
      </View>
      <Txt variant="label" color={n === 3 ? t.c.success : t.c.textMuted}>
        {n}/3
      </Txt>
      <Ionicons name="chevron-forward" size={18} color={t.c.textFaint} />
    </Pressable>
  );
}

/** A, B or C on the exam day's sheet: face down (exam) or showing its area and title (free practice). */
function LetterCard({
  letter,
  area,
  title,
  done,
  onPress,
}: {
  letter: string;
  area?: string;
  title?: string;
  done?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const blind = !title;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={blind ? `Emne ${letter}` : `Emne ${letter}: ${title}, ${area}${done ? ', practised' : ''}`}
      style={({ pressed }) => ({
        flex: 1,
        minWidth: 0,
        minHeight: blind ? 150 : undefined,
        borderWidth: 1.5,
        borderColor: t.c.accent,
        borderRadius: t.radius.md,
        backgroundColor: pressed ? t.c.accentSoft : blind ? t.c.surfaceSunken : t.c.surface,
        padding: t.space(3),
        alignItems: blind ? 'center' : 'flex-start',
        justifyContent: 'center',
        gap: t.space(1),
      })}
    >
      <View style={[s.row, { gap: t.space(2), alignSelf: blind ? 'center' : 'stretch' }]}>
        <Txt variant="display" color={t.c.accent} style={{ fontSize: blind ? 44 : 28, lineHeight: blind ? 50 : 32 }}>
          {letter}
        </Txt>
        {blind ? null : (
          <Txt variant="label" color={t.c.textMuted} style={{ flex: 1 }}>
            {area}
          </Txt>
        )}
        {done ? <Ionicons name="checkmark-circle" size={20} color={t.c.success} /> : null}
      </View>
      {blind ? (
        <Txt variant="label" color={t.c.textMuted}>
          Emne {letter}
        </Txt>
      ) : (
        <Txt variant="heading">{title}</Txt>
      )}
    </Pressable>
  );
}

function Chip({ label, on, onPress }: { label: string; on: boolean; onPress: () => void }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={{
        borderWidth: 1,
        borderColor: on ? t.c.accent : t.c.border,
        backgroundColor: on ? t.c.accentSoft : t.c.surface,
        borderRadius: 999,
        paddingVertical: t.space(1.5),
        paddingHorizontal: t.space(3),
      }}
    >
      <Txt variant="label" color={on ? t.c.accent : t.c.text}>
        {label}
      </Txt>
    </Pressable>
  );
}
