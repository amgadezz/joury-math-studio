-- Joury's Math Studio — run once in Supabase → SQL Editor → New query → Run

create table if not exists attempts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  student text not null default 'joury',
  session_id text,
  mode text,                -- practice | mock | mistakes
  chapter text,
  lesson int,
  question text,
  user_answer text,
  correct_answer text,
  is_correct boolean,       -- final result (after retry)
  first_try boolean,        -- correct on first attempt with no hint
  hint_used boolean,
  tries int,
  time_ms int,
  xp int
);
create index if not exists attempts_created_idx on attempts (created_at desc);

create table if not exists control (
  id int primary key default 1 check (id = 1),
  focus_chapter text,
  focus_note text,
  unlocked text[] default array['ch1','ch2','ch3','ch4','ch6','ch7','ch8','ch10','ch15','ch16','ch22','ch23','ch27'],
  updated_at timestamptz default now()
);
insert into control (id) values (1) on conflict do nothing;

create table if not exists custom_questions (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  active boolean default true,
  chapter text not null,
  lesson int default 0,
  type text not null default 'input',   -- input | mcq
  prompt text not null,
  answer text not null,
  options text[],
  steps text[],
  visual jsonb
);

-- Row Level Security: the student app (anon) can only INSERT attempts and READ control/questions.
-- Only the signed-in parent (authenticated) can read attempts and change control/questions.
alter table attempts enable row level security;
alter table control enable row level security;
alter table custom_questions enable row level security;

drop policy if exists "student inserts attempts" on attempts;
create policy "student inserts attempts" on attempts for insert to anon, authenticated with check (true);
drop policy if exists "parent reads attempts" on attempts;
create policy "parent reads attempts" on attempts for select to authenticated using (true);
drop policy if exists "parent deletes attempts" on attempts;
create policy "parent deletes attempts" on attempts for delete to authenticated using (true);

drop policy if exists "anyone reads control" on control;
create policy "anyone reads control" on control for select to anon, authenticated using (true);
drop policy if exists "parent updates control" on control;
create policy "parent updates control" on control for update to authenticated using (true) with check (true);

drop policy if exists "anyone reads questions" on custom_questions;
create policy "anyone reads questions" on custom_questions for select to anon, authenticated using (true);
drop policy if exists "parent writes questions" on custom_questions;
create policy "parent writes questions" on custom_questions for all to authenticated using (true) with check (true);

-- Realtime: push new attempts to the parent monitor instantly
do $$ begin
  alter publication supabase_realtime add table attempts;
exception when duplicate_object then null; end $$;

-- IMPORTANT: Authentication → Sign In / Providers → turn OFF "Allow new users to sign up"
-- after creating the parent user (Authentication → Users → Add user), so nobody else can sign up.
