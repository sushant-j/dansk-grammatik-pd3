# Diary: Delprøve 2 practice section

The learner, who sits the PD3 oral exam on 8 December 2026, asked for practice material for Delprøve 2: the unprepared part where the candidate gets a topic, sees two pictures and answers the examiner's questions. The material comes from the learner's own copies of past SIRI papers in the git-ignored `/data-from-past-tests-pdf/`. Most of the examiner booklets and the drawings are not published by SIRI, so all content is owner-only: it lives in `content-private/speaking/` and a second `speaking_items` row. Only the code and types are in the repo.

## Step 1: Plan from the past papers, and build the section

**Author:** main (data and UI built by four background agents, then reviewed, merged, recorded and uploaded by main)

### Prompt Context

**Verbatim prompt:** Now let's make a plan to add delprove 2 related material as well. Can you start by looking at the material in the data-from-past-tests-pdf folder in this directory? And then let's make a new section to practice my delprove 2 parts. / [answers] Visibility: "Only me"; Scope: "Everything incl. recording". / Yes, go ahead. on a parallel track if possible. [the two extra topics]
**Interpretation:**
- Turn the speaking booklets and picture sheets into a practice pack: real questions, pictures and model answers.
- Add a Delprøve 2 section to the Speak tab with a mock exam, question patterns, a topic list, the scoring criteria and on-device recording.
**Inferred intent:** Be able to rehearse the unprepared part the way it actually runs.

### What I did
- **Survey:** the folder has a speaking booklet and picture sheet for 17 sittings, 2015 V – 2024 S (2022 S has none). The app's archive had nothing from 2021–2023.
- **Data format:** defined `/src/content/speaking/delproeve2.ts` (topics, question chains, patterns, validator). Then four agents worked in parallel:
  - transcribed the 2021–2023 booklets into 15 new topics with model answers and 8 recurring question patterns;
  - converted the 2015–2020 and 2024 archive topics using the booklets;
  - cut 102 drawings out of the picture sheets;
  - built the UI.
- **UI** (`/src/ui/speaking/d2/`, `/src/speaking/d2Store.ts`, `/src/speaking/d2Session.ts`, `/src/speaking/d2Prefs.ts`):
  - a Delprøve 1 · Delprøve 2 switch;
  - Simulate (10-second look, examiner audio played listening-first, answer timer, MediaRecorder recordings kept only in memory, model answers);
  - Patterns, Topics and the Delprøve 2 criteria on Scoring.
- **Scripts:**
  - `/scripts/speaking-audio.mjs` now also records the pack: the examiner's lines in `da-DK-JeppeNeural`, everything else in Christel.
  - `/scripts/upload-speaking.mjs` now uploads the `delproeve-2` row, the clips and the pictures under `<owner>/d2/`.
- **Results:** merged 54 topics (later 55), recorded 752 clips (161k characters) and uploaded them.

### Why
Owner-only storage was the learner's choice. A second row in the existing table, plus folders in the existing private bucket, avoided a new migration.

### What worked
- In the browser: the switch, drawing a topic, the real pictures, examiner clips played from signed URLs, reveal, and the model answer.
- The pattern count across all 51 booklet topics: "Hvorfor tror du …?" and "Hvilke fordele og ulemper …?" appear in every one.

### What didn't work
- The live app's Delprøve 1 query picks the newest `speaking_items` row. Uploading the D2 row after the D1 row would have made the live Speak tab load the pack as a topic and crash. The fix has two parts:
  - the client now uses `.neq('id', 'delproeve-2')`;
  - the upload re-stamps the topic row last.

  I checked: `my-topic` is newest.
- I launched the first recording with `npm run speaking:audio 2>&1 | tail -5`, so no progress showed until the end. The learner couldn't see anything running and asked for a running status. I then added a file-count watcher.

### What I learned
SIRI asks the same two obligatory question types in every Delprøve 2 topic, so answer frames for them pay off on any topic.

### What was tricky
- Captions are missing on the 2015–2018 sheets, so those were written from the questions.
- 2015 S has no sheet at all, so its three topics have no pictures.

### What warrants review
- Recording on a real device.
- On iPhone, chained examiner clips after the first one, because of Safari's autoplay rules.

### Future work
None beyond step 2.

## Step 2: Fit one screen, free practice, exam-day sets and prep pages

**Author:** main (sets, merge, fixes, verification); UI and prep pages by four background agents

### Prompt Context

**Verbatim prompt:** When showing the topics for Delprove 2, can you make them fit on one screen in desktop mode? / Also, give a practice mode without a timer and free movement. / In the free practice mode, the images are too small. [...] / On a group chat with all the students taking the exam, there was this message showing the topics along with their dates from the last year. [...] Should my practice mode for Delprove 2 be similar? / My exam is on 8.12. [...] let's change the practice and simulation mode so that it starts with selection first [...] group the topics now into sets of three [...] a preparation page per each topic area, with notes, questions, key words/phrases and links for further reading per each topic page. / Also make the prep audio sound better [...]
**Interpretation:** Make the run fit a desktop screen, add an untimed free mode, and practise the way the exam day works. The day-set is chosen first, then a blind A, B or C, with the most likely sets prioritised. Each likely topic gets a prep page.
**Inferred intent:** Focus the last two days before the exam on what is most likely to come up.

### What I did
- **Layout:**
  - On wide screens (1000 px or more), the look phase shows the pictures side by side, sized to the window height. The questions use two columns. The page widens to 1240 px during a run.
  - Free practice has no timers, has chips to jump between steps, and lets you tap a picture to switch to it. It opens on the large pictures and has a "Show pictures large" link back to them.
- **Schedules:** the group chat's tables show that December 2024 reused old topics in day-sets of three, one per area. December 2026's first three days repeated three of 2024's days exactly. That leaves 7 likely sets: the 2024 days 2, 3, 5, 9, 10, 12 and 13. 28 of the 29 topics were already in the pack.
- **Arbejdstid:** 2022 S has no booklet, so an agent wrote it in the standard pattern and labelled it as such.
- **Types:** added `D2Set`, `D2_AREAS`, `D2Prep` and `areaOf`.
- **Agents:**
  - three wrote prep pages, one per area: notes on each examiner question, words, phrases, and 3–5 links checked with curl;
  - one built set selection, then the blind or face-up A/B/C pick, Topics grouped by set, the Prep tab and `TopicPage`.
- **Fixed:** the run header showed the topic's original "Emne A" after the learner picked C. It now reads "topic C · first asked Sommer 2019 as Emne A".

### Why
The real exam is a blind letter pick from one day's sheet. Practising that way removes the comfort of choosing favourites.

### What worked
In the browser at desktop width with real data:
- a random likely day, the blind cards, C, then the Transportformer pictures;
- the Prep tab, and the "Arbejde og sprog" page with notes, words and links.

956 tests pass.

### What didn't work
- Many candidate links returned 404 or 429 (sst.dk, some lex.dk and borger.dk pages), so the agents dropped them.
- Chrome won't size the window below about 600 px, so the agent checked phone width inside an iframe.

### What I learned
Day-sets repeat as a whole, which makes the prediction much sharper than topic frequency alone.

### What was tricky
Keeping the day's A/B/C separate from each topic's original Emne letter.

### What warrants review
- Phone-width use of the A/B/C cards and the topic pages on a real phone.
- Going back from a topic page lands at the top of the list.

### Future work
- Mark the 7 Dec 2026 set as used once the learner reports it.
- Record prep audio in progress (Christel), uploaded without a deploy.

## Step 3: Record the prep pages

**Author:** main

### Prompt Context

**Verbatim prompt:** Also make the prep audio sound better,do this parallely and then upload those. / Once you are done, /release this
**Interpretation:** Replace the device voice on the prep pages with recorded neural audio, alongside the release, then upload it and ship the code change.
**Inferred intent:** Hear natural Danish for the words and phrases being drilled before the exam.

### What I did
- `d2SpokenTexts` in `/src/content/speaking/delproeve2.ts` now includes each prep page's Danish note points, words and phrases.
- `npm run speaking:audio` recorded 917 new clips in Christel's voice (33,625 characters) while the main release deployed. A Monitor watcher reported progress every 150 clips.
- `npm run speaking:upload` uploaded them with word timings, so select-to-hear works on prep text too.
- Committed the one change as `3d68916` and deployed it.

### Why
The app plays any text that has a recorded clip, so the audio went live with the upload. The code change only makes future recordings include prep pages.

### What worked
The recording finished with no throttling errors. The upload reported 917 uploaded and 765 already there.

### What didn't work
Nothing failed in this step.

### What I learned
Keeping the release commit separate from the audio change meant the release was verified on a stable tree while the recording ran.

### What was tricky
Nothing.

### What warrants review
Listen to a few prep words on the live site.

### Future work
Mark the 7 December 2026 day-set as used when the learner reports it.

## Step 4: Make the Speak tab load fast again

**Author:** main

### Prompt Context

**Verbatim prompt:** https://dansk-grammatik.vercel.app/speaking this is taking much longer to load now?
**Interpretation:** Find why the Speak tab got slower after the Delprøve 2 release, and fix it.
**Inferred intent:** Practise on the phone without waiting for pictures and audio every visit.

### What I did
- **Measured with the service key:**
  - the `delproeve-2` row is 1,396 KB, of which `audioTimings` is 748 KB and the `audio` map 302 KB;
  - fetching it took 736 ms;
  - signing its 1,784 paths took 1,019 ms in four sequential `createSignedUrls` calls of 500 each.
- **Measured locally:** the page showed the cached pack, but pictures and clips waited for the full re-download and then the sequential signing, on every visit.
- **Changed `/src/speaking/d2Store.ts`:**
  - a tiny `select('updated_at')` check, downloading `content` only when the row changed;
  - the cache now stores `{ pack, updatedAt }` under a new key, and the old v1 key (another 1.4 MB) is removed;
  - signed links are saved in localStorage for their 12-hour life;
  - links are signed straight from the cached pack, the chunks are signed in parallel, and concurrent signings of the same pack version are deduplicated.

### Why
Clips and pictures only play once their links are signed. Re-downloading an unchanged 1.4 MB pack and re-signing 1,800 links on every visit was pure waiting, which is worst on mobile data.

### What worked
On a return visit, local resource timing showed one `speaking_items?select=updated_at` request (585–667 ms after navigation), with no content download and no signing. A drawn topic's pictures appeared at once. localStorage holds about 2.7 MB in total.

### What didn't work
I couldn't measure the live site in Chrome, because that browser isn't signed in there and entering the learner's password isn't something I do. All measurements were on localhost, against the same Supabase data.

### What I learned
At this size the signing round-trips cost as much as the download, so caching the signed links matters as much as caching the data.

### What was tricky
Keeping two signings (cached and fresh) from racing, while staying within the browser's roughly 5 MB localStorage limit.

### What warrants review
First-visit speed on a phone, where the pack is still downloaded once.

### Future work
Possibly move `audioTimings` (half the row) into a lazily loaded storage file.

## Step 5: Fix the Speak tab stuck on a spinner in production

**Author:** main

### Prompt Context

**Verbatim prompt:** The page is just showing a loading icon when I visit the speaking tab, on the deployed version. / Once it's fixed, /release
**Interpretation:** The live Speak tab never got past its spinner. Find out why, fix it, and ship.
**Inferred intent:** A working Speak tab on the phone before the exam.

### What I did
- **Reproduced it:** the Chrome profile isn't signed in on the live site, so I stopped the dev server. I served the production `dist/` on the same origin, `localhost:8081`, with a small Python server that falls back to `index.html` for client routes, so the signed-in session in localStorage applied. The page showed the endless spinner, with no app error in the console.
- **Diagnosed it:** resource timing showed no `speaking_items` request at all, so the data stores never ran. The spinner was the gate in `/app/(tabs)/speaking.tsx`: `if (!hydrated)` on `useSpeakPrefs`. Its `hydrated` flag is set by `persistOptions`' `onRehydrateStorage` callback as `state.hydrated = true`. That mutation notifies no subscriber, so a screen that renders before storage has loaded never re-renders. The dev build happened to finish hydrating before the first render; the production build is faster.
- **Fixed it:** `useSpeakPrefsReady()` in `/src/speaking/d2Prefs.ts` uses zustand's `persist.hasHydrated()` and `onFinishHydration`. The screen now waits on that instead.
- **Verified:** in the production build both Delprøve 2 and Delprøve 1 load, and tests pass (956).

### Why
The other persisted stores don't gate rendering on that flag, which is why only the new Speak screen broke.

### What worked
Serving the real build on the signed-in origin reproduced the bug exactly and confirmed the fix.

### What didn't work
The bug shipped in `c270b14` because every check before that ran on the dev server, where the timing hid it.

### What I learned
- `persistOptions`' `hydrated` flag can't be used for a render gate.
- A production-build check on the signed-in origin is worth doing for screens that wait on storage.

### What was tricky
Getting a signed-in session on a production bundle without entering credentials.

### What warrants review
Whether `persistOptions` should stop exposing a `hydrated` flag that can't drive renders.

### Future work
Consider a shared `useHydrated(store)` helper.
