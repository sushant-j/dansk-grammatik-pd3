# Diary: Speaking crash course (third Speak-tab part)

This was the day before the learner's PD3 oral exam. They asked for a third part on the Speak tab, beside Delprøve 1 and Delprøve 2: a crash course in spoken and heard Danish for someone who hasn't spoken the language in a long time. They wanted the basics, but weighted heavily towards the phrases needed to answer, plus how to recognise the common question shapes and the answer shapes that go with them. The same release carries two small Delprøve 2 changes from the previous session that were never committed: the "Random exam day (any set)" button and the "Seen this sitting: can repeat" label. It also carries a change to the private Delprøve 1 talk, which was uploaded as data and has no code.

## Step 1: Content module and the Crash course part

**Author:** main

### Prompt Context

**Verbatim prompt:** "Now let's make a 3rd tab beside the Delprove 1 and 2. The main goal is to act as a crash course in speaking/listening for Danish. Since I haven't spoken Danish in a long time now, especially not in an exam, I want the basics as well as the exam oriented lesson on being able to form sentences while answering, weighted heavily towards the phrases I will need to use to answer. Also, a part about how to understand the most common question structures, and their corresponding answer structures. Add any other relevant bits one would need to speak confidently, and remember common words, etc."

**Interpretation:** "Tab" means a third choice on the Speak tab's Delprøve 1 / Delprøve 2 switch, not a new bottom tab. The centre of the work is a question → answer-opener method and a large phrase bank. Word order, listening and vocabulary support those.

**Inferred intent:** something usable the same day, to rebuild spoken fluency for an exam the next morning.

### What I did

I wrote `/src/content/speaking/crashCourse.ts`. It is public, generic content with types, a validator and `crashSpokenTexts()`. It contains:

- the four-step answer, Svar · Fordi · Fx · Derfor, with a model answer;
- nine word-order rules ("the sentence engine"), each with a formula, examples and a common mistake;
- short answers that echo the examiner's verb (det + verb + jeg), *gør* for other verbs, and *jo* for questions that contain *ikke*;
- 16 question types (12 general, three Delprøve 1 follow-up forms, one Delprøve 2 picture question). Each has what to listen for, what it wants, the "echo" that turns the question into your first words, openers, and an example question heard first with a model answer;
- 15 phrase groups (104 phrases);
- spoken reductions (hvad ≈ "va", det ≈ "de", ikke ≈ "ig-ge" …) and examiner lines;
- word groups: 30 core verbs with their forms, modal verbs, judging adjectives, society nouns, small words, time words and linkers;
- 20 word-order fixes;
- the must-have list and exam tips.

I added `/src/ui/speaking/crash/CrashCourse.tsx` with seven panes: Basics, Questions, Phrases, Listen, Words, Drill and Exam day. A wrapping chip row replaces `Segmented`, because seven labels don't fit one row on a phone. `SpeakPart` in `/src/speaking/d2Prefs.ts` gains `'crash'`, and `/app/(tabs)/speaking.tsx` branches to it. Questions are listening-first and reuse `HeardQuestion`, `ListenToggle` and `RevealAllFab`. The Drill pane has three modes: say a phrase in Danish from the English, answer a question you hear, and fix the word order.

### Why

A learner who is out of practice loses most time at the start of an answer. A fixed opener for each question shape, plus a four-step skeleton, gives them something to say at once. The examples use generic PD3 themes (work, health, education, media) so that nothing personal reaches the bundle.

### What worked

The content validated on the first run. The pane renders at desktop width and in a 390 px frame (scrollWidth 390, so no horizontal scroll). All seven panes rendered on the dev server with real sign-in, and the Drill check / next flow worked.

### What didn't work

The first version of the word-order drill used only the six engine "traps", which was too thin. I replaced it with a dedicated `ORDER_FIXES` list of 20 sentences.

### What I learned

`Segmented` gives each option `flex: 1` and never wraps, so seven compact labels would squeeze on a phone. A wrapping chip row is the better fit here.

### What was tricky

In "Answer what you hear", the card label named the question type ("Hvad betyder det: effects and consequences") before the learner had listened. That gave away the cue the drill trains. It now reads "What kind of question is it?" until Check.

### What warrants review

Native-speaker review of the Danish, especially the approximate pronunciations in `REDUCTIONS` (written in English-style spelling), and of the claim that asking the examiner to repeat a question costs little.

### Future work

Recording-and-playback in Drill (the D2 recorder could be reused), and spaced repetition for the phrases.

## Step 2: Play buttons say what they show

**Author:** main

### Prompt Context

**Verbatim prompt:** (none; this came from a review of the first version)

**Interpretation:** texts such as "ofte · tit", "er/har gået" and the joined yes / no answers would be read aloud with their separators.

**Inferred intent:** the listening course must not read "skråstreg" aloud.

### What I did

I added `spoken()`, which turns "/" and "·" into commas, plus `spokenWord()`, `ANSWER_MODEL_TEXT` and `MUST_HAVE_TEXT`. Every `SpeakButton` in the course now goes through them, and `crashSpokenTexts()` returns exactly what the buttons say, so recorded clips match by exact text. In the drill, short answers show yes and no as two lines. A test checks that no spoken text contains a separator, and that the privacy check runs on non-empty content.

### Why

Clips are looked up by exact text. If the list differs from the button text, the button silently falls back to the device voice.

### What worked

Tests pass, and the list covers 412 texts (about 13.8k characters).

### What didn't work

Nothing failed in this step.

### What I learned

Building the spoken-text list from the same helpers the UI uses is the only way to keep the two in step.

### What was tricky

Nothing beyond keeping the UI and the list on the same helpers.

### What warrants review

Any new `SpeakButton` added to the course must go through `spoken()`.

### Future work

None.

## Step 3: Azure clips for the crash course, recorded in parallel

**Author:** main

### Prompt Context

**Verbatim prompt:** "Yes, go ahead with the audio. Parallel as much as possible."

**Interpretation:** record neural clips for the course now, and as fast as the free tier allows.

**Inferred intent:** listen to real Danish voices before the exam instead of the basic device voice.

### What I did

`/scripts/speaking-audio.mjs` gained:

- a third set, "crash". Its clips go in `/public/audio/crash/` and its manifest with word timings in `/src/content/speaking/crash-audio.json`, bundled. The questions you hear (`crashHeardTexts()`) use `da-DK-JeppeNeural` and the rest use `da-DK-ChristelNeural`;
- `--only d1|d2|crash`;
- `--parallel N` (default 4), a worker pool in `syncClips`.

`/src/ui/vocab/clips.ts` gains the `ClipSource` `'crash'`. `CrashCourse` registers the static URLs on mount and passes the timings to `SelectionPlayer`.

### Why

The content is generic, so public static files are the least wiring: no signed URLs, no new Supabase row.

### What worked

All 412 clips were recorded (310 in the resumed run, 9,453 characters), 8.8 MB in total. `curl` of a clip on the dev server returned `200 audio/mpeg`. In the browser, the "Ja, det synes jeg." button fetched its own clip (`84f9ccb73c02a1af.mp3`). `dist/audio/crash/` holds 412 files after `npm run build:web`.

### What didn't work

At `--parallel 8` the run stopped after 102 clips:

```
Stopped after 102 clips; progress saved, run again to continue.
Azure TTS: Unable to contact server. StatusCode: 1006,
                    wss://northeurope.tts.speech.microsoft.com/tts/cognitiveservices/websocket/v1 Reason:
```

On the F0 tier, throttling can arrive as a websocket close (1006) rather than a 429. The throttle check now also matches `1006|unable to contact server`, so it waits 10 s and retries. The resumed run at `--parallel 4` finished without errors.

### What I learned

The partial-progress save in `syncClips` paid off: the rerun only recorded what was missing.

### What was tricky

`resolveJsonModule` infers tuple-less `number[][]` types for the timings, so the cast to `WordTiming[]` needs to go through `unknown`.

### What warrants review

8.8 MB of MP3 files are now in git. Whether the voices match the text by ear was checked for only one clip.

### Future work

If the course grows a lot, move the clips to storage instead of git.

## Step 4: Delprøve 1 talk edit (private data, no code)

**Author:** main

### Prompt Context

**Verbatim prompt:** "Also, from the current draft, let's remove this sentence: [one sentence of the private talk, omitted here] I am currently timing at just about 2 mins 3 seconds. I want to keep around 5-10 seconds in case nerves get me during the exam. Any other suggestions to improve here?" Later: "Also, can you double check the grammar in the draft: For example, should it be "trossamfunder" instead of "trossamfund"? Since there are multiple communities? Check other things like these as well." Then: "Let's keep the current draft for now, I'll practice with it first."

**Interpretation:** a data change to the owner-only topic, plus advice on timing and grammar.

**Inferred intent:** a slightly shorter talk with a safety margin, free of grammar errors.

### What I did

In `content-private/speaking/my-topic.json` (git-ignored), I removed the sentence, its notes line, and the clarify question that quoted it. I set the version to Draft 9. I re-recorded with `--only d1` (2 new clips, 6 stale removed) and ran `npm run speaking:upload`. I offered further trims for timing; the learner chose to keep Draft 9 for now.

### Why

The talk is personal, so it lives only in owner-only storage.

### What worked

The upload reported Draft 9 saved, with 2 clips uploaded. "trossamfund" is a correct plural: a neuter compound of *samfund*, with no plural ending.

### What didn't work

Nothing failed in this step.

### What I learned

The grammar check of the Q&A answers was only an automated pattern check (where *ikke* goes, wrong plurals). Only the talk itself was read in full.

### What was tricky

Keeping personal content out of this diary.

### What warrants review

None in the repo.

### Future work

A full read of the Q&A answers, if the learner wants one.

## Step 5: Updating one figure in the talk, with sources (private data, no code)

**Author:** main

### Prompt Context

**Verbatim prompt:** "Tell me a bit about this part: [one sentence of the private talk, omitted here] Any reading material or summarized notes?" Then: "Let's go ahead and update the draft, notes, and questions, etc."

**Interpretation:** explain the background to one number in the talk. Once the learner agreed, update the talk, the notes sheet, the Q&A, the words and the reading pack to match.

**Inferred intent:** to be able to defend every number the examiner might ask about.

### What I did

The talk's figure came from a 2016 encyclopedia number and was out of date. I checked newer sources: lex.dk (2021), a 2023 diocese guide, and 2024 parish-council election statistics. A web-fetch subagent read lex.dk's "sogn" and "menighedsråd" entries. In the owner-only topic (Draft 10) I:
- reworded the figure so it holds for any recent source;
- updated the notes line;
- added two follow-up questions with probes;
- added five words, two reading cards and an updated fact check.

I then recorded 15 new clips with `--only d1` and ran `npm run speaking:upload`.

### Why

The examiner can ask about any number. A figure that is true on every recent source is safer than a precise one that is out of date.

### What worked

The private-topic tests passed once the new clips existed. The upload reported Draft 10 saved, with 15 clips uploaded.

### What didn't work

Before recording, `src/content/speaking/private.test.ts` failed as expected: "has a recorded clip for every spoken text (else run npm run speaking:audio)". It passed after `node scripts/speaking-audio.mjs --only d1`.

### What I learned

Each fact check must cite a source that is in the reading pack (the validator enforces this), so a new fact needs its reading card first.

### What was tricky

The sources disagree because the count changes every year as parishes merge. The wording now avoids a precise number.

### What warrants review

None in the repo.

### Future work

None.

## Step 6: The talk as a mind-map, in the app

**Author:** main

### Prompt Context

**Verbatim prompt:** "Can you make me a visual mind-map with just a few keywords for each topic? I want something more graphic to help me remember all of this." Then: "Each paragraph in a few words, I meant For my main 2 min draft". Then: "Can you add it in the app itself, below the text?"

**Interpretation:** a mind-map of the Delprøve 1 talk: the topic in the middle and one branch per paragraph, each with a few key words. It was first made as a private page, then put in the Talk pane under the talk text.

**Inferred intent:** a picture to remember the order and content of the talk by, next to the text and audio.

### What I did

I added an optional `map` to `SpeakingTopic` in `/src/content/speaking/topic.ts`: a hub, plus one branch per monologue section, each with a name, opener, keywords, linking word and result. The validator checks that there is one branch per section, 1–5 keywords each, and no full sentences; two tests in `/src/content/speaking/topic.test.ts` cover this. The new `/src/ui/speaking/TalkMap.tsx` renders it:
- **Wide (600 px and up):** branches 1–3 above the dark topic band and 5 and 4 below it, each joined to the band by a coloured stem, so it reads clockwise.
- **Narrow:** the hub, then the branches down a spine.
- **Both:** a time bar from the sections' planned seconds, ending at 2:00.

The branch colours are the sentence-diagram field hues, which already work in both themes. The map's words live only in the owner-only topic, which was uploaded with `npm run speaking:upload`.

### Why

The talk is personal, so its keywords must not reach the bundle. The reading column is capped at 760 px (`/src/ui/Screen.tsx`), which is too narrow for a true circle of five cards, so a ring of 3 + hub + 2 keeps the clockwise reading without measuring card heights.

### What worked

In the browser on the dev server with the real topic, the wide layout showed all five branches, the stems and the time bar. In a 390 px frame the spine layout had a scrollWidth of 390, so no horizontal scroll.

### What didn't work

The spare-seconds segment at the end of the time bar was too narrow, so its label showed as "+…". It now has a minimum width and shows "+3 s" over "2:00".

### What I learned

A 3-over-2 ring around a full-width hub keeps the clockwise order without absolute positioning or SVG, which matters here because the app has no SVG library.

### What was tricky

Keeping the map in step with the talk. The validator ties the branch count to the number of monologue sections, so a changed talk with a stale map fails the private test.

### What warrants review

The map's look on a real phone (only a 390 px browser frame was checked), and dark mode (not checked).

### Future work

Tapping a branch could play that section's clip.
