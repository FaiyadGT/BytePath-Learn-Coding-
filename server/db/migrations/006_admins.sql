-- Admins can see every account. Granted with the private ADMIN_SECRET, never by email address:
-- sign-up doesn't prove who owns an address.
alter table users add column is_admin boolean not null default false;
create index users_created_idx on users (created_at desc);
