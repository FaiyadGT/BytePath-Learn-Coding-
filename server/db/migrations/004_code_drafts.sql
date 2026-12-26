create table code_drafts (
  user_id    uuid not null references users on delete cascade,
  problem_id integer not null references problems on delete cascade,
  language   text not null check (language in ('python', 'java', 'cpp', 'javascript')),
  code       text not null check (length(code) <= 50000),
  updated_at timestamptz not null default now(),
  primary key (user_id, problem_id, language)
);
