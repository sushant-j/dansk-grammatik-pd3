-- Skema: a learner's own PD3 oral topic (Delprøve 1) and its recorded audio.
--
-- Additive only: one new table and one private storage bucket; nothing in
-- 0001–0004 changes.

-- ── Speaking items: one prepared topic per row ─────────────────────────────
-- A prepared monologue is personal, and the repo is public and the web build
-- a static bundle, so the topic lives here instead, readable only by its
-- owner. There is no insert/update/delete policy: only the upload script
-- (scripts/upload-speaking.mjs, using the secret key, which bypasses
-- row-level security) writes rows.
create table public.speaking_items (
  id         text primary key,
  -- The SpeakingTopic (src/content/speaking/topic.ts), plus `audio`: spoken
  -- text → object path in the speaking-audio bucket.
  content    jsonb not null,
  owner      uuid not null references auth.users (id) on delete cascade,
  updated_at timestamptz not null default now()
);

alter table public.speaking_items enable row level security;
create policy "owners: read own speaking topics" on public.speaking_items
  for select to authenticated
  using (owner = (select auth.uid()));

-- ── Audio: private bucket, one folder per owner ─────────────────────────────
-- Objects are stored as `<owner uuid>/<hash>.mp3`. A signed-in user can read
-- (and so create signed URLs for) objects in their own folder only; writes
-- come from the upload script with the secret key.
insert into storage.buckets (id, name, public)
values ('speaking-audio', 'speaking-audio', false)
on conflict (id) do nothing;

create policy "owners: read own speaking audio" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'speaking-audio'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
