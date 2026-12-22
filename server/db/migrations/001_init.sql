-- Identity -------------------------------------------------------------------

create table users (
  id            uuid primary key default gen_random_uuid(),
  username      text not null,
  email         text not null,
  password_hash text not null,
  display_name  text not null,
  bio           text not null default '',
  created_at    timestamptz not null default now()
);
create unique index users_username_key on users (lower(username));
create unique index users_email_key on users (lower(email));

-- Only hashes of session and reset tokens are stored, so a leaked table can't be replayed.
create table sessions (
  token_hash text primary key,
  user_id    uuid not null references users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index sessions_user_idx on sessions (user_id);
create index sessions_expiry_idx on sessions (expires_at);

create table password_resets (
  token_hash text primary key,
  user_id    uuid not null references users on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index password_resets_user_idx on password_resets (user_id);

-- Content --------------------------------------------------------------------

create table topics (
  id       integer generated always as identity primary key,
  slug     text not null unique,
  name     text not null,
  position integer not null
);

create table problems (
  id               integer generated always as identity primary key,
  number           integer not null unique,
  slug             text not null unique,
  title            text not null,
  difficulty       text not null check (difficulty in ('Easy', 'Medium', 'Hard')),
  description      text not null,
  input_format     text not null,
  output_format    text not null,
  constraints      jsonb not null,
  examples         jsonb not null,
  hints            jsonb not null,
  editorial        jsonb not null,
  signature        jsonb not null,
  comparator       text not null check (comparator in ('exact', 'unordered', 'unordered-nested')),
  time_limit_sec   integer not null check (time_limit_sec between 1 and 15),
  -- Maintained with each submission so lists don't aggregate the whole table.
  submission_count integer not null default 0,
  accepted_count   integer not null default 0,
  content_hash     text not null
);
create index problems_difficulty_idx on problems (difficulty, number);

create table problem_topics (
  problem_id integer not null references problems on delete cascade,
  topic_id   integer not null references topics on delete cascade,
  position   integer not null,
  primary key (problem_id, topic_id)
);
create index problem_topics_topic_idx on problem_topics (topic_id);

create table test_cases (
  id         integer generated always as identity primary key,
  problem_id integer not null references problems on delete cascade,
  position   integer not null,
  is_sample  boolean not null,
  input      jsonb not null,
  expected   jsonb not null,
  unique (problem_id, position)
);

-- User work ------------------------------------------------------------------

create table submissions (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references users on delete cascade,
  problem_id    integer not null references problems on delete cascade,
  language      text not null check (language in ('python', 'java', 'cpp', 'javascript')),
  code          text not null,
  verdict       text not null check (verdict in
    ('Accepted', 'Wrong Answer', 'Runtime Error', 'Compilation Error', 'Time Limit Exceeded')),
  passed        integer not null,
  total         integer not null,
  runtime_ms    integer,
  memory_kb     integer,
  error_message text,
  failed_case   jsonb,
  created_at    timestamptz not null default now()
);
create index submissions_user_idx on submissions (user_id, created_at desc);
create index submissions_user_problem_idx on submissions (user_id, problem_id, created_at desc);
create index submissions_problem_idx on submissions (problem_id);

create table user_progress (
  user_id           uuid not null references users on delete cascade,
  problem_id        integer not null references problems on delete cascade,
  status            text not null check (status in ('attempted', 'solved')),
  attempts          integer not null default 0,
  solved_at         timestamptz,
  last_submitted_at timestamptz not null default now(),
  primary key (user_id, problem_id),
  check ((status = 'solved') = (solved_at is not null))
);
create index user_progress_problem_idx on user_progress (problem_id);

create table user_activity (
  id            bigint generated always as identity primary key,
  user_id       uuid not null references users on delete cascade,
  type          text not null check (type in ('account_created', 'problem_solved')),
  problem_id    integer references problems on delete cascade,
  submission_id uuid references submissions on delete cascade,
  created_at    timestamptz not null default now()
);
create index user_activity_user_idx on user_activity (user_id, created_at desc);

-- Collections (schema only for now; the feature arrives with Phase 2) --------

create table bookmarks (
  user_id    uuid not null references users on delete cascade,
  problem_id integer not null references problems on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, problem_id)
);
create index bookmarks_problem_idx on bookmarks (problem_id);

create table problem_lists (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references users on delete cascade,
  name        text not null,
  description text not null default '',
  created_at  timestamptz not null default now()
);
create unique index problem_lists_name_key on problem_lists (user_id, lower(name));

create table problem_list_items (
  list_id    uuid not null references problem_lists on delete cascade,
  problem_id integer not null references problems on delete cascade,
  position   integer not null default 0,
  added_at   timestamptz not null default now(),
  primary key (list_id, problem_id)
);
create index problem_list_items_problem_idx on problem_list_items (problem_id);
