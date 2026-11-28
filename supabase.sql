-- Family StudyPal — complete database setup (multi-family, multi-child, multi-subject) with role-based access.
-- Safe to run again at any time: Supabase → SQL Editor → New query → paste ALL → Run (nothing highlighted).
--   parent  = monitor, controls, rewards, adds children        (sees only their own family)
--   student = practise, wishlist, ask for help, chat            (sees only their own progress)
--   no login = no access at all
-- Existing single-family data is migrated into one family automatically (first run after the upgrade).

create extension if not exists pgcrypto;

-- ============ TABLES ============
create table if not exists families (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null default 'My family'
);

create table if not exists profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('parent', 'student')),
  display_name text not null
);
alter table profiles add column if not exists avatar jsonb;
alter table profiles add column if not exists theme text;
alter table profiles add column if not exists family_id uuid references families(id) on delete cascade;
alter table profiles add column if not exists grade int check (grade between 1 and 12);
alter table profiles add column if not exists subjects text[] not null default '{}';   -- subjects a parent switched on (students)
alter table profiles add column if not exists email text;

create table if not exists attempts (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  student text not null default 'student',
  session_id text, mode text, chapter text, lesson int, question text, user_answer text, correct_answer text,
  is_correct boolean, first_try boolean, hint_used boolean, tries int, time_ms int, xp int
);
create index if not exists attempts_created_idx on attempts (created_at desc);
alter table attempts add column if not exists family_id uuid references families(id) on delete cascade;
alter table attempts add column if not exists student_id uuid references auth.users(id) on delete cascade;
alter table attempts add column if not exists subject text not null default 'math';
alter table attempts add column if not exists target_ms int;
create index if not exists attempts_student_idx on attempts (student_id, created_at desc);

-- legacy single-row control (kept only so the migration can copy it); per-child settings live in kid_control
create table if not exists control (
  id int primary key default 1 check (id = 1),
  focus_chapter text, focus_note text,
  unlocked text[] default array['ch1','ch2','ch3','ch4','ch6','ch7','ch8','ch10','ch15','ch16','ch22','ch23','ch27'],
  updated_at timestamptz default now()
);
alter table control add column if not exists updated_by text;
alter table control add column if not exists mission_points int not null default 0;
alter table control add column if not exists mission_id text;

create table if not exists kid_control (
  student_id uuid primary key references auth.users(id) on delete cascade,
  family_id uuid not null references families(id) on delete cascade,
  focus_chapter text, focus_note text,
  unlocked text[] default array['ch1','ch2','ch3','ch4','ch6','ch7','ch8','ch10','ch15','ch16','ch22','ch23','ch27'],
  mission_points int not null default 0 check (mission_points between 0 and 10000),
  mission_id text,
  updated_at timestamptz default now(),
  updated_by text
);

create table if not exists custom_questions (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  active boolean default true, chapter text not null, lesson int default 0,
  type text not null default 'input', prompt text not null, answer text not null,
  options text[], steps text[], visual jsonb
);
alter table custom_questions add column if not exists source text not null default 'parent';
alter table custom_questions add column if not exists status text not null default 'approved';
alter table custom_questions add column if not exists created_by text;
alter table custom_questions add column if not exists reviewed_by text;
alter table custom_questions add column if not exists difficulty int check (difficulty between 1 and 3);
alter table custom_questions add column if not exists family_id uuid references families(id) on delete cascade;
alter table custom_questions add column if not exists student_id uuid references auth.users(id) on delete cascade;   -- null = every child in the family
alter table custom_questions add column if not exists subject text not null default 'math';
alter table custom_questions add column if not exists grade int check (grade between 1 and 12);
alter table custom_questions add column if not exists target_time_sec int check (target_time_sec between 5 and 900);
alter table custom_questions add column if not exists source_ref text;

-- dynamic chapter maps for new subjects & grades (imported from NotebookLM Prompt C)
create table if not exists subject_chapters (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  family_id uuid references families(id) on delete cascade,
  subject text not null check (subject in ('math','arabic','social','science','english','german')),
  grade int not null check (grade between 1 and 12),
  chapter_id text not null,
  num int not null default 1,
  term int not null default 1,
  icon text not null default '📘',
  title text not null,
  lessons text[] not null default '{}',
  unique (family_id, subject, grade, chapter_id)
);

create table if not exists milestones (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  title text not null, points int not null check (points > 0), max_egp int not null check (max_egp > 0), active boolean default true
);
alter table milestones add column if not exists family_id uuid references families(id) on delete cascade;

create table if not exists wishlist (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  milestone_id bigint references milestones(id) on delete set null,
  title text not null check (char_length(title) between 1 and 80),
  url text check (url is null or url ~* '^https?://'),
  price_egp numeric(10,2) not null check (price_egp > 0),
  status text not null default 'pending' check (status in ('pending','wished','claimed','approved','delivered','rejected')),
  parent_note text, updated_at timestamptz default now()
);
alter table wishlist add column if not exists updated_by text;
alter table wishlist add column if not exists family_id uuid references families(id) on delete cascade;
alter table wishlist add column if not exists student_id uuid references auth.users(id) on delete cascade;

create table if not exists messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sender_name text, sender_role text,
  kind text not null default 'text',
  body text check (body is null or char_length(body) <= 500),
  gift_points int not null default 0,
  badge jsonb, read_at timestamptz
);
create index if not exists messages_created_idx on messages (created_at desc);
alter table messages drop constraint if exists messages_kind_check;
alter table messages add constraint messages_kind_check check (kind in ('text', 'gift', 'badge', 'deduct'));
alter table messages drop constraint if exists messages_gift_points_check;
alter table messages add constraint messages_gift_points_check check (gift_points between -5000 and 5000);
alter table messages add column if not exists family_id uuid references families(id) on delete cascade;
alter table messages add column if not exists to_student uuid references auth.users(id) on delete cascade;   -- who a gift / badge / deduction is for

create table if not exists problem_images (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  uploaded_by text, path text not null unique, chapter text, lesson int,
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'new' check (status in ('new', 'used'))
);
create index if not exists problem_images_created_idx on problem_images (created_at desc);
alter table problem_images add column if not exists ai_status text not null default 'none';
alter table problem_images add column if not exists ai_error text;
alter table problem_images add column if not exists source text not null default 'parent';
alter table problem_images add column if not exists difficulty int check (difficulty between 1 and 3);
alter table problem_images add column if not exists help_status text not null default 'none';
alter table problem_images add column if not exists help_note text;
alter table problem_images add column if not exists problem_text text;
alter table problem_images add column if not exists family_id uuid references families(id) on delete cascade;
alter table problem_images add column if not exists student_id uuid references auth.users(id) on delete cascade;
alter table problem_images add column if not exists subject text not null default 'math';
alter table custom_questions add column if not exists photo_id bigint references problem_images(id) on delete set null;

create table if not exists problem_solutions (
  photo_id bigint primary key references problem_images(id) on delete cascade,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  answer text, steps text[], visual jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  made_by text, reviewed_by text
);
alter table problem_solutions add column if not exists family_id uuid references families(id) on delete cascade;

-- ============ HELPERS ============
create or replace function public.app_role() returns text language sql stable security definer set search_path = public as $$
  select role from profiles where user_id = auth.uid();
$$;
create or replace function public.app_name() returns text language sql stable security definer set search_path = public as $$
  select display_name from profiles where user_id = auth.uid();
$$;
create or replace function public.my_family() returns uuid language sql stable security definer set search_path = public as $$
  select family_id from profiles where user_id = auth.uid();
$$;
-- true if p is a child in the caller's family
create or replace function public.is_my_kid(p uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where user_id = p and role = 'student' and family_id = public.my_family() and public.my_family() is not null);
$$;
revoke all on function public.app_role() from public;   grant execute on function public.app_role() to authenticated;
revoke all on function public.app_name() from public;   grant execute on function public.app_name() to authenticated;
revoke all on function public.my_family() from public;  grant execute on function public.my_family() to authenticated;
revoke all on function public.is_my_kid(uuid) from public; grant execute on function public.is_my_kid(uuid) to authenticated;

-- ============ ONE-TIME MIGRATION: old single-family data → one family ============
do $$
declare fam uuid; kid uuid;
begin
  if exists (select 1 from profiles where family_id is null) then
    select family_id into fam from profiles where family_id is not null limit 1;
    if fam is null then insert into families (name) values ('My family') returning id into fam; end if;
    update profiles set family_id = fam where family_id is null;
    select user_id into kid from profiles where role = 'student' and family_id = fam order by user_id limit 1;
    update profiles set grade = coalesce(grade, 6), subjects = case when subjects = '{}' then array['math'] else subjects end where role = 'student' and family_id = fam;
    update attempts set family_id = fam where family_id is null;
    update attempts set student_id = kid where student_id is null and kid is not null;
    update custom_questions set family_id = fam where family_id is null;
    update milestones set family_id = fam where family_id is null;
    update wishlist set family_id = fam where family_id is null;
    update wishlist set student_id = kid where student_id is null and kid is not null;
    update messages set family_id = fam where family_id is null;
    update messages set to_student = kid where to_student is null and kind <> 'text' and kid is not null;
    update problem_images set family_id = fam where family_id is null;
    update problem_images set student_id = kid where student_id is null and source = 'student' and kid is not null;
    update problem_solutions set family_id = fam where family_id is null;
    if kid is not null then
      insert into kid_control (student_id, family_id, focus_chapter, focus_note, unlocked, mission_points, mission_id)
      select kid, fam, focus_chapter, focus_note, coalesce(unlocked, array['ch1','ch2','ch3','ch4','ch6','ch7','ch8','ch10','ch15','ch16','ch22','ch23','ch27']), coalesce(mission_points, 0), mission_id
      from control where id = 1
      on conflict (student_id) do nothing;
    end if;
  end if;
end $$;
-- photos and parent questions made before v3 belong to the family's first child
update problem_images p set student_id = (select user_id from profiles k where k.role = 'student' and k.family_id = p.family_id order by user_id limit 1) where student_id is null;
update custom_questions q set student_id = (select user_id from profiles k where k.role = 'student' and k.family_id = q.family_id order by user_id limit 1) where student_id is null;
update profiles p set email = u.email from auth.users u where u.id = p.user_id and p.email is null;

-- ============ POINTS (per child) ============
drop function if exists public.student_points();
drop function if exists public.student_points_spent();
-- p = the child (default: the caller). Parents may ask about their own children only.
create or replace function public.student_points(p uuid default null) returns bigint language plpgsql stable security definer set search_path = public as $$
declare k uuid := coalesce(p, auth.uid());
begin
  if not (k = auth.uid() or public.is_my_kid(k)) then return 0; end if;
  return coalesce((select sum(xp) from attempts where student_id = k), 0)
       + coalesce((select sum(gift_points) from messages where kind in ('gift', 'deduct') and to_student = k), 0);
end $$;
create or replace function public.student_points_spent(p uuid default null) returns bigint language plpgsql stable security definer set search_path = public as $$
declare k uuid := coalesce(p, auth.uid());
begin
  if not (k = auth.uid() or public.is_my_kid(k)) then return 0; end if;
  return coalesce((select sum(m.points) from wishlist w join milestones m on m.id = w.milestone_id where w.student_id = k and w.status in ('claimed', 'approved', 'delivered')), 0);
end $$;
revoke all on function public.student_points(uuid) from public, anon;       grant execute on function public.student_points(uuid) to authenticated;
revoke all on function public.student_points_spent(uuid) from public, anon; grant execute on function public.student_points_spent(uuid) to authenticated;

-- parent edits a child's name / grade / subjects (children cannot change these themselves)
create or replace function public.set_kid(p_kid uuid, p_name text default null, p_grade int default null, p_subjects text[] default null) returns void language plpgsql security definer set search_path = public as $$
begin
  if public.app_role() <> 'parent' or not public.is_my_kid(p_kid) then raise exception 'Not your child'; end if;
  update profiles set display_name = coalesce(nullif(trim(p_name), ''), display_name), grade = coalesce(p_grade, grade),
    subjects = coalesce((select array_agg(s) from unnest(p_subjects) s where s in ('math','arabic','social','science','english','german')), case when p_subjects is null then subjects else '{}' end)
  where user_id = p_kid;
end $$;
revoke all on function public.set_kid(uuid, text, int, text[]) from public, anon; grant execute on function public.set_kid(uuid, text, int, text[]) to authenticated;

-- ============ STAMPS (family / child filled in by the database, never trusted from the browser) ============
create or replace function stamp_family_student() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if public.my_family() is not null then new.family_id := public.my_family(); end if;    -- service-role inserts keep the value they set
  if public.app_role() = 'student' then new.student_id := auth.uid();
  elsif new.student_id is not null and public.app_role() = 'parent' and not public.is_my_kid(new.student_id) then raise exception 'Not your child';
  end if;
  return new;
end $$;
create or replace function stamp_family() returns trigger language plpgsql security definer set search_path = public as $$
begin if public.my_family() is not null then new.family_id := public.my_family(); end if; return new; end $$;

drop trigger if exists attempts_stamp on attempts;            create trigger attempts_stamp before insert on attempts for each row execute function stamp_family_student();
drop trigger if exists milestones_stamp on milestones;        create trigger milestones_stamp before insert on milestones for each row execute function stamp_family();

-- messages: sender + family stamped; only parents send gifts/badges/deductions, and only to their own child
create or replace function messages_stamp() returns trigger language plpgsql security definer set search_path = public as $$
declare bal bigint;
begin
  new.sender_id := auth.uid(); new.sender_name := public.app_name(); new.sender_role := public.app_role(); new.read_at := null; new.family_id := public.my_family();
  if new.sender_role is null then raise exception 'No access'; end if;
  if new.sender_role <> 'parent' and (new.kind <> 'text' or new.gift_points <> 0 or new.badge is not null) then raise exception 'Only parents can send gifts and badges'; end if;
  if new.kind = 'text' then new.gift_points := 0; new.badge := null; if coalesce(trim(new.body), '') = '' then raise exception 'Empty message'; end if; end if;
  if new.kind <> 'text' and (new.to_student is null or not public.is_my_kid(new.to_student)) then raise exception 'Choose which child this is for'; end if;
  if new.kind = 'gift' and new.gift_points <= 0 then raise exception 'A gift needs points'; end if;
  if new.kind = 'deduct' then
    if new.gift_points >= 0 then raise exception 'A deduction must be a negative number of points'; end if;
    if coalesce(trim(new.body), '') = '' then raise exception 'Please write a reason for the deduction'; end if;
    bal := public.student_points(new.to_student) - public.student_points_spent(new.to_student);
    if bal + new.gift_points < 0 then raise exception 'Only % points to spend', bal; end if;
    new.badge := null;
  end if;
  if new.kind = 'badge' and (new.badge is null or coalesce(new.badge->>'title', '') = '') then raise exception 'A badge needs a title'; end if;
  return new;
end $$;
drop trigger if exists messages_stamp on messages;
create trigger messages_stamp before insert on messages for each row execute function messages_stamp();

-- wishlist rules (price ≤ milestone EGP; only parents set goals) + family/child stamps
create or replace function wishlist_check_price() returns trigger language plpgsql security definer set search_path = public as $$
declare cap int;
begin
  if tg_op = 'INSERT' then
    if public.my_family() is not null then new.family_id := public.my_family(); end if;
    if public.app_role() = 'student' then new.student_id := auth.uid(); end if;
  end if;
  if coalesce(public.app_role(), '') <> 'parent' then
    if tg_op = 'INSERT' and new.milestone_id is not null then raise exception 'Only a parent can set the goal'; end if;
    if tg_op = 'UPDATE' then
      if new.milestone_id is distinct from old.milestone_id then raise exception 'Only a parent can change the goal'; end if;
      if (new.title, new.url, new.price_egp) is distinct from (old.title, old.url, old.price_egp) and old.status not in ('pending', 'wished') then raise exception 'This wish can no longer be edited'; end if;
      if new.price_egp <> old.price_egp and new.milestone_id is not null then new.milestone_id := null; new.status := 'pending'; end if;
    end if;
  end if;
  if new.milestone_id is null then
    if new.status not in ('pending', 'rejected') then raise exception 'Set a milestone first'; end if;
  else
    select max_egp into cap from milestones where id = new.milestone_id and family_id = new.family_id;
    if cap is null then raise exception 'Milestone not found'; end if;
    if new.price_egp > cap then raise exception 'Price % EGP is more than this milestone allows (% EGP)', new.price_egp, cap; end if;
  end if;
  new.updated_at := now(); new.updated_by := public.app_name();
  return new;
end $$;
drop trigger if exists wishlist_price on wishlist;
create trigger wishlist_price before insert or update on wishlist for each row execute function wishlist_check_price();

create or replace function kid_control_stamp() returns trigger language plpgsql security definer set search_path = public as $$
begin new.updated_at := now(); new.updated_by := public.app_name(); if public.my_family() is not null then new.family_id := public.my_family(); end if; return new; end $$;
drop trigger if exists kid_control_stamp on kid_control;
create trigger kid_control_stamp before insert or update on kid_control for each row execute function kid_control_stamp();

create or replace function custom_questions_stamp() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    new.created_by := coalesce(new.created_by, public.app_name());
    if public.my_family() is not null then new.family_id := public.my_family(); end if;
    if new.student_id is not null and not public.is_my_kid(new.student_id) then new.student_id := null; end if;
  end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status then new.reviewed_by := public.app_name(); end if;
  return new;
end $$;
drop trigger if exists custom_questions_stamp on custom_questions;
create trigger custom_questions_stamp before insert or update on custom_questions for each row execute function custom_questions_stamp();

create or replace function problem_images_stamp() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.uploaded_by := public.app_name();
  if public.my_family() is not null then new.family_id := public.my_family(); end if;
  if public.app_role() = 'student' then
    new.source := 'student'; new.student_id := auth.uid(); new.help_status := 'waiting'; new.status := 'new'; new.ai_status := 'none';
    if new.path not like new.family_id::text || '/student/' || auth.uid()::text || '/%' then raise exception 'Bad path'; end if;
  elsif new.student_id is not null and not public.is_my_kid(new.student_id) then new.student_id := null;
  end if;
  return new;
end $$;
drop trigger if exists problem_images_stamp on problem_images;
create trigger problem_images_stamp before insert on problem_images for each row execute function problem_images_stamp();

create or replace function problem_solutions_sync() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if new.family_id is null then select family_id into new.family_id from problem_images where id = new.photo_id; end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status then new.reviewed_by := coalesce(public.app_name(), new.reviewed_by); end if;
  update problem_images set help_status = case new.status when 'approved' then 'answered' when 'rejected' then 'declined' else 'waiting' end where id = new.photo_id and source = 'student';
  return new;
end $$;
drop trigger if exists problem_solutions_sync on problem_solutions;
create trigger problem_solutions_sync before insert or update on problem_solutions for each row execute function problem_solutions_sync();

-- ============ ROW LEVEL SECURITY (everything is scoped to the caller's family) ============
alter table families enable row level security;
alter table profiles enable row level security;
alter table attempts enable row level security;
alter table control enable row level security;
alter table kid_control enable row level security;
alter table custom_questions enable row level security;
alter table milestones enable row level security;
alter table wishlist enable row level security;
alter table messages enable row level security;
alter table problem_images enable row level security;
alter table problem_solutions enable row level security;
alter table subject_chapters enable row level security;

-- drop every older policy so nothing family-blind survives
do $$ declare r record; begin
  for r in select policyname, tablename from pg_policies where schemaname = 'public'
    and tablename in ('families','profiles','attempts','control','kid_control','custom_questions','milestones','wishlist','messages','problem_images','problem_solutions','subject_chapters')
  loop execute format('drop policy if exists %I on public.%I', r.policyname, r.tablename); end loop;
end $$;

drop trigger if exists subject_chapters_stamp on subject_chapters;
create trigger subject_chapters_stamp before insert on subject_chapters for each row execute function stamp_family();
create policy "fam chapters read" on subject_chapters for select to authenticated using (family_id = public.my_family());
create policy "fam chapters manage" on subject_chapters for all to authenticated using (public.app_role() = 'parent' and family_id = public.my_family()) with check (public.app_role() = 'parent');

create policy "fam families read" on families for select to authenticated using (id = public.my_family());
create policy "fam families rename" on families for update to authenticated using (id = public.my_family() and public.app_role() = 'parent') with check (id = public.my_family());

create policy "fam profiles read" on profiles for select to authenticated using (family_id = public.my_family());
create policy "fam profiles self update" on profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on profiles from authenticated, anon;
grant update (avatar, theme) on profiles to authenticated;

create policy "fam attempts insert" on attempts for insert to authenticated with check (public.app_role() in ('student', 'parent'));
create policy "fam attempts read" on attempts for select to authenticated using (public.app_role() = 'parent' and family_id = public.my_family());
create policy "fam attempts delete" on attempts for delete to authenticated using (public.app_role() = 'parent' and family_id = public.my_family());

create policy "fam control none" on control for select to authenticated using (false);   -- legacy table, no longer used

create policy "fam kidctl read" on kid_control for select to authenticated using (student_id = auth.uid() or (public.app_role() = 'parent' and family_id = public.my_family()));
create policy "fam kidctl write" on kid_control for all to authenticated using (public.app_role() = 'parent' and family_id = public.my_family()) with check (public.app_role() = 'parent' and public.is_my_kid(student_id));

create policy "fam questions read" on custom_questions for select to authenticated using (family_id = public.my_family() and (public.app_role() = 'parent' or (status = 'approved' and active and (student_id is null or student_id = auth.uid()))));
create policy "fam questions manage" on custom_questions for all to authenticated using (public.app_role() = 'parent' and family_id = public.my_family()) with check (public.app_role() = 'parent');

create policy "fam milestones read" on milestones for select to authenticated using (family_id = public.my_family());
create policy "fam milestones manage" on milestones for all to authenticated using (public.app_role() = 'parent' and family_id = public.my_family()) with check (public.app_role() = 'parent');

create policy "fam wishlist read" on wishlist for select to authenticated using (family_id = public.my_family() and (public.app_role() = 'parent' or student_id = auth.uid()));
create policy "fam wishlist student add" on wishlist for insert to authenticated with check (public.app_role() = 'student' and status = 'pending' and milestone_id is null);
create policy "fam wishlist student edit" on wishlist for update to authenticated using (public.app_role() = 'student' and student_id = auth.uid() and status in ('pending','wished','claimed')) with check (status in ('pending','wished','claimed'));
create policy "fam wishlist student remove" on wishlist for delete to authenticated using (public.app_role() = 'student' and student_id = auth.uid() and status in ('pending','wished'));
create policy "fam wishlist parent" on wishlist for all to authenticated using (public.app_role() = 'parent' and family_id = public.my_family()) with check (public.app_role() = 'parent');

create policy "fam messages read" on messages for select to authenticated using (family_id = public.my_family());
create policy "fam messages send" on messages for insert to authenticated with check (public.app_role() is not null);
create policy "fam messages mark read" on messages for update to authenticated using (family_id = public.my_family() and sender_id <> auth.uid()) with check (sender_id <> auth.uid());
create policy "fam messages delete" on messages for delete to authenticated using (public.app_role() = 'parent' and family_id = public.my_family());
revoke update on messages from authenticated, anon;
grant update (read_at) on messages to authenticated;

create policy "fam problems parent" on problem_images for all to authenticated using (public.app_role() = 'parent' and family_id = public.my_family()) with check (public.app_role() = 'parent');
create policy "fam problems student add" on problem_images for insert to authenticated with check (public.app_role() = 'student');
create policy "fam problems student read" on problem_images for select to authenticated using (public.app_role() = 'student' and student_id = auth.uid());

create policy "fam solutions parent" on problem_solutions for all to authenticated using (public.app_role() = 'parent' and family_id = public.my_family()) with check (public.app_role() = 'parent');
create policy "fam solutions student read" on problem_solutions for select to authenticated using (status = 'approved' and exists (select 1 from problem_images i where i.id = photo_id and i.student_id = auth.uid()));

-- ============ PHOTO STORAGE (private; new files live under <family id>/...) ============
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('problems', 'problems', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
do $$ declare r record; begin
  for r in select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects' and policyname like 'problems %'
  loop execute format('drop policy if exists %I on storage.objects', r.policyname); end loop;
end $$;
-- read: any photo that belongs to my family (parents) / my own photo (child) — older files without the family prefix still work
create policy "problems family read" on storage.objects for select to authenticated using (bucket_id = 'problems' and exists (
  select 1 from public.problem_images i where i.path = name and i.family_id = public.my_family() and (public.app_role() = 'parent' or i.student_id = auth.uid())));
create policy "problems parent upload" on storage.objects for insert to authenticated with check (bucket_id = 'problems' and public.app_role() = 'parent' and name like public.my_family()::text || '/%');
create policy "problems student upload" on storage.objects for insert to authenticated with check (bucket_id = 'problems' and public.app_role() = 'student' and name like public.my_family()::text || '/student/' || auth.uid()::text || '/%');
create policy "problems parent delete" on storage.objects for delete to authenticated using (bucket_id = 'problems' and public.app_role() = 'parent' and exists (
  select 1 from public.problem_images i where i.path = name and i.family_id = public.my_family()));

-- ============ REALTIME ============
do $$ begin alter publication supabase_realtime add table attempts; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table wishlist; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table messages; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table problem_images; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table problem_solutions; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table kid_control; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table profiles; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table subject_chapters; exception when duplicate_object then null; end $$;

-- ============ STARTER MILESTONES (per family) ============
insert into milestones (title, points, max_egp, family_id)
select v.t, v.p, v.e, f.id from families f
cross join (values ('🥉 Bronze', 500, 50), ('🥈 Silver', 1000, 100), ('🥇 Gold', 2500, 300), ('💎 Diamond', 5000, 700)) v(t, p, e)
where not exists (select 1 from milestones m where m.family_id = f.id);

-- ============ CHECK ============
select (select count(*) from families) as families, (select count(*) from profiles where role = 'parent') as parents,
       (select count(*) from profiles where role = 'student') as children, (select count(*) from kid_control) as child_settings;
