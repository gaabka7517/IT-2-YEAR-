-- ============================================================================
-- IT SECOND YEAR — Supabase PostgreSQL Schema, RLS, Triggers, Functions & Seed
-- Run this script once in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. Tables
-- ----------------------------------------------------------------------------

create table if not exists public.groups (
  id text primary key,
  code text not null unique check (code in ('A', 'B', 'C', 'D', 'E', 'F', 'G')),
  name text not null unique check (name in ('A', 'B', 'C', 'D', 'E', 'F', 'G')),
  assignment_name text not null default 'Single Course Assignment',
  description text not null default '',
  max_capacity integer not null default 5 check (max_capacity = 5),
  created_at timestamptz not null default now()
);

create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  student_id text not null unique check (student_id ~ '^\d{3}$'),
  full_name text not null check (char_length(btrim(full_name)) >= 2),
  department text not null default 'IT' check (department = 'IT'),
  academic_year text not null default 'Year 2' check (academic_year = 'Year 2'),
  group_id text not null references public.groups(id) on update cascade on delete restrict,
  notes text,
  registered_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null,
  role text not null default 'admin' check (role in ('admin', 'coordinator')),
  created_at timestamptz not null default now()
);

create table if not exists public.group_history (
  id uuid primary key default gen_random_uuid(),
  student_record_id uuid references public.students(id) on delete set null,
  student_id text not null,
  student_name text not null,
  from_group_id text references public.groups(id) on delete set null,
  from_group_name text,
  to_group_id text references public.groups(id) on delete set null,
  to_group_name text,
  action text not null check (action in ('registered', 'transferred', 'removed')),
  actor text not null,
  reason text,
  created_at timestamptz not null default now()
);

-- Indexes for lookups, group occupancy checks, and history ordering
create index if not exists idx_students_group_id on public.students(group_id);
create index if not exists idx_students_registered_at on public.students(registered_at desc);
create index if not exists idx_group_history_created_at on public.group_history(created_at desc);
create index if not exists idx_group_history_student_id on public.group_history(student_id);

-- ----------------------------------------------------------------------------
-- 2. Seed Groups A through G (Max 5 Students Each)
-- ----------------------------------------------------------------------------

insert into public.groups (id, code, name, assignment_name, description, max_capacity)
values
  ('grp-a', 'A', 'A', 'Single Course Assignment', 'IT Second Year cohort team A collaborating on the shared course assignment (maximum 5 students).', 5),
  ('grp-b', 'B', 'B', 'Single Course Assignment', 'IT Second Year cohort team B collaborating on the shared course assignment (maximum 5 students).', 5),
  ('grp-c', 'C', 'C', 'Single Course Assignment', 'IT Second Year cohort team C collaborating on the shared course assignment (maximum 5 students).', 5),
  ('grp-d', 'D', 'D', 'Single Course Assignment', 'IT Second Year cohort team D collaborating on the shared course assignment (maximum 5 students).', 5),
  ('grp-e', 'E', 'E', 'Single Course Assignment', 'IT Second Year cohort team E collaborating on the shared course assignment (maximum 5 students).', 5),
  ('grp-f', 'F', 'F', 'Single Course Assignment', 'IT Second Year cohort team F collaborating on the shared course assignment (maximum 5 students).', 5),
  ('grp-g', 'G', 'G', 'Single Course Assignment', 'IT Second Year cohort team G collaborating on the shared course assignment (maximum 5 students).', 5)
on conflict (id) do nothing;

-- ----------------------------------------------------------------------------
-- 3. Trigger Functions (Timestamps & Concurrency-Safe Capacity Cap)
-- ----------------------------------------------------------------------------

create or replace function public.set_students_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_students_updated_at on public.students;
create trigger trg_students_updated_at
  before update on public.students
  for each row
  execute function public.set_students_updated_at();

create or replace function public.enforce_group_capacity()
returns trigger
language plpgsql
as $$
declare
  v_group_name text;
  v_max_capacity integer;
  v_current_count integer;
begin
  -- Lock target group row to prevent race conditions when filling the 5th seat
  select name, max_capacity
    into v_group_name, v_max_capacity
  from public.groups
  where id = new.group_id
  for update;

  if not found then
    raise exception 'Selected group does not exist.';
  end if;

  if tg_op = 'UPDATE' and old.group_id = new.group_id then
    return new;
  end if;

  select count(*)
    into v_current_count
  from public.students
  where group_id = new.group_id
    and (tg_op <> 'UPDATE' or id <> old.id);

  if v_current_count >= v_max_capacity then
    raise exception 'Group % is already at maximum capacity (% / % students). Please choose another group.',
      v_group_name, v_max_capacity, v_max_capacity;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_enforce_group_capacity on public.students;
create trigger trg_enforce_group_capacity
  before insert or update of group_id on public.students
  for each row
  execute function public.enforce_group_capacity();

-- ----------------------------------------------------------------------------
-- 4. Security Helper & Database RPC Functions
-- ----------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
    and exists (
      select 1
      from public.admin_profiles ap
      where ap.id = auth.uid()
    );
$$;

create or replace function public.register_student(
  p_student_id text,
  p_full_name text,
  p_group_id text
)
returns public.students
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student_id text := btrim(coalesce(p_student_id, ''));
  v_full_name text := btrim(coalesce(p_full_name, ''));
  v_group public.groups%rowtype;
  v_inserted public.students%rowtype;
begin
  if v_student_id !~ '^\d{3}$' then
    raise exception 'ID Card must be exactly 3 digits (example: 420).';
  end if;

  if char_length(v_full_name) < 2 then
    raise exception 'Please enter the student full name (at least 2 characters).';
  end if;

  if exists (select 1 from public.students where student_id = v_student_id) then
    raise exception 'ID Card "%" is already registered. Each student may only register once.', v_student_id;
  end if;

  select *
    into v_group
  from public.groups
  where id = p_group_id;

  if not found then
    raise exception 'Selected group does not exist.';
  end if;

  insert into public.students (student_id, full_name, department, academic_year, group_id)
  values (v_student_id, v_full_name, 'IT', 'Year 2', v_group.id)
  returning * into v_inserted;

  insert into public.group_history (
    student_record_id,
    student_id,
    student_name,
    from_group_id,
    from_group_name,
    to_group_id,
    to_group_name,
    action,
    actor,
    reason
  )
  values (
    v_inserted.id,
    v_inserted.student_id,
    v_inserted.full_name,
    null,
    null,
    v_group.id,
    'Group ' || v_group.name,
    'registered',
    'Self-Registration',
    'One-time student registration'
  );

  return v_inserted;
end;
$$;

create or replace function public.transfer_student(
  p_student_record_id uuid,
  p_target_group_id text,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_name text;
  v_student public.students%rowtype;
  v_from_group public.groups%rowtype;
  v_to_group public.groups%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin permissions required to transfer students.';
  end if;

  select full_name
    into v_admin_name
  from public.admin_profiles
  where id = auth.uid();

  select *
    into v_student
  from public.students
  where id = p_student_record_id
  for update;

  if not found then
    raise exception 'Student record not found.';
  end if;

  if v_student.group_id = p_target_group_id then
    raise exception 'Student is already assigned to this group.';
  end if;

  select * into v_from_group from public.groups where id = v_student.group_id;
  select * into v_to_group from public.groups where id = p_target_group_id;

  if not found then
    raise exception 'Destination group does not exist.';
  end if;

  update public.students
  set group_id = v_to_group.id
  where id = v_student.id;

  insert into public.group_history (
    student_record_id,
    student_id,
    student_name,
    from_group_id,
    from_group_name,
    to_group_id,
    to_group_name,
    action,
    actor,
    reason
  )
  values (
    v_student.id,
    v_student.student_id,
    v_student.full_name,
    v_from_group.id,
    case when v_from_group.name is not null then 'Group ' || v_from_group.name else null end,
    v_to_group.id,
    'Group ' || v_to_group.name,
    'transferred',
    coalesce(v_admin_name, 'Administrator'),
    coalesce(nullif(btrim(p_reason), ''), 'Administrative reassignment')
  );
end;
$$;

create or replace function public.delete_student_record(
  p_student_record_id uuid,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_admin_name text;
  v_student public.students%rowtype;
  v_from_group public.groups%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Admin permissions required to delete student records.';
  end if;

  select full_name
    into v_admin_name
  from public.admin_profiles
  where id = auth.uid();

  select *
    into v_student
  from public.students
  where id = p_student_record_id
  for update;

  if not found then
    raise exception 'Student record not found.';
  end if;

  select * into v_from_group from public.groups where id = v_student.group_id;

  insert into public.group_history (
    student_record_id,
    student_id,
    student_name,
    from_group_id,
    from_group_name,
    to_group_id,
    to_group_name,
    action,
    actor,
    reason
  )
  values (
    null,
    v_student.student_id,
    v_student.full_name,
    v_from_group.id,
    case when v_from_group.name is not null then 'Group ' || v_from_group.name else null end,
    null,
    null,
    'removed',
    coalesce(v_admin_name, 'Administrator'),
    coalesce(nullif(btrim(p_reason), ''), 'Removed by administrator')
  );

  delete from public.students where id = v_student.id;
end;
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated;

revoke all on function public.register_student(text, text, text) from public;
grant execute on function public.register_student(text, text, text) to anon, authenticated;

revoke all on function public.transfer_student(uuid, text, text) from public;
grant execute on function public.transfer_student(uuid, text, text) to authenticated;

revoke all on function public.delete_student_record(uuid, text) from public;
grant execute on function public.delete_student_record(uuid, text) to authenticated;

grant usage on schema public to anon, authenticated;
grant select on table public.groups to anon, authenticated;
grant update on table public.groups to authenticated;
grant select on table public.students to anon, authenticated;
grant update, delete on table public.students to authenticated;
grant select on table public.admin_profiles to authenticated;
grant select on table public.group_history to anon, authenticated;

-- ----------------------------------------------------------------------------
-- 5. Row Level Security (RLS) Policies
-- ----------------------------------------------------------------------------

alter table public.groups enable row level security;
alter table public.students enable row level security;
alter table public.admin_profiles enable row level security;
alter table public.group_history enable row level security;

-- groups policies
drop policy if exists "Public can read groups" on public.groups;
create policy "Public can read groups"
  on public.groups for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can update groups" on public.groups;
create policy "Admins can update groups"
  on public.groups for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- students policies (students cannot modify or delete records; writes go through register_student RPC or admin)
drop policy if exists "Public can read students" on public.students;
create policy "Public can read students"
  on public.students for select
  to anon, authenticated
  using (true);

drop policy if exists "Admins can update students" on public.students;
create policy "Admins can update students"
  on public.students for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete students" on public.students;
create policy "Admins can delete students"
  on public.students for delete
  to authenticated
  using (public.is_admin());

-- admin_profiles policies
drop policy if exists "Admins can read own profile" on public.admin_profiles;
create policy "Admins can read own profile"
  on public.admin_profiles for select
  to authenticated
  using (auth.uid() = id);

-- group_history policies
drop policy if exists "Public can read group history" on public.group_history;
create policy "Public can read group history"
  on public.group_history for select
  to anon, authenticated
  using (true);

-- ----------------------------------------------------------------------------
-- 6. Enable Supabase Realtime
-- ----------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'groups'
  ) then
    alter publication supabase_realtime add table public.groups;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'students'
  ) then
    alter publication supabase_realtime add table public.students;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'group_history'
  ) then
    alter publication supabase_realtime add table public.group_history;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 7. Admin User Setup (Run AFTER creating your Admin user in Authentication -> Users)
-- Replace the email below with the admin email you created in Supabase Auth:
--
-- insert into public.admin_profiles (id, email, full_name, role)
-- select id, email, 'IT Cohort Coordinator', 'admin'
-- from auth.users
-- where email = 'abdiwahab7517@gmail.com'
-- on conflict (id) do nothing;
-- ----------------------------------------------------------------------------
