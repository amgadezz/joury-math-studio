-- Joury's Math Studio — complete database setup with role-based access (RBAC).
-- Safe to run again at any time: Supabase → SQL Editor → New query → paste all → Run.
-- Roles:  parent  = monitor, controls, rewards (Dad and Mom accounts)
--         student = practise, save answers, manage own wishlist (Joury)
--         no login = no access at all
-- After running, assign roles with supabase-roles.sql.

-- ============ TABLES ============
create table if not exists profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('parent', 'student')),
  display_name text not null
);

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
alter table control add column if not exists updated_by text;
alter table control add column if not exists mission_points int not null default 0 check (mission_points between 0 and 10000);
alter table control add column if not exists mission_id text;   -- new id each time a mission is sent, so each mission pays out once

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

create table if not exists milestones (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  title text not null,
  points int not null check (points > 0),
  max_egp int not null check (max_egp > 0),
  active boolean default true
);

create table if not exists wishlist (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  milestone_id bigint references milestones(id) on delete set null,   -- null = waiting for a parent to set the goal
  title text not null check (char_length(title) between 1 and 80),
  url text check (url is null or url ~* '^https?://'),
  price_egp numeric(10,2) not null check (price_egp > 0),
  status text not null default 'pending' check (status in ('pending','wished','claimed','approved','delivered','rejected')),
  parent_note text,
  updated_at timestamptz default now()
);
alter table wishlist add column if not exists updated_by text;

-- Family messages: chat + gifts (bonus points) + badges. Only parents may send gifts/badges.
create table if not exists messages (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  sender_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sender_name text,
  sender_role text,
  kind text not null default 'text' check (kind in ('text', 'gift', 'badge')),
  body text check (body is null or char_length(body) <= 500),
  gift_points int not null default 0 check (gift_points between 0 and 5000),
  badge jsonb,                       -- {"icon":"🏆","title":"Math Champion"}
  read_at timestamptz
);
create index if not exists messages_created_idx on messages (created_at desc);
-- allow "deduct" messages (negative points), added after the table was first created
alter table messages drop constraint if exists messages_kind_check;
alter table messages add constraint messages_kind_check check (kind in ('text', 'gift', 'badge', 'deduct'));
alter table messages drop constraint if exists messages_gift_points_check;
alter table messages add constraint messages_gift_points_check check (gift_points between -5000 and 5000);

-- Photos of workbook problems that need attention (parents only; source material for new questions)
create table if not exists problem_images (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  uploaded_by text,
  path text not null unique,          -- object path in the private "problems" storage bucket
  chapter text,
  lesson int,
  note text check (note is null or char_length(note) <= 500),
  status text not null default 'new' check (status in ('new', 'used'))
);
create index if not exists problem_images_created_idx on problem_images (created_at desc);
alter table problem_images add column if not exists ai_status text not null default 'none' check (ai_status in ('none', 'processing', 'done', 'error'));
alter table problem_images add column if not exists ai_error text;
-- Joury can also send problems ("Ask for help"); the AI solves them and a parent approves before she sees the answer
alter table problem_images add column if not exists source text not null default 'parent' check (source in ('parent', 'student'));
alter table problem_images add column if not exists difficulty int check (difficulty between 1 and 3);
alter table problem_images add column if not exists help_status text not null default 'none' check (help_status in ('none', 'waiting', 'answered', 'declined'));
alter table problem_images add column if not exists help_note text;
alter table problem_images add column if not exists problem_text text;     -- the AI's transcription of the problem (safe for Joury to see)

-- the ANSWER lives in its own table: Joury can read a row only once a parent has approved it
create table if not exists problem_solutions (
  photo_id bigint primary key references problem_images(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  answer text,
  steps text[],
  visual jsonb,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  made_by text,
  reviewed_by text
);

-- parent-added questions: manual ones are approved straight away; AI ones from photos wait for a parent's review
alter table custom_questions add column if not exists source text not null default 'parent' check (source in ('parent', 'photo-ai'));
alter table custom_questions add column if not exists status text not null default 'approved' check (status in ('review', 'approved', 'rejected'));
alter table custom_questions add column if not exists photo_id bigint references problem_images(id) on delete set null;
alter table custom_questions add column if not exists created_by text;
alter table custom_questions add column if not exists reviewed_by text;
alter table custom_questions add column if not exists difficulty int check (difficulty between 1 and 3);   -- 1 easy, 2 medium, 3 challenge

alter table profiles add column if not exists avatar jsonb;
alter table profiles add column if not exists theme text;

-- ============ ROLE HELPERS ============
create or replace function public.app_role() returns text language sql stable security definer set search_path = public as $$
  select role from profiles where user_id = auth.uid();
$$;
create or replace function public.app_name() returns text language sql stable security definer set search_path = public as $$
  select display_name from profiles where user_id = auth.uid();
$$;
revoke all on function public.app_role() from public;  grant execute on function public.app_role() to authenticated;
revoke all on function public.app_name() from public;  grant execute on function public.app_name() to authenticated;

-- Joury's total points without exposing her answers
create or replace function public.student_points() returns bigint language sql stable security definer set search_path = public as $$
  select case when public.app_role() is null then 0
    else (select coalesce(sum(xp), 0) from attempts) + (select coalesce(sum(gift_points), 0) from messages where kind in ('gift', 'deduct')) end;
$$;
-- points already spent on claimed / approved / delivered wishes
create or replace function public.student_points_spent() returns bigint language sql stable security definer set search_path = public as $$
  select coalesce(sum(m.points), 0) from wishlist w join milestones m on m.id = w.milestone_id where w.status in ('claimed', 'approved', 'delivered');
$$;
revoke all on function public.student_points_spent() from public, anon;
grant execute on function public.student_points_spent() to authenticated;

-- stamp sender + block students from sending gifts/badges
create or replace function messages_stamp() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.sender_id := auth.uid(); new.sender_name := public.app_name(); new.sender_role := public.app_role(); new.read_at := null;
  if new.sender_role is null then raise exception 'No access'; end if;
  if new.sender_role <> 'parent' and (new.kind <> 'text' or new.gift_points <> 0 or new.badge is not null) then raise exception 'Only parents can send gifts and badges'; end if;
  if new.kind = 'text' then new.gift_points := 0; new.badge := null; if coalesce(trim(new.body), '') = '' then raise exception 'Empty message'; end if; end if;
  if new.kind = 'gift' and new.gift_points <= 0 then raise exception 'A gift needs points'; end if;
  if new.kind = 'deduct' then
    if new.gift_points >= 0 then raise exception 'A deduction must be a negative number of points'; end if;
    if coalesce(trim(new.body), '') = '' then raise exception 'Please write a reason for the deduction'; end if;
    if public.student_points() - public.student_points_spent() + new.gift_points < 0 then
      raise exception 'Joury only has % points to spend', public.student_points() - public.student_points_spent();
    end if;
    new.badge := null;
  end if;
  if new.kind = 'badge' and (new.badge is null or coalesce(new.badge->>'title', '') = '') then raise exception 'A badge needs a title'; end if;
  return new;
end $$;
drop trigger if exists messages_stamp on messages;
create trigger messages_stamp before insert on messages for each row execute function messages_stamp();
revoke all on function public.student_points() from public, anon;
grant execute on function public.student_points() to authenticated;

-- ============ WISHLIST RULES (server-side) ============
create or replace function wishlist_check_price() returns trigger language plpgsql security definer set search_path = public as $$
declare cap int;
begin
  if coalesce(public.app_role(), '') <> 'parent' then
    if tg_op = 'INSERT' and new.milestone_id is not null then raise exception 'Only a parent can set the goal'; end if;
    if tg_op = 'UPDATE' then
      if new.milestone_id is distinct from old.milestone_id then raise exception 'Only a parent can change the goal'; end if;
      if (new.title, new.url, new.price_egp) is distinct from (old.title, old.url, old.price_egp) and old.status not in ('pending', 'wished') then
        raise exception 'This wish can no longer be edited';
      end if;
      if new.price_egp <> old.price_egp and new.milestone_id is not null then   -- price changed: parent must re-set the goal
        new.milestone_id := null; new.status := 'pending';
      end if;
    end if;
  end if;
  if new.milestone_id is null then
    if new.status not in ('pending', 'rejected') then raise exception 'Set a milestone first'; end if;
  else
    select max_egp into cap from milestones where id = new.milestone_id;
    if cap is null then raise exception 'Milestone not found'; end if;
    if new.price_egp > cap then raise exception 'Price % EGP is more than this milestone allows (% EGP)', new.price_egp, cap; end if;
  end if;
  new.updated_at := now();
  new.updated_by := public.app_name();
  return new;
end $$;
drop trigger if exists wishlist_price on wishlist;
create trigger wishlist_price before insert or update on wishlist for each row execute function wishlist_check_price();

create or replace function control_stamp() returns trigger language plpgsql security definer set search_path = public as $$
begin new.updated_at := now(); new.updated_by := public.app_name(); return new; end $$;
drop trigger if exists control_stamp on control;
create trigger control_stamp before update on control for each row execute function control_stamp();

-- ============ ROW LEVEL SECURITY ============
alter table profiles enable row level security;
alter table attempts enable row level security;
alter table control enable row level security;
alter table custom_questions enable row level security;
alter table milestones enable row level security;
alter table wishlist enable row level security;
alter table messages enable row level security;

-- messages: every family member reads the family thread and can send; you can only mark OTHER people's messages as read; parents may delete
drop policy if exists "rbac messages read" on messages;
create policy "rbac messages read" on messages for select to authenticated using (public.app_role() is not null);
drop policy if exists "rbac messages send" on messages;
create policy "rbac messages send" on messages for insert to authenticated with check (public.app_role() is not null);
drop policy if exists "rbac messages mark read" on messages;
create policy "rbac messages mark read" on messages for update to authenticated using (public.app_role() is not null and sender_id <> auth.uid()) with check (sender_id <> auth.uid());
drop policy if exists "rbac messages delete" on messages;
create policy "rbac messages delete" on messages for delete to authenticated using (public.app_role() = 'parent');
revoke update on messages from authenticated, anon;
grant update (read_at) on messages to authenticated;

-- remove the old (pre-RBAC) policies
drop policy if exists "student inserts attempts" on attempts;
drop policy if exists "parent reads attempts" on attempts;
drop policy if exists "parent deletes attempts" on attempts;
drop policy if exists "anyone reads control" on control;
drop policy if exists "parent updates control" on control;
drop policy if exists "anyone reads questions" on custom_questions;
drop policy if exists "parent writes questions" on custom_questions;
drop policy if exists "anyone reads milestones" on milestones;
drop policy if exists "parent manages milestones" on milestones;
drop policy if exists "anyone reads wishlist" on wishlist;
drop policy if exists "student adds wish" on wishlist;
drop policy if exists "student claims wish" on wishlist;
drop policy if exists "student removes wish" on wishlist;
drop policy if exists "parent manages wishlist" on wishlist;

-- profiles: everyone sees their own row; parents see all
drop policy if exists "rbac profiles read" on profiles;
create policy "rbac profiles read" on profiles for select to authenticated using (public.app_role() is not null);   -- family members see each other's name + avatar
-- everyone may change their OWN avatar/theme, but never their role or name
drop policy if exists "rbac profiles self update" on profiles;
create policy "rbac profiles self update" on profiles for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke update on profiles from authenticated, anon;
grant update (avatar, theme) on profiles to authenticated;

-- attempts: student + parent can add; only parents can read/delete
drop policy if exists "rbac attempts insert" on attempts;
create policy "rbac attempts insert" on attempts for insert to authenticated with check (public.app_role() in ('student', 'parent'));
drop policy if exists "rbac attempts read" on attempts;
create policy "rbac attempts read" on attempts for select to authenticated using (public.app_role() = 'parent');
drop policy if exists "rbac attempts delete" on attempts;
create policy "rbac attempts delete" on attempts for delete to authenticated using (public.app_role() = 'parent');

-- control: any signed-in member reads; parents update
drop policy if exists "rbac control read" on control;
create policy "rbac control read" on control for select to authenticated using (public.app_role() is not null);
drop policy if exists "rbac control update" on control;
create policy "rbac control update" on control for update to authenticated using (public.app_role() = 'parent') with check (public.app_role() = 'parent');

-- custom questions + milestones: members read; parents manage
drop policy if exists "rbac questions read" on custom_questions;
-- Joury only ever sees APPROVED, active questions; parents see everything (including the review queue)
create policy "rbac questions read" on custom_questions for select to authenticated using (public.app_role() = 'parent' or (public.app_role() = 'student' and status = 'approved' and active));
create or replace function custom_questions_stamp() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then new.created_by := coalesce(new.created_by, public.app_name()); end if;
  if tg_op = 'UPDATE' and new.status is distinct from old.status then new.reviewed_by := public.app_name(); end if;
  return new;
end $$;
drop trigger if exists custom_questions_stamp on custom_questions;
create trigger custom_questions_stamp before insert or update on custom_questions for each row execute function custom_questions_stamp();
drop policy if exists "rbac questions manage" on custom_questions;
create policy "rbac questions manage" on custom_questions for all to authenticated using (public.app_role() = 'parent') with check (public.app_role() = 'parent');
drop policy if exists "rbac milestones read" on milestones;
create policy "rbac milestones read" on milestones for select to authenticated using (public.app_role() is not null);
drop policy if exists "rbac milestones manage" on milestones;
create policy "rbac milestones manage" on milestones for all to authenticated using (public.app_role() = 'parent') with check (public.app_role() = 'parent');

-- wishlist: members read; student adds/edits/claims/removes own open wishes; parents do everything
drop policy if exists "rbac wishlist read" on wishlist;
create policy "rbac wishlist read" on wishlist for select to authenticated using (public.app_role() is not null);
drop policy if exists "rbac wishlist student add" on wishlist;
create policy "rbac wishlist student add" on wishlist for insert to authenticated with check (public.app_role() = 'student' and status = 'pending' and milestone_id is null);
drop policy if exists "rbac wishlist student edit" on wishlist;
create policy "rbac wishlist student edit" on wishlist for update to authenticated using (public.app_role() = 'student' and status in ('pending','wished','claimed')) with check (status in ('pending','wished','claimed'));
drop policy if exists "rbac wishlist student remove" on wishlist;
create policy "rbac wishlist student remove" on wishlist for delete to authenticated using (public.app_role() = 'student' and status in ('pending','wished'));
drop policy if exists "rbac wishlist parent" on wishlist;
create policy "rbac wishlist parent" on wishlist for all to authenticated using (public.app_role() = 'parent') with check (public.app_role() = 'parent');

-- problem photos: parents only (table + private storage bucket)
alter table problem_images enable row level security;
drop policy if exists "rbac problems parent" on problem_images;
create policy "rbac problems parent" on problem_images for all to authenticated using (public.app_role() = 'parent') with check (public.app_role() = 'parent');
create or replace function problem_images_stamp() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.uploaded_by := public.app_name();
  if public.app_role() = 'student' then
    new.source := 'student'; new.help_status := 'waiting'; new.status := 'new'; new.ai_status := 'none';
    if new.path not like 'student/%' then raise exception 'Bad path'; end if;
  end if;
  return new;
end $$;
-- Joury may add her own problems and see them (not other photos); parents keep full access
drop policy if exists "rbac problems student add" on problem_images;
create policy "rbac problems student add" on problem_images for insert to authenticated with check (public.app_role() = 'student' and path like 'student/%');
drop policy if exists "rbac problems student read" on problem_images;
create policy "rbac problems student read" on problem_images for select to authenticated using (public.app_role() = 'student' and source = 'student');

-- solutions: parents do everything; Joury sees APPROVED answers only
alter table problem_solutions enable row level security;
drop policy if exists "rbac solutions parent" on problem_solutions;
create policy "rbac solutions parent" on problem_solutions for all to authenticated using (public.app_role() = 'parent') with check (public.app_role() = 'parent');
drop policy if exists "rbac solutions student read" on problem_solutions;
create policy "rbac solutions student read" on problem_solutions for select to authenticated using (public.app_role() = 'student' and status = 'approved');
-- keep the photo's help_status in step with the parent's decision (Joury can read help_status, never the pending answer)
create or replace function problem_solutions_sync() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'UPDATE' and new.status is distinct from old.status then new.reviewed_by := coalesce(public.app_name(), new.reviewed_by); end if;
  update problem_images set help_status = case new.status when 'approved' then 'answered' when 'rejected' then 'declined' else 'waiting' end where id = new.photo_id and source = 'student';
  return new;
end $$;
drop trigger if exists problem_solutions_sync on problem_solutions;
create trigger problem_solutions_sync before insert or update on problem_solutions for each row execute function problem_solutions_sync();
drop trigger if exists problem_images_stamp on problem_images;
create trigger problem_images_stamp before insert on problem_images for each row execute function problem_images_stamp();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('problems', 'problems', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists "problems parent read" on storage.objects;
create policy "problems parent read" on storage.objects for select to authenticated using (bucket_id = 'problems' and public.app_role() = 'parent');
drop policy if exists "problems parent upload" on storage.objects;
create policy "problems parent upload" on storage.objects for insert to authenticated with check (bucket_id = 'problems' and public.app_role() = 'parent');
drop policy if exists "problems student upload" on storage.objects;
create policy "problems student upload" on storage.objects for insert to authenticated with check (bucket_id = 'problems' and public.app_role() = 'student' and name like 'student/%');
drop policy if exists "problems student read" on storage.objects;
create policy "problems student read" on storage.objects for select to authenticated using (bucket_id = 'problems' and public.app_role() = 'student' and name like 'student/%');
drop policy if exists "problems parent delete" on storage.objects;
create policy "problems parent delete" on storage.objects for delete to authenticated using (bucket_id = 'problems' and public.app_role() = 'parent');

-- ============ REALTIME ============
do $$ begin alter publication supabase_realtime add table attempts; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table wishlist; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table messages; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table problem_images; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table problem_solutions; exception when duplicate_object then null; end $$;
do $$ begin alter publication supabase_realtime add table control; exception when duplicate_object then null; end $$;

-- ============ STARTER MILESTONES ============
insert into milestones (title, points, max_egp)
select * from (values ('🥉 Bronze', 500, 50), ('🥈 Silver', 1000, 100), ('🥇 Gold', 2500, 300), ('💎 Diamond', 5000, 700)) v
where not exists (select 1 from milestones);
