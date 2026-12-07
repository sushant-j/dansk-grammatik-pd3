# Diary: Speaking practice for the learner's own oral topic

The learner has finished the reading and writing paths and moved on to PD3 *mundtlig kommunikation*, Delprøve 1. Here the language school assigns each learner a topic, and the learner presents it for about 2 minutes before answering follow-up questions. This session built a Speak tab for that one topic. It has five parts:
- a draft monologue with a 2-minute timer;
- a notes sheet;
- the follow-up questions an examiner is likely to ask, with model answers;
- a word bank;
- a reading pack of recent sources.

The session also improved read-aloud: the app now picks the best Danish voice on the device, there is a voice picker, there are links to native-speaker recordings, and Azure neural audio is pre-recorded for the topic's texts. A prepared monologue is personal, so the topic content and its audio are kept out of this repo and the app bundle. They live in owner-only Supabase storage. This diary describes the topic only in general terms, and personal details in the user's prompts are redacted.

## Step 1: Start the app and plan the speaking material

**Author:** main

### Prompt Context

**Verbatim prompt:** Start this project locally, and let's make a plan to create study/prep material for speaking part. For speaking, I already have my topic for 1st part. And want to create a draft 2-min monologue for that, along with related questions an examiner would ask. Also along the monologue, I want to get recent related articles, news, etc. that I can read and get context about my speaking topic. The topic for me is: "[redacted: the learner's assigned topic]"
**Interpretation:** Start the Expo web dev server, see what oral material already exists, and propose a plan: research first, then a monologue, examiner questions, a word bank and a delivery format. The user chose "in the app" and supplied a personal angle in later messages (redacted here).
**Inferred intent:** Prepare a believable, well-timed Delprøve 1 presentation, and be ready for the follow-up questions.

### What I did
- Started `npx expo start --web` on port 8081.
- Reviewed the existing oral content:
  - `/topics`, the Delprøve 2 archive;
  - the speaking section of `/src/content/examGuides.ts`;
  - the Delprøve 1 forecast in `/src/content/guesses2026.ts`.
  None of it covers a learner's own Delprøve 1 topic.
- A research subagent built a reading pack of 14 sources. Each one was checked with WebFetch, and membership figures were taken from the Danmarks Statistik Statbank API. A second check verified local facts the monologue uses against lex.dk.
- Drafted the monologue (275 words) and 14 follow-up questions, sorted into the exam's four question types: clarify, elaborate, explain, take a position.

### Why
The monologue should rest on current, sourced facts, and the follow-up questions should come from what the monologue says, because that is how the examiner builds them.

### What worked
Verifying each URL and reading figures from Statbank kept invented numbers out of the reading pack.

### What didn't work
Several sources could not be used:
- Københavns Stift's 2024 report on social work in the parishes returned 404.
- The Fællesfonden budget 2026 PDF returned 404.
- Lovguiden returned HTTP 429.
- ft.dk and loc.gov returned 403.
- Four Altinget sources are paywalled. Only their introductions were read, and they are marked as paywalled.

### What I learned
The church's social work is the weakest-sourced angle. No 2025–2026 source on grief groups or night cafés could be verified.

### What was tricky
I wanted a personal angle that sounds real without inventing experiences. The user supplied true details to build on.

### What warrants review
A native speaker has not read the Danish.

### Future work
Find a local, sourced example of the church's social work.

## Step 2: The Speak tab, home shortcut and Exam row

**Author:** main

### Prompt Context

**Verbatim prompt:** Yes, let's the build the page. In fact, since I have cleared the writing and reading paths, let's make a shortcut on the home page for opening the speaking practice page. Maybe a tab on the bottom nav as well.
**Interpretation:** Build the speaking page as a sixth bottom tab, add a shortcut card to the Path (home) tab, and add a row to the Exam tab.
**Inferred intent:** Make speaking practice the first thing in reach.

### What I did
- Read the SDK 57 tabs docs, as `/AGENTS.md` asks. JavaScript `Tabs` and `Tabs.Screen` are still current, and NativeTabs is opt-in.
- Added `/app/(tabs)/speaking.tsx`, with five panes:
  - **Talk:** a stopwatch that turns green between 1:45 and 2:15, and the monologue sections with read-aloud and an English toggle;
  - **Notes:** the one-sheet notes;
  - **Q&A:** model answers stay hidden until tapped, and there are phrases for getting unstuck;
  - **Words:** with en/et marked;
  - **Read:** the reading pack, with the facts the monologue uses linked to their sources.
- Registered the Speak tab, with a mic icon, in `/app/(tabs)/_layout.tsx`.
- Added a shortcut card to `/app/(tabs)/index.tsx` and a "My speaking topic" row to `/app/(tabs)/exam.tsx`.

### Why
A tab keeps the page one tap away for the rest of exam prep.

### What worked
In the browser (signed in), the Talk pane, the reveal on the Q&A pane and the home card all rendered and worked.

### What didn't work
My first attempt to fetch the web bundle wrote to a wrong path: `ugrep: warning: …/scratchpad/b.js: No such file or directory`. Re-running with the correct path and `lazy=false` worked. The bundle was 12.9 MB, and the new strings compiled in.

### What I learned
The dev bundle with `lazy=false` is a quick way to check what the app ships, without running a full export.

### What was tricky
Six tabs on a narrow phone may be tight. This was not checked at phone width.

### What warrants review
The tab bar at 375px width.

### Future work
None.

## Step 3: Iterating the monologue's angle

**Author:** main

### Prompt Context

**Verbatim prompt:** Change the first about me choosing the topic, as I was assigned it. Instead replace it with something relevant about the topic as the introduction. / I think the angle from the introduction and rest of the topic is a bit risky […] Could there be a more neutral/positive angle? / Let's try this. Also, can you confirm the part about "[redacted: topic focus]" is being addressed adequately? / Yes for both. Let's do it.
**Interpretation:** Rewrite the introduction. Swap a potentially sensitive framing for a neutral one that runs through the whole talk. Check that every section serves the topic's stated focus, and add one more follow-up question.
**Inferred intent:** A presentation that stays on the assigned focus and leads the examiner towards questions the learner has prepared for.

### What I did
- Revised the monologue through drafts 2 to 4.
  - The introduction now opens on the topic itself.
  - A contested statistic was dropped from the talk; it remains only as background in the reading pack.
  - The two sections that drifted were turned back towards the topic's focus.
- Added one position question.
- Kept the length at 240–300 words (293 at the end), checked by a test.

### Why
PD3 grades language, not opinions. A neutral framing keeps the follow-up questions on prepared ground.

### What worked
A section-by-section table of time against relevance made it clear what to change.

### What didn't work
Nothing failed in this step.

### What I learned
At 293 words the talk is near the top of the 2-minute range. One sentence is marked as the first thing to cut.

### What was tricky
Moving a detail out of the monologue without losing it. It now sits in a follow-up answer.

### What warrants review
None beyond a native-speaker read.

### Future work
None.

## Step 4: Better read-aloud voices and ordnet.dk links

**Author:** main

### Prompt Context

**Verbatim prompt:** The text to speech is really generic and not at all sounding like a real danish speaker. What's the best, perhaps free, option to get a realistic text to speech for practising the pronouciations? / Let's do the first two now, and then go for the Azure thing after that
**Interpretation:** Make the app pick the best Danish voice the browser has and add a voice picker. Link words to Den Danske Ordbog recordings. Azure comes next.
**Inferred intent:** Hear Danish that is good enough to copy.

### What I did
- Added `/src/ui/vocab/danishVoice.ts`.
  - It ranks the device's Danish voices: Natural/neural first, then Premium, then Enhanced, then basic.
  - It keeps the user's pick per device (`skema-voice-v1`, not synced, because voice ids differ between browsers).
  - It gives up on voice loading after 2 seconds.
- `SpeakButton` now speaks through `speakDanish`.
- Added a "Danish voice" section to Settings (`/src/ui/vocab/VoicePicker.tsx`), with a hint to use Edge for its neural voices.
- Added a hint on the Talk pane that links to Settings.
- Added an "ordnet ↗" link to each word, with a `lookup` field for phrases and inflected forms.
- Added tests in `/src/ui/vocab/danishVoice.test.ts`.

### Why
expo-speech only sets `language: 'da-DK'`, so the browser picks its most basic voice. In Chrome on macOS that is "Sara".

### What worked
In the browser, Settings listed the voices correctly. On this machine Chrome has only "Sara".

### What didn't work
`curl -s -L "https://ordnet.dk/ddo/ordbog?query=sogn"` returned `401`. In a real browser the same URL opens the entry, with a play button under "Udtale". The 401 is bot protection, not a broken link.

### What I learned
expo-speech's web `speak()` uses `voices[Math.max(0, findIndex(...))]`. An unknown voice id therefore silently becomes the first voice in the list, in any language. So the app passes only an id it has just seen on the device.

### What was tricky
Voices load asynchronously, but pressing a button has to speak at once. The list is cached at module level and preloaded when a button mounts.

### What warrants review
Edge's Christel and Jeppe voices were not tested in Edge itself.

### Future work
None.

## Step 5: Azure neural audio

**Author:** main

### Prompt Context

**Verbatim prompt:** I have a resource here: [screenshot] / Creating a personal azure account. Is this okay? [screenshot] / Completed. Go ahead and run it.
**Interpretation:** Pre-record every text that has a play button with Azure's da-DK neural voice, and play those clips instead of device speech.
**Inferred intent:** Hear the same natural voice on every device, including a phone.

### What I did
- Added `/scripts/speaking-audio.mjs` (`npm run speaking:audio`).
  - It reads `AZURE_SPEECH_KEY` and `AZURE_SPEECH_REGION` from `.env.local`.
  - It sends SSML to the Azure TTS REST endpoint for `da-DK-ChristelNeural` at -5% speed.
  - Each clip is named by a hash of voice + text, so only edited sentences are regenerated and stale clips are deleted.
  - It waits out 429 responses using `Retry-After`, because of the free-tier limits.
- Generated 81 clips (7,890 characters, 3.6 MB).
- In the browser, a section's play button loaded its clip. I checked this with `performance.getEntriesByType('resource')`.

### Why
Recorded clips sound the same on every device and every browser.

### What worked
The run made 81 clips and needed no retries.

### What didn't work
The first resource the user showed belonged to their employer: a paid Standard tier with cost-centre tags. I raised this before using it, and the user created a personal Free F0 resource instead.

### What I learned
The free tier easily covers this: about 8,000 characters against a monthly allowance of 500,000.

### What was tricky
Keeping the key out of the bundle. It has no `EXPO_PUBLIC_` prefix and is read only by the script.

### What warrants review
The clips were checked to load, but nobody has listened to them yet.

### Future work
Re-run `speaking:audio` and then `speaking:upload` after every content edit.

## Step 6: Owner-only storage, and play/pause

**Author:** main

### Prompt Context

**Verbatim prompt:** Move this to owner only storage, that makes sense / Starting and stopping the playback resets the progress. Is it possible that it's more like a play and pause?
**Interpretation:**
- Take the personal topic and its audio out of the repo, the bundle and `public/`, and serve them only to their owner, following the pattern of the writing samples.
- Make clip buttons play, pause and resume.

**Inferred intent:** Keep personal material private once the site is deployed, and make it easy to replay a part of a recording.

### What I did
- **Moved the content:**
  - the topic now lives in `content-private/speaking/my-topic.json` (git-ignored);
  - the audio and its manifest moved from `public/audio/speaking/` and `src/content/speaking/audio.json` to `content-private/speaking/`.
  - `/src/content/speaking/topic.ts` now holds only types, helpers, `spokenTexts()` and `validateSpeakingTopic()`.
- **Database:** `/supabase/migrations/0005_speaking.sql` adds:
  - a `speaking_items` table, readable only by its owner;
  - a private `speaking-audio` bucket, with a select policy limited to the owner's own folder (`<uid>/`).
- **Upload:** `/scripts/upload-speaking.mjs` (`npm run speaking:upload`, which validates first) upserts the topic, with text→object-path pairs, uploads only missing clips and removes stale ones.
- **Loading in the app:** `/src/speaking/store.ts` loads the topic with a per-account cache, signs every clip link for 12 hours in one `createSignedUrls` call, and registers the links with the clip player.
- **Player:** `/src/ui/vocab/clips.ts` is now a zustand store, so buttons that have already rendered pick up clips when they arrive. It does play/pause/resume, and falls back to device speech if a clip fails, for example when its link has expired.
- **Screens:**
  - the Speak tab shows an empty state for accounts without a topic;
  - the home card appears only when a topic has loaded, and takes its title from the data;
  - the voice-picker sample sentence is now neutral.
- **Tests:** `/src/content/speaking/topic.test.ts` runs the validator on an inline fixture. `/src/content/speaking/private.test.ts` checks the real topic, and that every spoken text has a clip, when `content-private/speaking/` is present.

### Why
The repo is public and the web build is a static bundle. A prepared monologue with personal details belongs with the owner-only writing samples, not in `public/`.

### What worked
- I grepped the non-lazy dev bundle for personal terms and monologue phrases after the move. It had 0 hits for each.
- I grepped `dist/` after `build:web`; it had no audio and no personal text.

### What didn't work
`npm run speaking:upload` run before the migration failed with: `Upload of f870b031b6c4342f.mp3 failed: Bucket not found`. This is expected until 0005 is applied. The bucket listing did not error and returned empty, so the failure only showed on the first upload.

### What I learned
A plain module-level map of clips would never re-render buttons that had already mounted. It needs a subscribable store.

### What was tricky
Signed links expire. They are re-signed on each load, and a clip that fails falls back to device speech instead of going silent.

### What warrants review
- The owner-only path has not been run end to end: the migration is not applied yet, so nothing has been uploaded.
- The storage policy was written from the documented `storage.foldername(name)[1]` pattern and has not yet been exercised.

### Future work
- Apply 0005, run `npm run speaking:upload`, and check in the browser that clips load from `supabase.co/storage` signed URLs.

## Step 7: Rename /ship to /release

**Author:** main

### Prompt Context

**Verbatim prompt:** Okay, ship it / /ship / Rename the ship command / /release
**Interpretation:** The project's `/ship` skill no longer started. Rename it and release.
**Inferred intent:** Keep the one-command release routine working.

### What I did
- Moved `.claude/skills/ship/` to `.claude/skills/release/`.
- Changed its `name` to `release`, and its own references to `/release`.
- Left past diary entries as they were, because they are a record of what happened.

### Why
Claude Code now has a built-in `/ship`, which takes over the name, and that one declines to run here.

### What worked
`/release` was picked up straight away and started this release.

### What didn't work
`/ship` printed only: "/ship didn't start. The message before this command says why."

### What I learned
Project skills can be shadowed by built-in commands that share their name.

### What was tricky
Nothing else.

### What warrants review
None.

### Future work
None.

## Step 8: Apply the migration, upload, and fix a misleading error

**Author:** main

### Prompt Context

**Verbatim prompt:** Getting this on dansk-grammatik app: [screenshot: "Couldn't load your topic. Check your connection and try again."] / Done
**Interpretation:** The live Speak tab showed the offline state. Find the cause, have migration 0005 applied, upload the topic, and check that owner-only access works end to end.
**Inferred intent:** See the topic and hear its audio on the live site.

### What I did
- Queried Supabase with the secret key. Both the table and the bucket were missing:
  - `{"code":"PGRST205","message":"Could not find the table 'public.speaking_items' in the schema cache"}`
  - `bucket: Bucket not found`
- Changed `/src/speaking/store.ts` so that PGRST205 means "no topic" rather than "offline".
- After the user applied 0005 in the SQL editor, ran `npm run speaking:upload`: "Topic "my-topic" (Draft 4) saved. Audio: 81 uploaded".
- Checked access with the publishable key and no session: 0 rows, an empty bucket listing, and `createSignedUrl` refused with "Object not found".
- In the browser, signed in as the owner on the local app (same Supabase project):
  - the topic loaded;
  - a section's play button fetched `…supabase.co/storage/v1/object/sign/speaking-audio/<owner>/….mp3`;
  - the button label went Pause → Resume → Pause, with a single request for the clip.

### Why
An un-applied migration looked like a network failure to the user, and the screen told them to check their connection.

### What worked
Owner-only reads behave as designed for both the table and the bucket.

### What didn't work
Before the fix, the live screen said "Couldn't load your topic. Check your connection and try again." even though the connection was fine.

### What I learned
PostgREST reports a missing table as PGRST205. That is a setup state, not a transient error.

### What was tricky
Nothing else.

### What warrants review
The live site itself was not checked in the browser, only the local app against the same backend.

### Future work
None.

## Step 9: An analysed example talk

**Author:** main

### Prompt Context

**Verbatim prompt:** This is a version of mundtlig speaking copy from [redacted] exam, which [redacted] got a 4 for. Can you do an analysis on this and include it as an extra example, just the text and it's analysis with english explanations same as my own topics. Also, I am curious to see if there's anything about how the content is designed that can be used for my own topic? [pasted talk, redacted] / The example is on a different topic, was that not clear?
**Interpretation:** Add the shared talk, with English translations and a section-by-section analysis, as owner-only content on a new Example pane. List what transfers to the learner's own talk as proposals, without editing it.
**Inferred intent:** Learn from a graded example and improve the learner's own talk.

### What I did
- Added an optional `examples` field to the topic type. `ExampleTalk` holds sections with a comment each, four note lists (strengths, improve, fact checks, for you), follow-up chains and words.
- Added `validateExample` and `exampleShares` to `/src/content/speaking/topic.ts`. An example is deliberately not held to the 240–300-word rule.
- `spokenTexts()` now includes example texts, and `/scripts/speaking-audio.mjs` follows. 53 more clips were recorded, 134 in total.
- Added a sixth "Example" pane to `/app/(tabs)/speaking.tsx`. It shows the word count and share of each section, Danish with a toggle for English, an analysis box, the note groups, questions with follow-ups, and words. The pane appears only when the topic has examples.
- Stored the talk inside the private topic JSON, without the header line (name, school and date), and uploaded it.
- Grepped the dev bundle and tracked files for the name, the school and two distinctive phrases: 0 hits. The "Roskilde" hits come from existing, committed exercise content.

### Why
Storing the example inside the one topic row avoids a second `speaking_items` row. `fetchTopic` reads only the newest row, so a second row could hide the topic.

### What worked
In the browser, the Example pane rendered the header card, sections, analysis boxes and percentages.

### What didn't work
I misread what the example was. The pasted text names the same topic as the learner's own, and I presented it as "the same topic, graded 4". The user then said the example is on a different topic. The open question, asked but not yet answered: whether this copy was written for the learner's exam in the format of a talk graded 4 on another topic, or whether a different text was meant. Until then, the pane's "Graded 4 (as reported)" label and the "same topic" notes may be wrong. They are data in the private JSON, so correcting them needs no code change.

### What I learned
An oral grade is mostly about delivery. The analysis keeps to what the text shows (weighting, length, number density, unverified figures) and does not claim to explain the grade.

### What was tricky
The header gave an exam date that is still in the future, yet the grade had already been reported. That should have prompted a question earlier.

### What warrants review
- The example's label and its "same topic" notes, once the user answers.
- Six pills on a phone-width screen.

### Future work
- Relabel or replace the example depending on the user's answer.
- Possibly merge the strongest parts into Draft 5 of the learner's talk.

## Step 10: Official scoring criteria, and a tighter talk

**Author:** main

### Prompt Context

**Verbatim prompt:** Is it possible to remove the personal angle from the topic and keep it very focussed on the main and sub topics? Would this be good or not based on the historical data? / Yes. replace the para 4 with the [redacted] angle, and let's replace it with the diakoni point. Keep rest the same. Also, give a section in there to talk about the scoring criteria from the official sources, along with english explanations. / Actually, let's keep the content (minus the [redacted] part), but ensure it follows the best practices from the scoring criteria. Feel free to change it around and show me a draft first, along with your analysis on it based on the scoring criteria. Keep the audio generation as the second part, let's only do it once I approve the draft. / The start of each paragraph feels a little too structured and almost forced. Is there a way to keep it more flowing/natural sounding? [...] / Let's go ahead and update the content. You can also start on the audio part. Parallel agents whereever possible.
**Interpretation:** Find the official assessment criteria, show them on the Speak tab in Danish with English, and revise the learner's private talk to follow them. Show each draft before recording audio.
**Inferred intent:** Prepare a talk that fits how PD3 is actually graded, rather than relying on guesswork.

### What I did
- Read SIRI's public pages and guides:
  - "Om Prøve i Dansk 3 – indhold og bedømmelse", which lists what the examiner and censor look at;
  - "Vejledning om valg af emner" (January 2025);
  - the May–June 2024 examiner booklet.
- Added `/src/content/speaking/criteria.ts`. It quotes the criteria in four groups (the talk, the questions, language, and rules for the talk), each with an English translation and an "In practice" tip, and it lists its sources. `validateCriteria` checks it, and `/src/content/speaking/criteria.test.ts` keeps it complete and sourced.
- Added a public "Scoring" pane to `/app/(tabs)/speaking.tsx`.
- Revised the private talk three times (Drafts 5, 6 and 6b), all data-only changes uploaded with `npm run speaking:upload`:
  - a diakoni point replaced the comparison section;
  - the talk now has three points instead of four;
  - the introduction names the points;
  - each paragraph opens with a content-led sentence instead of "Først / Dernæst";
  - personal experience moved out of the talk and into a prepared answer;
  - the matching questions, notes, words, reading and fact checks were updated.

### Why
SIRI's guide for choosing topics says the talk should explain the topic "uden (i særlig grad) at inddrage personlige erfaringer". Personal experience belongs in the interview, to back up an opinion. The public page also asks for an introduction that presents "2-3 relevante underpunkter". The earlier draft broke both rules. The criteria are public, so they live in the repo. The learner's talk stays private.

### What worked
- The talk validated at 274–293 words for each draft.
- Clips were re-recorded incrementally: 18, 10 and 21 new clips. Only changed texts were sent to Azure.
- In the browser, the Scoring pane rendered with its quotes, translations and tips, and the account loaded the new draft.

### What didn't work
- SIRI's full grading guide (bedømmelsesvejledningen) is only on its assessor-training site, which needs a teacher login. A search found no other graded PD3 presentations.
- My first recommendation (keep one personal sentence in the talk) was wrong. Reading the topic guide corrected it.

### What I learned
SIRI's own guidance is specific about the presentation: 2–3 points, about 2 minutes, notes not a script, and personal experience kept for the questions. Checking the official sources before advising would have avoided one round of drafts.

### What was tricky
Avoiding an unsourced number for medieval churches. The talk makes the claim without a figure and cites lex.dk's article on medieval church building.

### What warrants review
- The Scoring pane with seven pills, at phone width. It was only checked at desktop width.

### Future work
- Use the official criteria checklist in the Writing tab as well, if SIRI publishes a public equivalent there.

## Step 11: Transcribe and analyse SIRI's example exam

**Author:** main

### Prompt Context

**Verbatim prompt:** It might be great if you can find some scored/graded examples online. But if not, use your best judgement for now. / Also, let's look at the transcription of the example and it's analysis. That might be useful. / Copy the video files to the root of this folder, so it's useful later on.
**Interpretation:** Transcribe SIRI's published video of a passed PD3 oral exam, analyse it against the criteria, and add it as a second example. Keep the video locally.
**Inferred intent:** Learn from a real, officially passed performance.

### What I did
- A background agent downloaded the video and extracted the audio with `afconvert`, because ffmpeg isn't installed.
  - The video is `pd3-praes-9.mp4`: 341 MB and 10:38 long, from danskogproever.dk.
  - The agent transcribed it with Azure fast transcription on the learner's Free F0 resource (da-DK, diarization). It was accepted in one call.
- Added the Delprøve 1 talk ("Udfordringer for sundhedssystemet") and three question chains as a second example in the private topic. It is lightly corrected, so the read-aloud buttons model correct Danish, and the real errors are listed in the comments.
- Copied the video, the transcript, the raw Azure output and still frames to `/siri-example/`, which is git-ignored.
- Reworded two code comments that assumed an example is always on the same topic.

### Why
A real passed exam shows how strict the timing is and how examiners follow up, which a script alone can't.

### What worked
- The examiner's turns and the candidate's turns came out clearly separated.
- The Example pane rendered both examples.

### What didn't work
- Recognition was poor in a few passages of the talk; for example, "den stigende mange. På lea og plejepersonale" is probably "mangel på læger og plejepersonale". I reconstructed these and say so in the comments.
- Diarization tagged two short candidate interjections as the examiner.

### What I learned
- The candidate was stopped at 2:06 with 233 words, at about 110 words a minute. The third point was cut and there was no ending, but the exam still passed.
- The examiner asked a reasoning question first, then "Hvordan?" after almost every answer.
- Explicit "For det første / andet / tredje" signposting was used and accepted.

### What was tricky
Deciding how far to correct the transcript. A verbatim text would make the read-aloud model the mistakes, so the corrections and the original errors are kept apart.

### What warrants review
- The learner's 274-word talk may run past 2:15 at a slower pace. The example's notes list which sentences to cut first.

### Future work
- The open question about the first example's label is still unanswered.

## Step 12: A talk built on a presentation method

**Author:** main

### Prompt Context

**Verbatim prompt:** I found some tips about the structure on this video: https://www.youtube.com/watch?v=zY-KJGuqBZE Can you check if this can help me improve my presentation even more? Let's start with a draft version again before I read and approve it, then the audio, etc. [three slides] / I think this analysis is good, and the draft looks tighter. Let's update it with audio, etc.
**Interpretation:** Compare the video's method with SIRI's criteria, then redraft the private talk with it. Wait for approval, then record the audio.
**Inferred intent:** Tighten the talk so every point explains why it matters for society.

### What I did
- Worked from the slides; I didn't open the video itself. The method has two parts:
  - a five-part frame: Intro → Baggrund → Vurdering → Opsummering → Tak;
  - the "LØG" (onion) method inside each point: Pointe → hvorfor / hvordan / for eksempel → Resultat ("Derfor… / På den måde…").
- The frame matched the talk already. The real gain was the missing result sentences.
- Wrote Draft 7: 260 words, about 1:56 at a normal pace. To make room for the result sentences, I cut three details and moved them into a new Q&A answer.
- Added two "explain" questions that the new result sentences invite.
- Re-recorded the changed clips and uploaded them. This was a data change only.

### Why
SIRI's criteria reward explaining and giving reasons. A result sentence states the consequence instead of leaving it implied, and the examiner's follow-up then builds on it.

### What worked
- The validator accepted the draft at 260 words.
- The slides gave enough detail without the video.

### What didn't work
The slides suggest "Vurdering = fordele/ulemper" (pros and cons). That doesn't fit a topic about a role, and the learner had chosen a positive angle, so the draft uses the "betydning" (significance) reading of Vurdering instead.

### What I learned
A structure that sounds formulaic on paper still reads naturally once each step is a content sentence, not an announcement.

### What was tricky
Keeping the talk at about 2 minutes. SIRI's passed example was cut off at 2:06, so every added sentence had to be paid for with a cut.

### What warrants review
Nothing in code: this was a content change only.

### Future work
Time several practice runs at the learner's own pace.

## Step 13: Hear just the selected words

**Author:** main (feature built by a background agent; reviewed, run and tuned by main)

### Prompt Context

**Verbatim prompt:** Also, can you try and build a feature on a parallel thread that would allow me to select a word or a phrase/sentence, and hear the audio just for that? That would help me practice specific difficult parts for pronounciations and rhythm. / The audio selection is good enough. It still plays a bit from before, and sometimes a bit from after. But that's okay if it's too difficult to get accurate?
**Interpretation:** On the web, a text selection inside a Danish text offers playback of just that part. It should come from the natural recorded clip, cut by per-word timings, with slower and repeat options.
**Inferred intent:** Drill hard words and the rhythm of specific phrases.

### What I did
- **Timing logic:** `/src/speaking/wordTimings.ts` aligns Azure word-boundary events to the text, maps a selection to a time window, and checks the timings fit their texts. `/src/speaking/wordTimings.test.ts` tests it with invented sentences only.
- **Selection player:** `/src/ui/speaking/SelectionPlayer.web.tsx` shows a pill with Hear, 0.75× and Repeat, portalled to the page body like the exam's "Add to set" pill. `/src/ui/speaking/SelectionPlayer.tsx` is a no-op stub for native.
- **Clip player:** `playClipRange` in `/src/ui/vocab/clips.ts` starts the clip muted, seeks to the window's start, unmutes, and stops by polling the playback position on each animation frame.
- **Where it works:** the Talk sections, the Q&A, and the Example sections and questions.
- **Recording:** `/scripts/speaking-audio.mjs` now records through the Speech SDK (a devDependency, never in the app bundle), because only the SDK reports word boundaries. A `--timings` mode re-records old clips.
- **Upload and loading:** `/scripts/upload-speaking.mjs` stores `audioTimings` on the topic row. The audio-link cache key in `/src/speaking/store.ts` now includes the clip paths.
- **Audio run:** all 172 clips were re-recorded with timings (19,396 characters) and uploaded, with timings for 116 texts.

### Why
Cutting the selection from the recording of the whole text keeps its connected-speech rhythm, which the device voice reading isolated words can't give.

### What worked
In the browser at phone width, selecting a phrase showed the pill, and Hear played that slice of the signed clip, stopping at 18.6 s, where the phrase is. The learner confirmed by ear that it is good enough.

### What didn't work
- The agent's single test call to Azure was blocked by a permission prompt, so main ran the timings pass.
- The first version padded every selection by 80 ms on each side. The learner heard bits of the neighbouring words. Measured over 3,079 word pairs, 76% have a 0 ms gap between them, because connected speech has no pauses between words. The padding now reaches only into silence and is clamped to the neighbouring words' boundaries.

### What I learned
Word boundaries from TTS sit flush against each other in running speech, so any fixed padding bleeds into the next word.

### What was tricky
Seeking reliably on Safari, which ignores a seek before the clip's metadata has loaded. The player starts muted inside the tap and unmutes once the seek completes.

### What warrants review
- iOS long-press selection is untested.
- Azure's own boundaries may be a few tens of milliseconds off.

### Future work
Possibly a small user-adjustable trim, if some words still sound clipped or bleed.

## Step 14: Listening-first questions and an exam notes sheet

**Author:** main

### Prompt Context

**Verbatim prompt:** I can bring notes to the exam. Can you show me some good suggestions on what keywords or notes I should write down that help me remember the topic flow, etc.? / To practice the Q&A, can you hide the text and only speak out the audio when I press the listen button? That would allow me to practice my listening skills. Show the question text only when I say reveal text. Remember this pattern for practising listening related tasks like Q&A. Also, the notes look fine. Let's replace the content in that tab with these, including the symbols.
**Interpretation:**
- Add a listening mode in which questions are audio-only until revealed, and make it the default.
- Replace the Notes pane with the suggested one-page sheet layout.
**Inferred intent:** Practise the exam as it really happens: the examiner only speaks, and the candidate has one A4 sheet of key words.

### What I did
- **Listening setting:** added `/src/speaking/listening.ts`, a `useListening` store kept on this device (`skema-listen-v1`) and on by default.
- **Q&A:** in `/app/(tabs)/speaking.tsx`:
  - `ListenToggle` is a switch card on the Q&A pane and on the Example pane's questions.
  - `HeardQuestion` shows "Listen to the question…" with a larger play button and a Reveal text / Hide text control. `QuestionCard` and `QA` now use it.
- **Notes sheet:**
  - The Notes pane now has a symbol legend, the title with "⏱ 2 min", and an outline. Lines starting with ↳ or ⇒ are indented, ⇒ lines are bold, and quoted paragraph openers are in accent italics.
  - The learner's notes data was rewritten in that format and uploaded. This was a data-only change; the clips were untouched.
- **Memory:** recorded listening-first as the pattern for any listening practice.

### Why
In the exam the examiner's questions are only spoken, so reading them in practice trains the wrong skill. SIRI allows one A4 sheet of outline and key words, and the sheet mirrors the talk's Pointe → example → result structure, so a glance shows what comes next.

### What worked
In the browser at phone width:
- the notes sheet rendered as designed;
- questions were hidden by default;
- Reveal showed the right question and Hide covered it again.

Typecheck, tests (936 passed) and the web build are clean.

### What didn't work
The first rule for the bullet prefix treated any line starting with "P" as a pointe line (for example "positiv …"). It now requires "P" followed by a space.

### What I learned
Keeping the sheet's markers in the data (P, ↳, ⇒, “…”) lets one renderer handle both outline lines and plain key words without new fields on the topic type.

### What was tricky
Nothing else.

### What warrants review
- Listening mode on a phone's own browser.
- The notes validator's 10-word limit counts symbols as words. The current lines fit, but a long line could trip it.

### Future work
- Move `ListenToggle` and `HeardQuestion` into `/src/ui/` when another screen, such as an oral-exam Q&A archive, adopts listening-first.

## Step 15: Draft 8, official-form questions with probes, and "Reveal all text"

**Author:** main (new question content written by a background agent, reviewed by main)

### Prompt Context

**Verbatim prompt:** Do you think this current draft is focussing enough on the "Religion i Denmark" part? [...] / Let's make it into draft 8. Also, I really liked this sentence about "Folkekirken folger mange danskere...". [...] / Based on this latest draft, should the questions be updated too? / Yes, go ahead. I am also thinking would it be possible to add some more questions? [...] And can you also show me an analysis of the questions added currently vs. the ones in the official material? Are we hitting the right level? / Also, for the practice mode, can you add a reveal all text option as a FAB/visible button?
**Interpretation:**
- Add the wider "religion i Danmark" frame to the talk.
- Align the Q&A with the examiner's official question forms and add follow-up probes.
- Add a floating button that reveals every hidden question at once.
**Inferred intent:** Go into the exam having rehearsed the questions in the form the examiner will actually use.

### What I did
- **Draft 8** (private data):
  - the intro names religious freedom (Grundloven § 67, sourced from lex.dk) and the other faith communities before narrowing to the folkekirke;
  - the learner's favourite sentence, "følger mange danskere hele livet", moved into Hverdagen;
  - two result sentences were tightened, and "Derfor" now appears once instead of three times.

  The talk is 275 words.
- **Comparison with the official forms:** 8 of 21 questions were anchored with "Du sagde …", none used the "…, men hvorfor tror du så, at …?" contrast form, and none had a follow-up probe. The SIRI booklet requires probes, and the SIRI video shows one after almost every answer.
- **Rewritten questions:** an agent reworded the questions into the official forms and added 5 contrast questions and 4 position questions, for 30 in total. It also gave each question a probe with its own model answer.
- **Code:**
  - `FollowUp.followUp?` in `/src/content/speaking/topic.ts`, now in `spokenTexts` and checked by the validator, with a test;
  - `/scripts/speaking-audio.mjs` records the probes;
  - `QuestionCard` in `/app/(tabs)/speaking.tsx` shows the probe under "The examiner probes", listening-first.
- **Audio:** 95 clips recorded and uploaded.
- **Reveal all text:** `RevealAllFab` in `/src/ui/speaking/Listening.tsx`, backed by an unsaved `revealAll` flag in `/src/speaking/listening.ts`. It's a floating button, portalled to the page body, shown while listening practice is on:
  - on the Delprøve 1 Q&A and Example panes;
  - on Delprøve 2 runs and topic pages.

### Why
The exam's questions are built on the candidate's own words, and the probes are where an answer without a reason loses marks. The "reveal all" button turns a listening drill into a reading review in one tap.

### What worked
I checked the production build, served on the signed-in origin. The probes render. The floating button reveals every question and probe, then hides them again. 957 tests pass.

### What didn't work
The first attempt to load the production build hit the server before it had started. The navigation "ended without loading a page"; a retry worked.

### What I learned
A simple anchoring check ("does the question start with Du sagde …, and is the hook in the talk?") quickly showed which prepared questions an examiner could actually ask.

### What was tricky
The floating button needed a portal, because react-native-web's ScrollView traps `position: fixed`.

### What warrants review
- The button's position above the tab bar on small phones.
- The two backup questions (falling membership, Store Bededag) are no longer anchored in the talk.

### Future work
Mark the 7 December 2026 day-set as used once the learner reports it.
