-- SQLMentor app data. Run this once in the Supabase SQL editor.
-- Students' practice databases are SQLite files in Storage, not tables here.

create table public.users (
  id         uuid primary key references auth.users (id) on delete cascade,
  name       text not null check (length(trim(name)) between 1 and 80),
  email      text not null unique,
  role       text not null default 'student' check (role in ('student', 'admin')),
  created_at timestamptz not null default now()
);

create table public.databases (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references public.users (id) on delete cascade,
  name          text not null check (name ~ '^[A-Za-z_][A-Za-z0-9_]{0,39}$'),
  -- The sample it was copied from, or null for the student's own script.
  sample_name   text,
  file_path     text not null unique,
  -- The file before the last change, for undo.
  previous_path text,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (user_id, name)
);

create table public.saved_queries (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.users (id) on delete cascade,
  -- Deleting a database keeps the queries written for it.
  database_id bigint references public.databases (id) on delete set null,
  name        text not null check (length(trim(name)) between 1 and 100),
  sql         text not null check (length(trim(sql)) between 1 and 10000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table public.query_runs (
  id           bigint generated always as identity primary key,
  user_id      uuid not null references public.users (id) on delete cascade,
  database_id  bigint references public.databases (id) on delete set null,
  sql          text not null,
  status       text not null check (status in ('ok', 'error', 'timeout', 'cancelled')),
  error        text,
  row_count    integer check (row_count >= 0),
  rows_changed integer check (rows_changed >= 0),
  run_ms       double precision check (run_ms >= 0),
  created_at   timestamptz not null default now()
);

create table public.exercises (
  id          bigint generated always as identity primary key,
  created_by  uuid references public.users (id) on delete set null,
  title       text not null unique check (length(trim(title)) between 1 and 120),
  level       text not null check (level in ('Beginner', 'Intermediate', 'Advanced')),
  topic       text not null check (topic in ('SELECT and WHERE', 'JOIN', 'GROUP BY', 'Subqueries')),
  sample_name text not null,
  task        text not null default '',
  -- Never send this column to a student.
  answer_sql  text not null default '',
  ordered     boolean not null default false,
  status      text not null default 'draft' check (status in ('draft', 'published')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  check (status = 'draft' or (length(trim(task)) > 0 and length(trim(answer_sql)) > 0))
);

create table public.hints (
  id          bigint generated always as identity primary key,
  exercise_id bigint not null references public.exercises (id) on delete cascade,
  position    smallint not null check (position between 1 and 3),
  text        text not null check (length(trim(text)) > 0),
  unique (exercise_id, position)
);

create table public.attempts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references public.users (id) on delete cascade,
  exercise_id bigint not null references public.exercises (id) on delete cascade,
  sql         text not null,
  correct     boolean not null,
  hints_used  smallint not null default 0 check (hints_used between 0 and 3),
  created_at  timestamptz not null default now()
);

create index on public.saved_queries (user_id, updated_at desc);
create index on public.saved_queries (database_id);
create index on public.query_runs (user_id, created_at desc);
create index on public.query_runs (database_id);
create index on public.attempts (user_id, created_at desc);
create index on public.attempts (exercise_id);

-- Supabase can serve every public table straight to the browser. Only FastAPI may read these,
-- so row level security is on with no policies, and the browser roles have no access at all.
alter table public.users enable row level security;
alter table public.databases enable row level security;
alter table public.saved_queries enable row level security;
alter table public.query_runs enable row level security;
alter table public.exercises enable row level security;
alter table public.hints enable row level security;
alter table public.attempts enable row level security;

revoke all on public.users, public.databases, public.saved_queries, public.query_runs,
  public.exercises, public.hints, public.attempts from anon, authenticated;

-- Every new account gets a profile. The role is always student, whatever the sign-up form sent.
create function public.create_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.users (id, name, email)
  values (
    new.id,
    coalesce(
      nullif(left(trim(new.raw_user_meta_data ->> 'name'), 80), ''),
      left(split_part(new.email, '@', 1), 80)
    ),
    new.email
  );
  return new;
end;
$$;

revoke execute on function public.create_profile() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.create_profile();

-- A private bucket for the SQLite files.
insert into storage.buckets (id, name, public) values ('databases', 'databases', false);
