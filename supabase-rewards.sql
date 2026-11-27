-- Rewards: milestones (set by parent) + Joury's wishlist. Run once in SQL Editor, after supabase.sql.

create table if not exists milestones (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  title text not null,                 -- e.g. "Bronze reward"
  points int not null check (points > 0),
  max_egp int not null check (max_egp > 0),
  active boolean default true
);

create table if not exists wishlist (
  id bigint generated always as identity primary key,
  created_at timestamptz default now(),
  milestone_id bigint references milestones(id) on delete set null,   -- null = waiting for parent to set the goal
  title text not null check (char_length(title) between 1 and 80),
  url text check (url is null or url ~* '^https?://'),
  price_egp numeric(10,2) not null check (price_egp > 0),
  status text not null default 'pending' check (status in ('pending','wished','claimed','approved','delivered','rejected')),
  parent_note text,
  updated_at timestamptz default now()
);

-- Enforce: the product price can never exceed the milestone's EGP value (server-side, cannot be bypassed)
create or replace function wishlist_check_price() returns trigger language plpgsql as $$
declare cap int;
begin
  -- only the parent may set or change the milestone
  if coalesce(auth.role(), 'anon') <> 'authenticated' then
    if tg_op = 'INSERT' and new.milestone_id is not null then raise exception 'Only a parent can set the goal'; end if;
    if tg_op = 'UPDATE' then
      if new.milestone_id is distinct from old.milestone_id then raise exception 'Only a parent can change the goal'; end if;
      if (new.title, new.url, new.price_egp) is distinct from (old.title, old.url, old.price_egp) and old.status not in ('pending', 'wished') then
        raise exception 'This wish can no longer be edited';
      end if;
      -- Joury changed the price: send it back to the parent to choose a goal again
      if new.price_egp <> old.price_egp and new.milestone_id is not null then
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
  return new;
end $$;
drop trigger if exists wishlist_price on wishlist;
create trigger wishlist_price before insert or update on wishlist for each row execute function wishlist_check_price();

-- Joury's total points (sum of XP) without exposing her answers to the public key
create or replace function student_points() returns bigint language sql security definer set search_path = public as $$
  select coalesce(sum(xp), 0) from attempts;
$$;
revoke all on function student_points() from public;
grant execute on function student_points() to anon, authenticated;

alter table milestones enable row level security;
alter table wishlist enable row level security;

drop policy if exists "anyone reads milestones" on milestones;
create policy "anyone reads milestones" on milestones for select to anon, authenticated using (true);
drop policy if exists "parent manages milestones" on milestones;
create policy "parent manages milestones" on milestones for all to authenticated using (true) with check (true);

-- Joury (anon) can read, add, claim and remove her own un-approved wishes; only the parent can approve/deliver/reject.
drop policy if exists "anyone reads wishlist" on wishlist;
create policy "anyone reads wishlist" on wishlist for select to anon, authenticated using (true);
drop policy if exists "student adds wish" on wishlist;
create policy "student adds wish" on wishlist for insert to anon with check (status = 'pending' and milestone_id is null);
drop policy if exists "student claims wish" on wishlist;
create policy "student claims wish" on wishlist for update to anon using (status in ('pending','wished','claimed')) with check (status in ('pending','wished','claimed'));
drop policy if exists "student removes wish" on wishlist;
create policy "student removes wish" on wishlist for delete to anon using (status in ('pending','wished'));
drop policy if exists "parent manages wishlist" on wishlist;
create policy "parent manages wishlist" on wishlist for all to authenticated using (true) with check (true);

do $$ begin
  alter publication supabase_realtime add table wishlist;
exception when duplicate_object then null; end $$;

-- Starter milestones (edit or delete from the monitor)
insert into milestones (title, points, max_egp)
select * from (values ('🥉 Bronze', 500, 50), ('🥈 Silver', 1000, 100), ('🥇 Gold', 2500, 300), ('💎 Diamond', 5000, 700)) v
where not exists (select 1 from milestones);
