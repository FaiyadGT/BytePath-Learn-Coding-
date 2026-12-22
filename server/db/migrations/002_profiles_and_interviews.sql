-- Public profiles -------------------------------------------------------------

alter table users
  add column profile_public boolean not null default true,
  -- Updated with each submission, so visitors see the owner's calendar days and streak.
  add column time_zone text not null default 'UTC';

-- Mock interviews -------------------------------------------------------------

-- Results are read from submissions made during the interview, never stored separately.
create table interviews (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users on delete cascade,
  format     text not null,
  minutes    integer not null check (minutes between 1 and 240),
  started_at timestamptz not null default now(),
  -- Set when the user finishes. The interview also ends by itself when time runs out.
  ended_at   timestamptz
);
create index interviews_user_idx on interviews (user_id, started_at desc);

create table interview_problems (
  interview_id uuid not null references interviews on delete cascade,
  problem_id   integer not null references problems on delete cascade,
  position     integer not null,
  primary key (interview_id, problem_id)
);
create index interview_problems_problem_idx on interview_problems (problem_id);
