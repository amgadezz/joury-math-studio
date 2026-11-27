-- Assign roles AFTER creating the 3 users in Supabase → Authentication → Users.
-- Replace the 3 emails below IN THE SQL EDITOR ONLY (don't save real emails into this file; the repo is public), then Run.
-- Safe to run again (e.g. to rename someone or change a role).

insert into profiles (user_id, role, display_name)
select id, v.role, v.name
from (values
  ('DAD_EMAIL_HERE',   'parent',  'Dad'),
  ('MOM_EMAIL_HERE',   'parent',  'Mom'),
  ('joury@example.com','student', 'Joury')
) as v(email, role, name)
join auth.users u on lower(u.email) = lower(v.email)
on conflict (user_id) do update set role = excluded.role, display_name = excluded.display_name;

-- Check the result: you should see 3 rows
select p.display_name, p.role, u.email from profiles p join auth.users u on u.id = p.user_id;
