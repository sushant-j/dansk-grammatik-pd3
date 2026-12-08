# Diary: Exam-day cheat sheet for Delprøve 2

On the morning of the learner's PD3 oral exam, the day's Delprøve 2 set became known. It was a repeat of an earlier sitting's set of three topics. The learner wanted a cheat sheet for practising those three topics, with the pictures and every question, inside the app's Delprøve 2 practice.

## Step 1: The Today pane

**Author:** main

### Prompt Context

**Verbatim prompt:** "It seems that topics for 8.12 are now known. Can you make a cheat sheet to help me practice those, with questions alomng with the topic images in the practice mode. Take the questions from this link: https://docs.google.com/document/u/0/d/1UDfzde6YpndGDhJAG3MfI_TdA72VFX5Y/mobilebasic The topic selection is in the image: [image of the schedule row: Frivilligt arbejde (2020 V - B), Kultur (2019 S - C), At søge læge (2023 V - A)]"

**Interpretation:** the day's set is the pack's existing `set-2024-12-03`. Show its three topics on one page: both pictures, every examiner question in order, and something quick to answer from.

**Inferred intent:** a last-hours revision sheet on the phone.

### What I did

A web-fetch subagent read the shared Google Doc, and its paraphrases matched the pack's questions for all three topics: 1A, 1B, each with its follow-up, and 2 with its follow-up. So I added no new questions.

I added two optional fields to `/src/content/speaking/delproeve2.ts`, both checked by the validator:
- `D2Set.examDay` marks a set as the learner's exam day;
- `D2Question.keys` holds 2–5 cheat-sheet key words.

`examDaySet()` is in `/src/speaking/d2Session.ts`. The new `/src/ui/speaking/d2/TodaySheet.tsx` shows, for each topic:
- Emne A/B/C today, and where the topic was first set;
- both pictures (`PictureCard`);
- Practise (free) and Exam simulation buttons;
- the questions in exam order, each with the examiner's voice, key-word chips and `ModelAnswer`.

`/src/ui/speaking/d2/SpeakingD2.tsx` puts a **Today** pane first, and opens it by default, whenever a set has `examDay`. In the owner-only pack I set `examDay: '2026-12-08'` on the set, wrote key words for its 18 questions, and uploaded it with `npm run speaking:upload`.

### Why

The pack already had the topics, pictures, model answers and audio. What was missing was one place to read all three topics quickly, with a short memory aid per question.

### What worked

On the dev server with real data, the Today pane opened first and all six pictures loaded. Practise (free) opened Simulate's free practice on the chosen topic. In a 390 px frame the six-tab bar fits, tight but readable, with a scrollWidth of 390.

### What didn't work

The first version of the new test imported `examDaySet` from the UI file, and vitest failed to parse React Native:

```
RollupError: Parse failure: Expected 'from', got 'typeOf'
At file: /node_modules/react-native/index.js:27:7
```

I moved `examDaySet` into `/src/speaking/d2Session.ts`, which has no React Native imports.

The first label read "Emne A · Vinter 2020 · Emne B", which is confusing. It now reads "Emne A today · first set Vinter 2020 · as Emne B".

### What I learned

Keep helpers that tests need out of `.tsx` files that import React Native; vitest here can't parse `react-native/index.js`.

### What was tricky

The pane state now starts as `null`, so the default (Today or Simulate) can depend on the pack once it has loaded.

### What warrants review

On a phone the six compact tabs are tight. After the exam, clear `examDay` (or let the pane stay) so Simulate is the default again.

### Future work

Hide the Today pane automatically once `examDay` has passed.

## Step 2: Full English translations

**Author:** main

### Prompt Context

**Verbatim prompt:** "Can you add the english translations for answers as well, in the cheat sheet for today?"

**Interpretation:** a full English translation of each model answer for today's three topics, not the one-line gist.

**Inferred intent:** to understand every sentence of the model answers while revising.

### What I did

I replaced `en` on the 18 questions of the three topics with the question in English, in quotes, followed by a sentence-by-sentence translation of the answer. I then uploaded the pack. This is a data-only change, shown wherever `ModelAnswer` is.

### Why

`ModelAnswer` already shows `en` under the answer, so no code change was needed.

### What worked

The private-pack tests passed, and the upload saved the pack.

### What didn't work

Nothing failed in this step.

### What I learned

Nothing new.

### What was tricky

Nothing in particular.

### What warrants review

The translations were written by hand and not checked by a native speaker.

### Future work

Full translations for the other topics, if wanted.

## Step 3: The real exam sheet, with a new topic and a describe step

**Author:** main

### Prompt Context

**Verbatim prompt:** "/Users/sushant/Downloads/8_12_2026_PD3\ \(1\).pdf Slight change in the topics, just one of them. Check the PDF above, can you update the cheat sheet and /release"

**Interpretation:** a PDF of the day's three topics (pictures and examiner booklet pages) replaces the guessed set. Update the Today cheat sheet to match it, then release.

**Inferred intent:** to practise exactly what will be asked.

### What I did

I read the PDF, which has 9 pages. It differs from the guessed set in two topics, not one:
- **Frivilligt arbejde** is the **2018 summer** version, not 2020. It is in the pack as `2018-s-frivilligt-arbejde-2`, and its pictures and questions match.
- **Daginstitutioner (2022 summer, C)** replaces Kultur. It was not in the pack, because the past-paper folder has no 2022 summer booklet.

At søge læge is unchanged.

Both new booklets ask *"Vil du godt beskrive kort, hvad der sker i de to situationer?"* after the 10-second look, so I added an optional `D2Topic.describe` to `/src/content/speaking/delproeve2.ts`. It is recorded in the examiner's voice and validated. `/src/ui/speaking/d2/TodaySheet.tsx` shows it as "0 · Beskriv billederne". For a set first seen today, the sheet says "Today's sheet." instead of "The same three topics as on …".

The data changes are owner-only:
- **Daginstitutioner added in full:** I cropped its two pictures from page 4 with `pdftoppm` and PIL, copied the examiner text from the booklet pages, and wrote model answers, full English translations and key words.
- **Describe step:** added to both topics.
- **Frivilligt arbejde 2018:** key words and full English for its six questions.
- **Sets:** a new set `set-2026-12-08` carries the `examDay`, which I removed from the earlier guess (`set-2024-12-03`). The pack is now v5.

I recorded 16 clips with `--only d2` and uploaded them, together with the 2 new pictures.

### Why

The guessed set came from a schedule that repeats old exam days, but the actual sheet mixed topics from different sittings.

### What worked

The upload reported 16 clips and 2 pictures. On the dev server, Today showed Frivilligt arbejde (2018), Daginstitutioner and At søge læge, with all six pictures loading and both describe steps.

### What didn't work

`private-d2.test.ts` failed as expected before recording ("has a recorded clip for every spoken text"). It passed after `node scripts/speaking-audio.mjs --only d2`.

### What I learned

The PDF pages are scans, one JPEG per page (`pdfimages -list` showed a single 1134×1547 image on page 4). The pictures therefore have to be cropped out of the rendered page.

### What was tricky

The learner said one topic had changed, but the PDF showed a second, quieter change: a different year's version of Frivilligt arbejde.

### What warrants review

Simulate does not yet ask the describe step. The Daginstitutioner model answers were written today and not reviewed. The new set is added with status `used`, so it appears under "seen this sitting".

### Future work

Add the describe step to Simulate. After the exam, remove `examDay`.
