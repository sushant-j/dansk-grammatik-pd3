import Ionicons from '@expo/vector-icons/Ionicons';
import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Linking, Pressable, View } from 'react-native';
import {
  FOLLOW_UP_KINDS,
  exampleShares,
  monologueSeconds,
  monologueWords,
  ordnetUrl,
  type ExampleTalk,
  type FollowUp,
  type Note,
  type MonologueSection,
  type SpeakingTopic,
} from '../../src/content/speaking/topic';
import { CRITERIA_GROUPS, CRITERIA_SOURCES, type Criterion } from '../../src/content/speaking/criteria';
import { useListening } from '../../src/speaking/listening';
import { usePrivateSpeaking } from '../../src/speaking/store';
import { Screen } from '../../src/ui/Screen';
import { Segmented } from '../../src/ui/Segmented';
import { Button, Card, Label, Txt, s } from '../../src/ui/primitives';
import { useTheme } from '../../src/ui/theme';
import { SELECTION_PLAYS, SayBlock, SelectionPlayer } from '../../src/ui/speaking/SelectionPlayer';
import { SpeakButton } from '../../src/ui/vocab/SpeakButton';
import { isNatural, loadVoices, pickDanishVoice, useVoicePref } from '../../src/ui/vocab/danishVoice';

type Pane = 'talk' | 'notes' | 'questions' | 'words' | 'read' | 'scoring' | 'example';

const PANES: { key: Pane; label: string }[] = [
  { key: 'talk', label: 'Talk' },
  { key: 'notes', label: 'Notes' },
  { key: 'questions', label: 'Q&A' },
  { key: 'words', label: 'Words' },
  { key: 'read', label: 'Read' },
  { key: 'scoring', label: 'Scoring' },
];

const EXAMPLE_PANE: { key: Pane; label: string } = { key: 'example', label: 'Example' };

/**
 * Speaking practice: the learner's own PD3 Delprøve 1 topic, loaded from
 * owner-only storage (src/speaking/store.ts). The monologue
 * with a 2-minute timer, the one-sheet notes, likely follow-up questions with
 * hidden model answers, a word bank and a reading pack for background.
 */
export default function SpeakingScreen() {
  const t = useTheme();
  const [pane, setPane] = useState<Pane>('talk');
  const { topic, state, retry } = usePrivateSpeaking();

  if (!topic) {
    return (
      <Screen contentContainerStyle={{ padding: t.space(4), gap: t.space(3) }}>
        {state === 'loading' ? (
          <ActivityIndicator color={t.c.textMuted} style={{ marginTop: t.space(8) }} />
        ) : (
          <Card tone={state === 'offline' ? 'warning' : 'sunken'}>
            <Label>{state === 'offline' ? 'Couldn’t load your topic' : 'No speaking topic yet'}</Label>
            <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1.5), lineHeight: 22 }}>
              {state === 'offline'
                ? 'Check your connection and try again.'
                : state === 'signedOut'
                  ? 'Sign in to see your prepared Delprøve 1 topic.'
                  : 'Your prepared Delprøve 1 topic (monologue, notes, follow-up questions and reading) appears here once it has been added to your account.'}
            </Txt>
            {state === 'offline' ? <Button label="Try again" tone="ghost" onPress={retry} style={{ marginTop: t.space(3) }} /> : null}
          </Card>
        )}
      </Screen>
    );
  }

  return (
    <Screen contentContainerStyle={{ padding: t.space(4), paddingBottom: t.space(12), gap: t.space(4) }}>
      <View>
        <Label color={t.c.accent}>PD3 mundtlig · Delprøve 1 · {topic.version}</Label>
        <Txt variant="display" style={{ fontSize: 26, lineHeight: 32, marginTop: t.space(1) }}>
          {topic.title}
        </Txt>
        <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1.5), lineHeight: 22 }}>
          About 2 minutes on your own, then about 2½ minutes of follow-up questions. You may bring one sheet of
          notes.
        </Txt>
      </View>

      <Segmented options={topic.examples?.length ? [...PANES, EXAMPLE_PANE] : PANES} value={pane} onChange={setPane} compact />

      <SelectionPlayer timings={topic.audioTimings}>
        {pane === 'talk' ? <TalkPane topic={topic} /> : null}
        {pane === 'notes' ? <NotesPane topic={topic} /> : null}
        {pane === 'questions' ? <QuestionsPane topic={topic} /> : null}
        {pane === 'words' ? <WordsPane topic={topic} /> : null}
        {pane === 'read' ? <ReadPane topic={topic} /> : null}
        {pane === 'scoring' ? <ScoringPane /> : null}
        {pane === 'example' && topic.examples?.length ? <ExamplePane examples={topic.examples} /> : null}
      </SelectionPlayer>
    </Screen>
  );
}

/* ── Talk: timer + the monologue ──────────────────────────────────── */

function TalkPane({ topic }: { topic: SpeakingTopic }) {
  const t = useTheme();
  const full = topic.monologue.map((m) => m.da).join(' ');
  return (
    <View style={{ gap: t.space(3) }}>
      <Timer />
      <VoiceHint />
      {SELECTION_PLAYS ? (
        <Txt variant="label" color={t.c.textMuted} style={{ paddingHorizontal: t.space(1), lineHeight: 19 }}>
          Select a word, phrase or sentence to hear just that part, slower or on repeat.
        </Txt>
      ) : null}
      <View style={[s.rowBetween, { paddingHorizontal: t.space(1) }]}>
        <Txt variant="label" color={t.c.textMuted}>
          {monologueWords(topic)} words · planned {fmt(monologueSeconds(topic))}
        </Txt>
        <View style={[s.row, { gap: t.space(1.5) }]}>
          <Txt variant="label" color={t.c.textMuted}>
            Hear it all
          </Txt>
          <SpeakButton text={full} label="the whole monologue" size="sm" />
        </View>
      </View>
      {topic.monologue.map((m) => (
        <SectionCard key={m.heading} section={m} />
      ))}
    </View>
  );
}

function SectionCard({ section }: { section: MonologueSection }) {
  const t = useTheme();
  const [en, setEn] = useState(false);
  return (
    <Card>
      <View style={[s.rowBetween, { gap: t.space(2) }]}>
        <Label color={t.c.accent}>{section.heading}</Label>
        <View style={[s.row, { gap: t.space(2) }]}>
          <Txt variant="label" color={t.c.textFaint}>
            ≈ {section.seconds} s
          </Txt>
          <SpeakButton text={section.da} label={section.heading} size="sm" />
        </View>
      </View>
      <SayBlock text={section.da} style={{ marginTop: t.space(2) }}>
        <Txt variant="body" style={{ lineHeight: 24 }}>
          {section.da}
        </Txt>
      </SayBlock>
      <Pressable onPress={() => setEn((v) => !v)} accessibilityRole="button" style={{ marginTop: t.space(2) }}>
        <Txt variant="label" color={t.c.accent}>
          {en ? 'Hide English' : 'Show English'}
        </Txt>
      </Pressable>
      {en ? (
        <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1.5), fontSize: 15, lineHeight: 21 }}>
          {section.en}
        </Txt>
      ) : null}
    </Card>
  );
}

/** Points to the voice setting when the device would read with a robotic voice. */
function VoiceHint() {
  const t = useTheme();
  const router = useRouter();
  const voiceId = useVoicePref((st) => st.voiceId);
  const [natural, setNatural] = useState(true);
  useEffect(() => {
    let live = true;
    void loadVoices().then((vs) => live && setNatural(isNatural(pickDanishVoice(vs, voiceId))));
    return () => {
      live = false;
    };
  }, [voiceId]);
  if (natural) return null;
  return (
    <Pressable onPress={() => router.push('/settings' as never)} accessibilityRole="link">
      <Txt variant="label" color={t.c.accent} style={{ paddingHorizontal: t.space(1), lineHeight: 19 }}>
        Read-aloud sounds robotic? Choose a better Danish voice in Settings ›
      </Txt>
    </Pressable>
  );
}

function fmt(sec: number) {
  const m = Math.floor(sec / 60);
  const r = Math.floor(sec % 60);
  return `${m}:${String(r).padStart(2, '0')}`;
}

/** A stopwatch for rehearsing: green between 1:45 and 2:15, amber after. */
function Timer() {
  const t = useTheme();
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const startedAt = useRef(0);

  useEffect(() => {
    if (!running) return;
    startedAt.current = Date.now() - elapsed * 1000;
    const id = setInterval(() => setElapsed((Date.now() - startedAt.current) / 1000), 250);
    return () => clearInterval(id);
    // Only (re)start the clock when running flips; `elapsed` is the resume point.
  }, [running]);

  const inWindow = elapsed >= 105 && elapsed <= 135;
  const over = elapsed > 135;
  const color = over ? t.c.warning : inWindow ? t.c.success : t.c.text;
  const status = over
    ? 'Over time: in the exam you would be stopped'
    : inWindow
      ? 'Right length: finish now'
      : elapsed > 0
        ? 'Aim for 1:45–2:15'
        : 'Practise out loud from your notes, then time yourself';

  return (
    <Card tone="sunken">
      <View style={[s.rowBetween, { gap: t.space(3) }]}>
        <View style={{ flex: 1 }}>
          <Txt variant="display" color={color} style={{ fontSize: 40, lineHeight: 46, fontVariant: ['tabular-nums'] }}>
            {fmt(elapsed)}
          </Txt>
          <Txt variant="label" color={t.c.textMuted}>
            {status}
          </Txt>
        </View>
        <View style={{ gap: t.space(2), minWidth: 110 }}>
          <Button label={running ? 'Stop' : elapsed > 0 ? 'Resume' : 'Start'} onPress={() => setRunning((r) => !r)} />
          {elapsed > 0 && !running ? <Button label="Reset" tone="ghost" onPress={() => setElapsed(0)} /> : null}
        </View>
      </View>
    </Card>
  );
}

/* ── Notes: the one sheet ─────────────────────────────────────────── */

function NotesPane({ topic }: { topic: SpeakingTopic }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(3) }}>
      <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
        This is what your one sheet should look like: key words and connectors only. Reading full sentences aloud is
        marked down, so practise speaking from this, not from the full text.
      </Txt>
      <Txt variant="label" color={t.c.textMuted} style={{ lineHeight: 19 }}>
        P = pointe · ↳ = example or reason · ⇒ = result (Derfor / På den måde) · “…” = the words that start the
        paragraph
      </Txt>
      <Card>
        <View style={[s.rowBetween, { gap: t.space(2), alignItems: 'flex-start' }]}>
          <Txt variant="heading" style={{ flex: 1, textTransform: 'uppercase', fontSize: 15, lineHeight: 21 }}>
            {topic.title}
          </Txt>
          <Txt variant="label" color={t.c.accent} style={{ fontWeight: '700' }}>
            ⏱ 2 min
          </Txt>
        </View>
        {topic.monologue.map((m) => (
          <View key={m.heading} style={{ marginTop: t.space(3.5) }}>
            <Label color={t.c.accent}>{m.heading}</Label>
            {m.notes.map((n) => (
              <NoteLine key={n} text={n} />
            ))}
          </View>
        ))}
      </Card>
    </View>
  );
}

/** One line of the notes sheet: symbol lines indent like an outline; a quoted opener stands out. */
function NoteLine({ text }: { text: string }) {
  const t = useTheme();
  const opener = /^[“"]/.test(text);
  const sub = /^[↳⇒]/.test(text);
  return (
    <Txt
      variant="body"
      color={opener ? t.c.accent : t.c.text}
      style={{
        marginTop: t.space(1),
        lineHeight: 22,
        paddingLeft: sub ? t.space(4) : 0,
        fontStyle: opener ? 'italic' : 'normal',
        fontWeight: /^⇒/.test(text) ? '600' : 'normal',
      }}
    >
      {/^(P\s|[↳⇒?“"])/.test(text) ? text : `• ${text}`}
    </Txt>
  );
}

/* ── Q&A: follow-up questions ─────────────────────────────────────── */

function QuestionsPane({ topic }: { topic: SpeakingTopic }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(4) }}>
      <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
        The examiner builds questions on what you said. Answer each one out loud first, then tap to compare with the
        model answer. Always give a reason: “… fordi …”.
      </Txt>
      <ListenToggle />
      {FOLLOW_UP_KINDS.map((kind) => {
        const k = topic.kinds[kind];
        return (
          <View key={kind} style={{ gap: t.space(2) }}>
            <View style={{ paddingHorizontal: t.space(1) }}>
              <Txt variant="heading">
                {k.title} · <Txt variant="heading" color={t.c.accent}>{k.danish}</Txt>
              </Txt>
              <Txt variant="label" color={t.c.textMuted} style={{ marginTop: 2 }}>
                {k.hint}
              </Txt>
            </View>
            {topic.followUps
              .filter((f) => f.kind === kind)
              .map((f) => (
                <QuestionCard key={f.q} item={f} />
              ))}
          </View>
        );
      })}
      <Card tone="accent">
        <Label color={t.c.accent}>If you get stuck</Label>
        {topic.rescue.map((r) => (
          <View key={r.da} style={{ marginTop: t.space(2) }}>
            <Txt variant="body" style={{ fontWeight: '600' }}>
              {r.da}
            </Txt>
            <Txt variant="label" color={t.c.textMuted}>
              {r.en}
            </Txt>
          </View>
        ))}
      </Card>
    </View>
  );
}

function QuestionCard({ item }: { item: FollowUp }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <Card>
      <HeardQuestion q={item.q} />
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={[s.row, { gap: 4, marginTop: t.space(2) }]}
      >
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={t.c.accent} />
        <Txt variant="label" color={t.c.accent}>
          {open ? 'Hide model answer' : 'Show model answer'}
        </Txt>
      </Pressable>
      {open ? (
        <View style={{ marginTop: t.space(2), gap: t.space(1.5) }}>
          <View style={[s.row, { gap: t.space(2), alignItems: 'flex-start' }]}>
            <SayBlock text={item.a} style={{ flex: 1 }}>
              <Txt variant="body" style={{ lineHeight: 23 }}>
                {item.a}
              </Txt>
            </SayBlock>
            <SpeakButton text={item.a} label="the model answer" size="sm" />
          </View>
          <Txt variant="label" color={t.c.textMuted} style={{ lineHeight: 19 }}>
            {item.en}
          </Txt>
        </View>
      ) : null}
    </Card>
  );
}

/* ── Listening first: hear the question before reading it ─────────── */

/** On/off for listening practice: question text hidden until revealed. */
function ListenToggle() {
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
function HeardQuestion({ q }: { q: string }) {
  const t = useTheme();
  const listenFirst = useListening((st) => st.listenFirst);
  const [revealed, setRevealed] = useState(false);
  const hidden = listenFirst && !revealed;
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
      {listenFirst ? (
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

/* ── Words ────────────────────────────────────────────────────────── */

function WordsPane({ topic }: { topic: SpeakingTopic }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(3) }}>
      <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
        “ordnet ↗” opens Den Danske Ordbog, where most words have a recording by a native speaker: the best way to
        hear stød and vowel length.
      </Txt>
      {topic.words.map((g) => (
        <Card key={g.title}>
          <Label color={t.c.accent}>{g.title}</Label>
          {g.items.map((w) => (
            <View key={w.da} style={[s.row, { gap: t.space(2), marginTop: t.space(2) }]}>
              <View style={{ width: 28 }}>
                {w.gender ? (
                  <Txt variant="label" color={w.gender === 'en' ? t.c.accent : t.c.success} style={{ fontWeight: '700' }}>
                    {w.gender}
                  </Txt>
                ) : null}
              </View>
              <View style={{ flex: 1 }}>
                <Txt variant="body" style={{ fontWeight: '600' }}>
                  {w.da}
                </Txt>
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
      ))}
    </View>
  );
}

/* ── Read: sources for background ─────────────────────────────────── */

function ReadPane({ topic }: { topic: SpeakingTopic }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(3) }}>
      <Card tone="sunken">
        <Label>Facts used in your monologue</Label>
        {topic.factChecks.map((f) => (
          <Pressable key={f.claim} onPress={() => Linking.openURL(f.url)} accessibilityRole="link" style={{ marginTop: t.space(1.5) }}>
            <Txt variant="body" style={{ fontSize: 15, lineHeight: 21 }}>
              {f.claim} <Txt variant="label" color={t.c.accent}>↗ {f.source}</Txt>
            </Txt>
          </Pressable>
        ))}
      </Card>
      <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
        Read these for background. The Danish summaries are written in easy Danish; the facts are as each source states
        them. Sources marked “paywall” show only their introduction for free.
      </Txt>
      {topic.reading.map((r) => (
        <Card key={r.url}>
          <View style={[s.row, { gap: t.space(2), flexWrap: 'wrap' }]}>
            <Label color={t.c.accent}>{r.outlet}</Label>
            <Txt variant="label" color={t.c.textFaint}>
              {r.date}
            </Txt>
            {r.paywall ? (
              <View style={{ backgroundColor: t.c.warningSoft, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 1 }}>
                <Txt variant="label" color={t.c.warning} style={{ fontSize: 12, fontWeight: '600' }}>
                  paywall
                </Txt>
              </View>
            ) : null}
          </View>
          <Pressable onPress={() => Linking.openURL(r.url)} accessibilityRole="link" style={{ marginTop: t.space(1) }}>
            <Txt variant="heading" color={t.c.accent}>
              {r.title} ↗
            </Txt>
          </Pressable>
          <Txt variant="body" style={{ marginTop: t.space(1.5), lineHeight: 22 }}>
            {r.summaryDa}
          </Txt>
          <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1), lineHeight: 19 }}>
            {r.summaryEn}
          </Txt>
          <View style={{ marginTop: t.space(2), gap: 2 }}>
            {r.facts.map((f) => (
              <Txt key={f} variant="label" color={t.c.text} style={{ lineHeight: 19 }}>
                · {f}
              </Txt>
            ))}
          </View>
        </Card>
      ))}
    </View>
  );
}

/* ── Scoring: the official criteria, quoted, with English ────────── */

function ScoringPane() {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(3) }}>
      <Txt variant="body" color={t.c.textMuted} style={{ lineHeight: 22 }}>
        How the examiner and censor grade Delprøve 1, quoted from SIRI’s public pages and guides. Each quote has an
        English translation and what it means for your talk. The oral grade counts double in your final average.
      </Txt>
      {CRITERIA_GROUPS.map((g) => (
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
          <Pressable key={x.key} onPress={() => Linking.openURL(x.url)} accessibilityRole="link" style={{ marginTop: t.space(1.5) }}>
            <Txt variant="body" color={t.c.accent} style={{ fontSize: 15, lineHeight: 21 }}>
              {x.title} ↗
            </Txt>
            <Txt variant="label" color={t.c.textMuted}>
              {x.publisher} · {x.date}
            </Txt>
          </Pressable>
        ))}
        <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(2), lineHeight: 19 }}>
          SIRI’s full grading guide (bedømmelsesvejledningen) is on its assessor-training site, which needs a teacher
          login, so it isn’t quoted here.
        </Txt>
      </Card>
    </View>
  );
}

function CriterionRow({ item: c }: { item: Criterion }) {
  const t = useTheme();
  return (
    <View style={{ marginTop: t.space(3), paddingTop: t.space(3), borderTopWidth: 1, borderTopColor: t.c.border, gap: t.space(1) }}>
      <View style={[s.row, { gap: t.space(2), alignItems: 'flex-start' }]}>
        <Txt variant="body" style={{ flex: 1, fontWeight: '600', lineHeight: 22 }}>
          “{c.da}”
        </Txt>
        <SpeakButton text={c.da} label="the criterion" size="sm" />
      </View>
      <Txt variant="body" color={t.c.textMuted} style={{ fontSize: 15, lineHeight: 21 }}>
        {c.en}
      </Txt>
      <View style={{ marginTop: t.space(1), backgroundColor: t.c.surfaceSunken, borderRadius: t.radius.md, padding: t.space(2.5) }}>
        <Label>In practice</Label>
        <Txt variant="body" style={{ marginTop: 2, fontSize: 15, lineHeight: 21 }}>
          {c.tip}
        </Txt>
      </View>
    </View>
  );
}

/* ── Example: other talks (this topic or another), analysed ────────── */

function ExamplePane({ examples }: { examples: ExampleTalk[] }) {
  const t = useTheme();
  return (
    <View style={{ gap: t.space(5) }}>
      {examples.map((e) => (
        <ExampleView key={e.id} example={e} />
      ))}
    </View>
  );
}

function ExampleView({ example: e }: { example: ExampleTalk }) {
  const t = useTheme();
  const shares = exampleShares(e);
  const total = shares.reduce((n, x) => n + x.words, 0);
  return (
    <View style={{ gap: t.space(3) }}>
      <Card tone="accent">
        <Label color={t.c.accent}>Graded {e.grade}</Label>
        <Txt variant="title" style={{ marginTop: t.space(1) }}>
          {e.title}
        </Txt>
        <Txt variant="label" color={t.c.textMuted} style={{ marginTop: t.space(1) }}>
          {total} words · about {fmt((total / 135) * 60)} at exam pace
        </Txt>
        <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(2), fontSize: 15, lineHeight: 21 }}>
          {e.caveat}
        </Txt>
      </Card>

      <Txt variant="heading" style={{ paddingHorizontal: t.space(1), marginTop: t.space(2) }}>
        The talk, section by section
      </Txt>
      {e.sections.map((sec, i) => (
        <ExampleSection key={sec.heading} section={sec} words={shares[i].words} share={shares[i].share} />
      ))}

      <NoteGroup title="What works" notes={e.strengths} tone="success" />
      <NoteGroup title="What could be better" notes={e.improve} tone="warning" />
      <NoteGroup title="Fact check" notes={e.factChecks} tone="sunken" />
      <NoteGroup title="Ideas for your own topic" notes={e.forYou} tone="accent" />

      <Txt variant="heading" style={{ paddingHorizontal: t.space(1), marginTop: t.space(2) }}>
        Prepared questions and follow-ups
      </Txt>
      <Txt variant="label" color={t.c.textMuted} style={{ paddingHorizontal: t.space(1), lineHeight: 19 }}>
        Each answer follows opinion → reason → example. Answer aloud first, then compare.
      </Txt>
      <ListenToggle />
      {e.followUps.map((f) => (
        <Card key={f.q}>
          <QA q={f.q} a={f.a} en={f.en} />
          {f.followUp ? (
            <View style={{ marginTop: t.space(3), paddingLeft: t.space(3), borderLeftWidth: 2, borderLeftColor: t.c.border }}>
              <Label>Follow-up</Label>
              <QA q={f.followUp.q} a={f.followUp.a} en={f.followUp.en} />
            </View>
          ) : null}
          {f.comment ? (
            <Txt variant="label" color={t.c.accent} style={{ marginTop: t.space(2.5), lineHeight: 19 }}>
              {f.comment}
            </Txt>
          ) : null}
        </Card>
      ))}

      {e.words.length ? (
        <Card>
          <Label color={t.c.accent}>Useful words and phrases from this talk</Label>
          {e.words.map((w) => (
            <View key={w.da} style={[s.row, { gap: t.space(2), marginTop: t.space(2) }]}>
              <View style={{ flex: 1 }}>
                <Txt variant="body" style={{ fontWeight: '600' }}>
                  {w.da}
                </Txt>
                <Txt variant="label" color={t.c.textMuted}>
                  {w.en}
                </Txt>
              </View>
              <Pressable onPress={() => Linking.openURL(ordnetUrl(w))} accessibilityRole="link" hitSlop={6}>
                <Txt variant="label" color={t.c.accent} style={{ fontWeight: '600' }}>
                  ordnet ↗
                </Txt>
              </Pressable>
              <SpeakButton text={w.da} size="sm" />
            </View>
          ))}
        </Card>
      ) : null}
    </View>
  );
}

function ExampleSection({
  section,
  words,
  share,
}: {
  section: ExampleTalk['sections'][number];
  words: number;
  share: number;
}) {
  const t = useTheme();
  const [en, setEn] = useState(false);
  return (
    <Card>
      <View style={[s.rowBetween, { gap: t.space(2) }]}>
        <Label color={t.c.accent}>{section.heading}</Label>
        <View style={[s.row, { gap: t.space(2) }]}>
          <Txt variant="label" color={t.c.textFaint}>
            {words} words · {Math.round(share * 100)}%
          </Txt>
          <SpeakButton text={section.da} label={section.heading} size="sm" />
        </View>
      </View>
      <SayBlock text={section.da} style={{ marginTop: t.space(2) }}>
        <Txt variant="body" style={{ lineHeight: 24 }}>
          {section.da}
        </Txt>
      </SayBlock>
      <Pressable onPress={() => setEn((v) => !v)} accessibilityRole="button" style={{ marginTop: t.space(2) }}>
        <Txt variant="label" color={t.c.accent}>
          {en ? 'Hide English' : 'Show English'}
        </Txt>
      </Pressable>
      {en ? (
        <Txt variant="body" color={t.c.textMuted} style={{ marginTop: t.space(1.5), fontSize: 15, lineHeight: 21 }}>
          {section.en}
        </Txt>
      ) : null}
      <View style={{ marginTop: t.space(3), backgroundColor: t.c.surfaceSunken, borderRadius: t.radius.md, padding: t.space(3) }}>
        <Label>Analysis</Label>
        <Txt variant="body" style={{ marginTop: t.space(1), fontSize: 15, lineHeight: 21 }}>
          {section.comment}
        </Txt>
      </View>
    </Card>
  );
}

function NoteGroup({ title, notes, tone }: { title: string; notes: Note[]; tone: 'success' | 'warning' | 'sunken' | 'accent' }) {
  const t = useTheme();
  if (!notes.length) return null;
  return (
    <Card tone={tone}>
      <Label>{title}</Label>
      {notes.map((n) => (
        <View key={n.title} style={{ marginTop: t.space(2.5) }}>
          <Txt variant="body" style={{ fontWeight: '600' }}>
            {n.title}
          </Txt>
          <Txt variant="body" color={t.c.textMuted} style={{ fontSize: 15, lineHeight: 21, marginTop: 2 }}>
            {n.text}
          </Txt>
        </View>
      ))}
    </Card>
  );
}

/** A question and its hidden model answer (no card of its own). */
function QA({ q, a, en }: { q: string; a: string; en: string }) {
  const t = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <View style={{ marginTop: t.space(1) }}>
        <HeardQuestion q={q} />
      </View>
      <Pressable
        onPress={() => setOpen((v) => !v)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={[s.row, { gap: 4, marginTop: t.space(1.5) }]}
      >
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={t.c.accent} />
        <Txt variant="label" color={t.c.accent}>
          {open ? 'Hide answer' : 'Show answer'}
        </Txt>
      </Pressable>
      {open ? (
        <View style={{ marginTop: t.space(1.5), gap: t.space(1) }}>
          <View style={[s.row, { gap: t.space(2), alignItems: 'flex-start' }]}>
            <SayBlock text={a} style={{ flex: 1 }}>
              <Txt variant="body" style={{ lineHeight: 23 }}>
                {a}
              </Txt>
            </SayBlock>
            <SpeakButton text={a} label="the answer" size="sm" />
          </View>
          <Txt variant="label" color={t.c.textMuted} style={{ lineHeight: 19 }}>
            {en}
          </Txt>
        </View>
      ) : null}
    </View>
  );
}
