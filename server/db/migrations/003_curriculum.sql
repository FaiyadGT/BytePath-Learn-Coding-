-- Curriculum -------------------------------------------------------------------

-- Lesson text lives in server/content/curriculum; this table gives progress something to refer to.
create table lessons (
  id           integer generated always as identity primary key,
  slug         text not null unique,
  level_number integer not null,
  module_slug  text not null,
  position     integer not null,
  title        text not null
);

create table lesson_progress (
  user_id           uuid not null references users on delete cascade,
  lesson_id         integer not null references lessons on delete cascade,
  started_at        timestamptz not null default now(),
  exercise_solved_at timestamptz,
  completed_at      timestamptz,
  study_seconds     integer not null default 0,
  -- Study time is only counted up to the time that has really passed since the last report.
  last_active_at    timestamptz,
  primary key (user_id, lesson_id)
);

-- Every answer to a knowledge check, so accuracy can be measured on first attempts.
create table check_attempts (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references users on delete cascade,
  lesson_id   integer not null references lessons on delete cascade,
  question_id text not null,
  answer      integer not null,
  correct     boolean not null,
  created_at  timestamptz not null default now()
);
create index check_attempts_user_idx on check_attempts (user_id, lesson_id, question_id);

create table exercise_attempts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references users on delete cascade,
  lesson_id  integer not null references lessons on delete cascade,
  code       text not null,
  verdict    text not null check (verdict in
    ('Accepted', 'Wrong Answer', 'Runtime Error', 'Compilation Error', 'Time Limit Exceeded')),
  passed     integer not null,
  total      integer not null,
  created_at timestamptz not null default now()
);
create index exercise_attempts_user_idx on exercise_attempts (user_id, lesson_id, created_at desc);

-- Per calendar day in the user's time zone.
create table study_time (
  user_id uuid not null references users on delete cascade,
  day     date not null,
  seconds integer not null default 0,
  primary key (user_id, day)
);

alter table user_activity drop constraint user_activity_type_check;
alter table user_activity add constraint user_activity_type_check
  check (type in ('account_created', 'problem_solved', 'lesson_completed'));
alter table user_activity add column lesson_id integer references lessons on delete cascade;
