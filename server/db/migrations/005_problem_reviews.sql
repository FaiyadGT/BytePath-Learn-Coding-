create table problem_reviews (
  user_id          uuid not null references users on delete cascade,
  problem_id       integer not null references problems on delete cascade,
  interval_days    integer not null default 1 check (interval_days between 1 and 30),
  review_count     integer not null default 0,
  next_review_at   timestamptz not null default now() + interval '1 day',
  last_reviewed_at timestamptz not null default now(),
  primary key (user_id, problem_id)
);
create index problem_reviews_due_idx on problem_reviews (user_id, next_review_at);
