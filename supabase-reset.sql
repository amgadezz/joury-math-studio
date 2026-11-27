-- Joury's Math Studio — Bulletproof Reset (safe even if newer tables/columns were not created yet).
-- Paste ALL of this into Supabase → SQL Editor → New query → click Run (make sure NO single line is highlighted).

do $$
begin
  -- 1. Unapproved/rejected AI draft questions (keeps all pushed & approved questions)
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'custom_questions' and column_name = 'status') then
    execute $q$delete from public.custom_questions where coalesce(status, 'approved') <> 'approved'$q$;
  end if;

  -- 2. Ask-for-help solutions & student problem photos (keeps parent photo library)
  if to_regclass('public.problem_solutions') is not null then
    execute 'delete from public.problem_solutions';
  end if;

  if to_regclass('public.problem_images') is not null then
    if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'problem_images' and column_name = 'source') then
      execute $q$delete from public.problem_images where source = 'student' or path like 'student/%'$q$;
    else
      execute $q$delete from public.problem_images where path like 'student/%'$q$;
    end if;
  end if;

  -- Best-effort storage cleanup for student/% files
  begin
    delete from storage.objects where bucket_id = 'problems' and name like 'student/%';
  exception when others then
    raise notice 'Skipped direct storage.objects delete: %', sqlerrm;
  end;

  -- 3. Wishes, chat messages/gifts/badges/deductions, and all answers/XP/bonuses
  if to_regclass('public.wishlist') is not null then
    execute 'delete from public.wishlist';
  end if;

  if to_regclass('public.messages') is not null then
    execute 'delete from public.messages';
  end if;

  if to_regclass('public.attempts') is not null then
    execute 'delete from public.attempts';
  end if;

  -- 4. Clear active mission while keeping unlocked chapters, and stamp reset token for Joury's phone
  if to_regclass('public.control') is not null then
    alter table public.control add column if not exists mission_points int not null default 0;
    alter table public.control add column if not exists mission_id text;
    update public.control
    set focus_chapter  = null,
        focus_note     = null,
        mission_points = 0,
        mission_id     = 'r' || (extract(epoch from now()) * 1000)::bigint::text || ':',
        updated_at     = now()
    where id = 1;
  end if;

  -- 5. Reset level-locked theme (Lv 5 / Lv 10) back to Galaxy while keeping avatars & accounts
  if exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name = 'theme') then
    execute $q$update public.profiles set theme = 'classic' where role = 'student' and theme in ('candy', 'royal')$q$;
  end if;

  -- 6. Ensure student_points() RPC exists so the app never falls back to old localStorage XP
  if to_regclass('public.messages') is not null then
    execute $fn$
      create or replace function public.student_points() returns bigint language sql stable security definer set search_path = public as $body$
        select case when public.app_role() is null then 0
          else coalesce((select sum(xp) from public.attempts), 0)
             + coalesce((select sum(gift_points) from public.messages where kind in ('gift', 'deduct')), 0) end;
      $body$;
      revoke all on function public.student_points() from public, anon;
      grant execute on function public.student_points() to authenticated;
    $fn$;
  else
    execute $fn$
      create or replace function public.student_points() returns bigint language sql stable security definer set search_path = public as $body$
        select case when public.app_role() is null then 0 else coalesce((select sum(xp) from public.attempts), 0) end;
      $body$;
      revoke all on function public.student_points() from public, anon;
      grant execute on function public.student_points() to authenticated;
    $fn$;
  end if;
end $$;

-- Check result: first 3 columns MUST be 0
select
  coalesce((select count(*) from public.attempts), 0)  as attempts_must_be_0,
  coalesce((select sum(xp)  from public.attempts), 0)  as xp_must_be_0,
  coalesce((select count(*) from public.wishlist), 0)  as wishes_must_be_0,
  (select count(*) from public.profiles)               as kept_accounts,
  (select count(*) from public.milestones)             as kept_milestones,
  (select count(*) from public.custom_questions)       as kept_questions;
