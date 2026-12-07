/**
 * The Speak tab's crash course (third part, beside Delprøve 1 and 2): back
 * into spoken Danish fast, weighted towards the phrases that start and carry
 * an answer. Content: src/content/speaking/crashCourse.ts (public, generic).
 *
 *   Basics     the four-step answer and the word-order rules behind it
 *   Questions  question shapes by ear, what they want, the answer opener
 *   Phrases    the phrase bank by function
 *   Listen     how spoken Danish shortens words, and examiner lines by ear
 *   Words      high-frequency verbs (with forms), adjectives, nouns, linkers
 *   Drill      say it in Danish / answer a heard question / fix the order
 *   Exam day   the must-have phrases and how to stay calm
 *
 * Questions are heard first (listening practice), as in the exam.
 */

import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import {
  ANSWER_MODEL,
  ANSWER_STEPS,
  ENGINE,
  EXAMINER_LINES,
  EXAM_TIPS,
  MUST_HAVE,
  ORDER_FIXES,
  PHRASE_GROUPS,
  QUESTION_TYPES,
  REDUCTIONS,
  SHORT_ANSWERS,
  WORD_GROUPS,
  ANSWER_MODEL_TEXT,
  MUST_HAVE_TEXT,
  spoken,
  spokenWord,
  type EngineRule,
  type QuestionType,
} from '../../../content/speaking/crashCourse';
import CRASH_AUDIO from '../../../content/speaking/crash-audio.json';
import type { WordTiming } from '../../../speaking/wordTimings';
import { Screen } from '../../Screen';
import { Button, Card, Label, Txt, s } from '../../primitives';
import { useTheme } from '../../theme';
import { SpeakButton } from '../../vocab/SpeakButton';
import { useClips } from '../../vocab/clips';
import { HeardQuestion, ListenToggle, RevealAllFab } from '../Listening';
import { SayBlock, SelectionPlayer } from '../SelectionPlayer';

type Pane = 'basics' | 'questions' | 'phrases' | 'listen' | 'words' | 'drill' | 'exam';

const PANES: { key: Pane; label: string }[] = [
  { key: 'basics', label: 'Basics' },
  { key: 'questions', label: 'Questions' },
  { key: 'phrases', label: 'Phrases' },
  { key: 'listen', label: 'Listen' },
  { key: 'words', label: 'Words' },
  { key: 'drill', label: 'Drill' },
  { key: 'exam', label: 'Exam day' },
];

/**
 * The recorded clips (scripts/speaking-audio.mjs --only crash): generic
 * content, so they are static files in public/audio/crash/, played by every
 * button whose text has one; the rest use the device voice.
 */
const CLIP_URLS: Record<string, string> = Object.fromEntries(
  Object.entries(CRASH_AUDIO.files as Record<string, string>).map(([text, file]) => [text, `/audio/crash/${file}`]),
);
const CLIP_TIMINGS: Record<string, WordTiming[]> = Object.fromEntries(
  Object.entries(CRASH_AUDIO.files as Record<string, string>).flatMap(([text, file]) => {
    const w = (CRASH_AUDIO.timings as unknown as Record<string, WordTiming[] | undefined>)[file];
    return w ? [[text, w]] : [];
  }),
);

export function CrashCourse({ switcher }: { switcher: React.ReactNode }) {
  const t = useTheme();
  const [pane, setPane] = useState<Pane>('basics');
  useEffect(() => {
    useClips.getState().setUrls('crash', CLIP_URLS);
  }, []);
  return (
    <Screen contentContainerStyle={{ padding: t.space(4), paddingBottom: t.space(12), gap: t.space(4) }}>
      {switcher}
      <View>
        <Label color={t.c.accent}>PD3 mundtlig · crash course</Label>
        <Txt variant="display" style={{ fontSize: 26, lineHeight: 32, marginTop: t.space(1) }}>
          Speak Danish again
        </Txt>
        <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1.5), lineHeight: 22 }}>
          Understand the question, turn it into the start of your answer, and keep going with ready-made phrases. Say
          everything out loud: your mouth needs the practice, not just your head.
        </Txt>
      </View>

      <Chips options={PANES} value={pane} onChange={setPane} />

      <SelectionPlayer timings={CLIP_TIMINGS}>
        {pane === 'basics' ? <BasicsPane /> : null}
        {pane === 'questions' ? <QuestionsPane /> : null}
        {pane === 'phrases' ? <PhrasesPane /> : null}
        {pane === 'listen' ? <ListenPane /> : null}
        {pane === 'words' ? <WordsPane /> : null}
        {pane === 'drill' ? <DrillPane /> : null}
        {pane === 'exam' ? <ExamDayPane /> : null}
      </SelectionPlayer>
      {pane === 'questions' || pane === 'listen' ? <RevealAllFab /> : null}
    </Screen>
  );
}

/* ── Shared bits ──────────────────────────────────────────────────── */

/** A wrapping row of pills, one selected (the pane bar and the filters). */
function Chips<K extends string>({
  options,
  value,
  onChange,
}: {
  options: { key: K; label: string }[];
  value: K;
  onChange: (k: K) => void;
}) {
  const t = useTheme();
  return (
    <View style={[s.row, { flexWrap: 'wrap', gap: t.space(1.5) }]}>
      {options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable
            key={o.key}
            onPress={() => onChange(o.key)}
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
            <Txt variant="chip" color={on ? t.c.accent : t.c.textMuted} style={{ fontSize: 14 }}>
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/** A Danish line with its play button, and the English under it. */
function Line({ da, en, bold, label }: { da: string; en?: string; bold?: boolean; label?: string }) {
  const t = useTheme();
  return (
    <View style={[s.row, { gap: t.space(2), alignItems: 'flex-start' }]}>
      <View style={{ flex: 1 }}>
        <SayBlock text={da}>
          <Txt variant="body" style={{ fontWeight: bold ? '600' : '400', lineHeight: 23 }}>
            {da}
          </Txt>
        </SayBlock>
        {en ? (
          <Txt variant="label" color={t.c.textMuted} style={{ lineHeight: 19 }}>
            {en}
          </Txt>
        ) : null}
      </View>
      <SpeakButton text={spoken(da)} label={label ?? da} size="sm" />
    </View>
  );
}

function Intro({ children }: { children: React.ReactNode }) {
  const t = useTheme();
  return (
    <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
      {children}
    </Txt>
  );
}

function Toggle({ open, onPress, show, hide }: { open: boolean; onPress: () => void; show: string; hide: string }) {
  const t = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      style={[s.row, { gap: 4, marginTop: t.space(2) }]}
    >
      <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={t.c.accent} />
      <Txt variant="label" color={t.c.accent}>
        {open ? hide : show}
      </Txt>
    </Pressable>
  );
}

/** A soft box holding a formula or an echo. */
function Formula({ label, children }: { label: string; children: React.ReactNode }) {
  const t = useTheme();
  return (
    <View style={{ backgroundColor: t.c.accentSoft, borderRadius: t.radius.md, padding: t.space(3), marginTop: t.space(2) }}>
      <Label color={t.c.accent}>{label}</Label>
      <View style={{ marginTop: t.space(1) }}>{children}</View>
    </View>
  );
}

/* ── Basics ───────────────────────────────────────────────────────── */

function BasicsPane() {
  const t = useTheme();
  const [modelOpen, setModelOpen] = useState(false);
  return (
    <View style={{ gap: t.space(3) }}>
      <Txt variant="title">Every answer in four steps</Txt>
      <Intro>
        Svar · Fordi · Fx · Derfor. Answer, give a reason, give an example, round off. It works for any question in both
        parts of the exam, and it stops you from answering with one sentence or talking in circles.
      </Intro>
      {ANSWER_STEPS.map((st, i) => (
        <Card key={st.key}>
          <View style={[s.row, { gap: t.space(2) }]}>
            <View
              style={{
                width: 28,
                height: 28,
                borderRadius: 14,
                backgroundColor: t.c.accent,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt variant="chip" color="#fff" style={{ fontSize: 14 }}>
                {i + 1}
              </Txt>
            </View>
            <Txt variant="heading" style={{ flex: 1 }}>
              {st.key} · {st.title}
            </Txt>
          </View>
          <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1.5), lineHeight: 19 }}>
            {st.what}
          </Txt>
          <View style={{ gap: t.space(1.5), marginTop: t.space(2) }}>
            {st.starts.map((x) => (
              <Line key={x} da={x} bold />
            ))}
          </View>
        </Card>
      ))}

      <Card tone="sunken">
        <Label color={t.c.accent}>Hear the four steps in one answer</Label>
        <View style={{ marginTop: t.space(2) }}>
          <HeardQuestion q={ANSWER_MODEL.q} />
        </View>
        <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
          {ANSWER_MODEL.qEn}
        </Txt>
        <Toggle open={modelOpen} onPress={() => setModelOpen((v) => !v)} show="Show the answer" hide="Hide the answer" />
        {modelOpen ? (
          <View style={{ gap: t.space(2), marginTop: t.space(2) }}>
            {ANSWER_MODEL.parts.map((p, i) => (
              <View key={p.da}>
                <Label>{ANSWER_STEPS[i].key}</Label>
                <Line da={p.da} en={p.en} />
              </View>
            ))}
            <View style={[s.row, { gap: t.space(1.5), justifyContent: 'flex-end' }]}>
              <Txt variant="label" color={t.c.textMuted}>
                Hear it all
              </Txt>
              <SpeakButton text={ANSWER_MODEL_TEXT} label="the whole answer" size="sm" />
            </View>
          </View>
        ) : null}
      </Card>

      <Txt variant="title" style={{ marginTop: t.space(3) }}>
        The sentence engine
      </Txt>
      <Intro>
        Nine rules build nearly every sentence you will say. The first two are the ones examiners hear broken most
        often.
      </Intro>
      {ENGINE.map((r, i) => (
        <RuleCard key={r.id} rule={r} n={i + 1} />
      ))}
    </View>
  );
}

function RuleCard({ rule: r, n }: { rule: EngineRule; n: number }) {
  const t = useTheme();
  return (
    <Card>
      <Txt variant="heading">
        {n}. {r.title}
      </Txt>
      <Formula label="Formula">
        <Txt variant="body" style={{ fontWeight: '600', lineHeight: 22 }}>
          {r.formula}
        </Txt>
      </Formula>
      <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(2), lineHeight: 19 }}>
        {r.explain}
      </Txt>
      <View style={{ gap: t.space(2), marginTop: t.space(2) }}>
        {r.examples.map((e) => (
          <Line key={e.da} da={e.da} en={e.en} />
        ))}
      </View>
      {r.trap ? <Trap wrong={r.trap.wrong} right={r.trap.right} /> : null}
    </Card>
  );
}

function Trap({ wrong, right }: { wrong: string; right: string }) {
  const t = useTheme();
  return (
    <View style={{ marginTop: t.space(2.5), gap: t.space(1) }}>
      <View style={[s.row, { gap: t.space(2) }]}>
        <Ionicons name="close-circle" size={18} color={t.c.warning} />
        <Txt variant="body" color={t.c.textMuted} style={{ flex: 1, textDecorationLine: 'line-through' }}>
          {wrong}
        </Txt>
      </View>
      <View style={[s.row, { gap: t.space(2) }]}>
        <Ionicons name="checkmark-circle" size={18} color={t.c.success} />
        <Txt variant="body" style={{ flex: 1, fontWeight: '600' }}>
          {right}
        </Txt>
      </View>
    </View>
  );
}

/* ── Questions ────────────────────────────────────────────────────── */

const Q_GROUPS: { key: 'both' | 'd1' | 'd2'; title: string; note: string }[] = [
  { key: 'both', title: 'Questions in any part', note: 'The shapes that come up in both Delprøve 1 and Delprøve 2.' },
  {
    key: 'd1',
    title: 'Delprøve 1 follow-ups',
    note: 'After your talk the examiner picks up something you said: asks you to explain, say more, or deal with a contradiction.',
  },
  { key: 'd2', title: 'Delprøve 2: the pictures', note: 'Start from the picture, then move to the reasons behind it.' },
];

function QuestionsPane() {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(3) }}>
      <ListenToggle />
      <Card tone="sunken">
        <Label color={t.c.accent}>Three keys to every question</Label>
        <View style={{ gap: t.space(1.5), marginTop: t.space(2) }}>
          {[
            ['1', 'Catch the first word.', 'A verb (Synes, Tror, Er, Har …) means yes/no. A hv-word (hvad, hvorfor, hvordan …) means explain.'],
            ['2', 'Echo it.', 'Turn the question into your first sentence, with the same verb: "Tror du …?" → "Ja, det tror jeg."'],
            ['3', 'Always add fordi.', 'A yes or no alone is not an answer. Then an example, then derfor.'],
          ].map(([n, h, b]) => (
            <View key={n} style={[s.row, { gap: t.space(2), alignItems: 'flex-start' }]}>
              <Txt variant="heading" color={t.c.accent}>
                {n}
              </Txt>
              <Txt variant="body" style={{ flex: 1, lineHeight: 22 }}>
                <Txt variant="body" style={{ fontWeight: '700' }}>
                  {h}{' '}
                </Txt>
                {b}
              </Txt>
            </View>
          ))}
        </View>
      </Card>

      <ShortAnswers />

      {Q_GROUPS.map((g) => (
        <View key={g.key} style={{ gap: t.space(3) }}>
          <View style={{ marginTop: t.space(2) }}>
            <Txt variant="title">{g.title}</Txt>
            <Intro>{g.note}</Intro>
          </View>
          {QUESTION_TYPES.filter((q) => q.part === g.key).map((q) => (
            <QuestionCard key={q.id} q={q} />
          ))}
        </View>
      ))}
    </View>
  );
}

function ShortAnswers() {
  const t = useTheme();
  const [open, setOpen] = useState(true);
  return (
    <Card>
      <Txt variant="heading">Yes/no: answer with the examiner’s verb</Txt>
      <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
        Danish doesn’t say just “ja”. Repeat the verb with “det” first: Ja, det + verb + jeg. Any other verb becomes “gør”.
        Then carry on with fordi.
      </Txt>
      <Toggle open={open} onPress={() => setOpen((v) => !v)} show="Show the table" hide="Hide the table" />
      {open ? (
        <View style={{ gap: t.space(3), marginTop: t.space(2) }}>
          {SHORT_ANSWERS.map((x) => (
            <View key={x.q} style={{ gap: t.space(1) }}>
              <Label color={t.c.accent}>{x.verb}</Label>
              <Line da={x.q} />
              <View style={[s.row, { gap: t.space(3), flexWrap: 'wrap' }]}>
                {[x.yes, x.no].map((a) => (
                  <View key={a} style={[s.row, { gap: t.space(1.5) }]}>
                    <Txt variant="body" style={{ fontWeight: '700' }} color={t.c.accent}>
                      {a}
                    </Txt>
                    <SpeakButton text={a} size="sm" />
                  </View>
                ))}
              </View>
              <Txt variant="label" color={t.c.textMuted}>
                {x.en}
              </Txt>
            </View>
          ))}
        </View>
      ) : null}
    </Card>
  );
}

function QuestionCard({ q }: { q: QuestionType }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <Txt variant="heading">{q.title}</Txt>
      <View style={{ marginTop: t.space(1.5), gap: 2 }}>
        {q.forms.map((f) => (
          <Txt key={f} variant="body" style={{ fontStyle: 'italic', lineHeight: 22 }}>
            {f}
          </Txt>
        ))}
      </View>
      <View style={{ marginTop: t.space(2), gap: t.space(1) }}>
        <Txt variant="label" style={{ lineHeight: 19 }}>
          <Txt variant="label" style={{ fontWeight: '700' }}>
            Listen for:{' '}
          </Txt>
          <Txt variant="label" color={t.c.textMuted}>
            {q.cue}
          </Txt>
        </Txt>
        <Txt variant="label" style={{ lineHeight: 19 }}>
          <Txt variant="label" style={{ fontWeight: '700' }}>
            They want:{' '}
          </Txt>
          <Txt variant="label" color={t.c.textMuted}>
            {q.wants}
          </Txt>
        </Txt>
      </View>
      <Formula label="Echo: question → your first words">
        <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
          {q.echo.from}
        </Txt>
        <Txt variant="body" style={{ fontWeight: '700', lineHeight: 22 }}>
          → {q.echo.to}
        </Txt>
      </Formula>
      <View style={{ gap: t.space(1.5), marginTop: t.space(2) }}>
        <Label>Other ways to start</Label>
        {q.openers.map((o) => (
          <Line key={o} da={o} bold />
        ))}
      </View>
      <View style={{ marginTop: t.space(3), paddingTop: t.space(3), borderTopWidth: 1, borderTopColor: t.c.border }}>
        <Label color={t.c.accent}>Try it: hear the question, answer out loud</Label>
        <View style={{ marginTop: t.space(1.5) }}>
          <HeardQuestion q={q.example.q} />
        </View>
        <Toggle open={open} onPress={() => setOpen((v) => !v)} show="Show model answer" hide="Hide model answer" />
        {open ? (
          <View style={{ gap: t.space(1.5), marginTop: t.space(2) }}>
            <Txt variant="label" color={t.c.textMuted} style={{ lineHeight: 19 }}>
              {q.example.qEn}
            </Txt>
            <Line da={q.example.a} en={q.example.aEn} label="the model answer" />
          </View>
        ) : null}
      </View>
    </Card>
  );
}

/* ── Phrases ──────────────────────────────────────────────────────── */

function PhrasesPane() {
  const t = useTheme();
  const [group, setGroup] = useState<string>('all');
  const [hideDa, setHideDa] = useState(false);
  const groups = group === 'all' ? PHRASE_GROUPS : PHRASE_GROUPS.filter((g) => g.id === group);
  const count = PHRASE_GROUPS.reduce((n, g) => n + g.phrases.length, 0);
  return (
    <View style={{ gap: t.space(3) }}>
      <Intro>
        {count} phrases, by what you need to do in an answer. Learn two from each group by heart, out loud, rather than
        all of them half-way.
      </Intro>
      <Chips
        options={[{ key: 'all', label: 'All' }, ...PHRASE_GROUPS.map((g) => ({ key: g.id, label: g.title }))]}
        value={group}
        onChange={setGroup}
      />
      <Button
        tone="ghost"
        label={hideDa ? 'Show the Danish' : 'Test yourself: hide the Danish'}
        onPress={() => setHideDa((v) => !v)}
      />
      {groups.map((g) => (
        <Card key={g.id}>
          <Txt variant="heading">{g.title}</Txt>
          <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
            {g.use}
          </Txt>
          <View style={{ gap: t.space(2.5), marginTop: t.space(2.5) }}>
            {g.phrases.map((p) => (hideDa ? <HiddenPhrase key={p.da} da={p.da} en={p.en} /> : <Line key={p.da} da={p.da} en={p.en} bold />))}
          </View>
        </Card>
      ))}
    </View>
  );
}

/** English first; the Danish appears on a tap (say it before you look). */
function HiddenPhrase({ da, en }: { da: string; en: string }) {
  const t = useTheme();
  const [shown, setShown] = useState(false);
  return shown ? (
    <Line da={da} en={en} bold />
  ) : (
    <Pressable onPress={() => setShown(true)} accessibilityRole="button" style={[s.row, { gap: t.space(2) }]}>
      <Txt variant="body" style={{ flex: 1, lineHeight: 22 }}>
        {en}
      </Txt>
      <Ionicons name="eye-outline" size={18} color={t.c.accent} />
    </Pressable>
  );
}

/* ── Listen ───────────────────────────────────────────────────────── */

function ListenPane() {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(3) }}>
      <Txt variant="title">How Danish really sounds</Txt>
      <Intro>
        Spoken Danish swallows letters. If you expect the written word you will miss it. These are the words the
        examiner says in almost every question.
      </Intro>
      <Card>
        <View style={{ gap: t.space(3) }}>
          {REDUCTIONS.map((r) => (
            <View key={r.written} style={{ gap: 2 }}>
              <View style={[s.row, { gap: t.space(2), flexWrap: 'wrap' }]}>
                <Txt variant="heading">{r.written}</Txt>
                <Txt variant="body" color={t.c.accent} style={{ fontWeight: '600' }}>
                  ≈ “{r.sounds}”
                </Txt>
              </View>
              <Txt variant="label" color={t.c.textMuted}>
                {r.en}
              </Txt>
              {r.example ? (
                <View style={{ marginTop: t.space(1) }}>
                  <Line da={r.example} />
                </View>
              ) : null}
            </View>
          ))}
        </View>
      </Card>

      <Txt variant="title" style={{ marginTop: t.space(3) }}>
        What the examiner says
      </Txt>
      <Intro>Listen, say what it means (in English is fine), then reveal. Then answer it out loud in Danish.</Intro>
      <ListenToggle />
      {EXAMINER_LINES.map((l) => (
        <Card key={l.da}>
          <HeardLine da={l.da} en={l.en} />
        </Card>
      ))}
    </View>
  );
}

function HeardLine({ da, en }: { da: string; en: string }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <HeardQuestion q={da} />
      <Toggle open={open} onPress={() => setOpen((v) => !v)} show="What it means" hide="Hide the meaning" />
      {open ? (
        <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1) }}>
          {en}
        </Txt>
      ) : null}
    </View>
  );
}

/* ── Words ────────────────────────────────────────────────────────── */

function WordsPane() {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(3) }}>
      <Intro>
        The words that carry most answers. For each verb, say all its forms out loud: the past tense is where spoken
        answers usually slip.
      </Intro>
      {WORD_GROUPS.map((g) => (
        <Card key={g.id}>
          <Txt variant="heading">{g.title}</Txt>
          <Txt variant="label" color={t.c.textMuted} style={{ marginTop: 2 }}>
            {g.hint}
          </Txt>
          <View style={{ gap: t.space(2), marginTop: t.space(2.5) }}>
            {g.items.map((w) => (
              <View key={w.da} style={[s.row, { gap: t.space(2) }]}>
                <View style={{ flex: 1 }}>
                  <Txt variant="body" style={{ fontWeight: '600' }}>
                    {w.da}
                    <Txt variant="body" color={t.c.textMuted} style={{ fontWeight: '400' }}>
                      {'  '}
                      {w.en}
                    </Txt>
                  </Txt>
                  {w.forms ? (
                    <Txt variant="label" color={t.c.accent}>
                      {w.forms}
                    </Txt>
                  ) : null}
                </View>
                <SpeakButton text={spokenWord(w, g.id)} label={w.da} size="sm" />
              </View>
            ))}
          </View>
        </Card>
      ))}
    </View>
  );
}

/* ── Drill ────────────────────────────────────────────────────────── */

type DrillMode = 'say' | 'answer' | 'fix';

interface DrillCard {
  key: string;
  /** What the learner sees (or hears, for a question). */
  prompt: string;
  promptEn?: string;
  heard?: boolean;
  answer: string;
  /** A second answer (the "no" of a short answer). */
  answer2?: string;
  answerEn?: string;
  tag: string;
}

function shuffle<T>(xs: T[]): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function drillCards(mode: DrillMode, group: string): DrillCard[] {
  if (mode === 'say')
    return PHRASE_GROUPS.filter((g) => group === 'all' || g.id === group).flatMap((g) =>
      g.phrases.map((p) => ({ key: `${g.id}:${p.da}`, prompt: p.en, answer: p.da, tag: g.title })),
    );
  if (mode === 'answer')
    return [
      ...SHORT_ANSWERS.map((x) => ({
        key: `short:${x.q}`,
        prompt: x.q,
        heard: true,
        answer: x.yes,
        answer2: x.no,
        answerEn: 'Echo the verb, then add fordi …',
        tag: 'Short answer',
      })),
      ...QUESTION_TYPES.map((q) => ({
        key: `q:${q.id}`,
        prompt: q.example.q,
        promptEn: q.example.qEn,
        heard: true,
        answer: q.example.a,
        answerEn: `Start: ${q.echo.to}`,
        tag: q.title,
      })),
    ];
  return ORDER_FIXES.map((f) => ({ key: `fix:${f.wrong}`, prompt: f.wrong, answer: f.right, answerEn: f.rule, tag: 'Fix the word order' }));
}

const DRILL_MODES: { key: DrillMode; label: string; note: string }[] = [
  { key: 'say', label: 'Say it in Danish', note: 'Read the English, say the Danish phrase out loud, then check.' },
  {
    key: 'answer',
    label: 'Answer what you hear',
    note: 'Play the question, answer it out loud with the four steps (Svar · Fordi · Fx · Derfor), then compare.',
  },
  { key: 'fix', label: 'Fix the word order', note: 'Each sentence has one word-order mistake. Say it correctly, then check.' },
];

function DrillPane() {
  const t = useTheme();
  const [mode, setMode] = useState<DrillMode>('say');
  const [group, setGroup] = useState('all');
  const [round, setRound] = useState(0);
  const deck = useMemo(() => shuffle(drillCards(mode, group)), [mode, group, round]);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const card = deck[Math.min(i, deck.length - 1)];
  const note = DRILL_MODES.find((m) => m.key === mode)!.note;

  const reset = () => {
    setI(0);
    setShown(false);
  };
  const next = () => {
    setShown(false);
    if (i + 1 >= deck.length) {
      setRound((r) => r + 1);
      setI(0);
    } else setI(i + 1);
  };

  return (
    <View style={{ gap: t.space(3) }}>
      <Chips
        options={DRILL_MODES}
        value={mode}
        onChange={(m) => {
          setMode(m);
          reset();
        }}
      />
      <Intro>{note}</Intro>
      {mode === 'say' ? (
        <Chips
          options={[{ key: 'all', label: 'All phrases' }, ...PHRASE_GROUPS.map((g) => ({ key: g.id, label: g.title }))]}
          value={group}
          onChange={(g) => {
            setGroup(g);
            reset();
          }}
        />
      ) : null}
      {mode === 'answer' ? <ListenToggle /> : null}
      {card ? (
        <Card>
          <View style={s.rowBetween}>
            {/* A heard question's type is what the learner has to catch: named only after Check. */}
            <Label color={t.c.accent}>{card.heard && !shown ? 'What kind of question is it?' : card.tag}</Label>
            <Txt variant="label" color={t.c.textFaint}>
              {i + 1} / {deck.length}
            </Txt>
          </View>
          <View style={{ marginTop: t.space(3), minHeight: 56 }}>
            {card.heard ? (
              <HeardQuestion key={card.key} q={card.prompt} />
            ) : (
              <Txt variant="title">{card.prompt}</Txt>
            )}
          </View>
          {shown ? (
            <View style={{ marginTop: t.space(3), paddingTop: t.space(3), borderTopWidth: 1, borderTopColor: t.c.border, gap: t.space(1.5) }}>
              {card.promptEn ? (
                <Txt variant="label" color={t.c.textMuted}>
                  {card.promptEn}
                </Txt>
              ) : null}
              <Line da={card.answer} en={card.answer2 ? undefined : card.answerEn} bold />
              {card.answer2 ? <Line da={card.answer2} en={card.answerEn} bold /> : null}
            </View>
          ) : null}
          <View style={[s.row, { gap: t.space(2), marginTop: t.space(3) }]}>
            {shown ? null : <Button label="Check" onPress={() => setShown(true)} style={{ flex: 1 }} />}
            <Button tone={shown ? 'primary' : 'ghost'} label="Next" onPress={next} style={{ flex: 1 }} />
          </View>
        </Card>
      ) : null}
    </View>
  );
}

/* ── Exam day ─────────────────────────────────────────────────────── */

function ExamDayPane() {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(3) }}>
      <Card tone="accent">
        <View style={s.rowBetween}>
          <Txt variant="heading">The {MUST_HAVE.length} phrases to have ready</Txt>
          <SpeakButton text={MUST_HAVE_TEXT} label="all the phrases" size="sm" />
        </View>
        <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
          Say the list out loud twice on the morning of the exam.
        </Txt>
        <View style={{ gap: t.space(2), marginTop: t.space(2.5) }}>
          {MUST_HAVE.map((m) => (
            <Line key={m.da} da={m.da} en={m.en} bold />
          ))}
        </View>
      </Card>
      {EXAM_TIPS.map((tip) => (
        <Card key={tip.title}>
          <Txt variant="heading">{tip.title}</Txt>
          <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 22 }}>
            {tip.body}
          </Txt>
        </Card>
      ))}
    </View>
  );
}
