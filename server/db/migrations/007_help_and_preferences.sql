-- Set when someone asks for a new password, so an admin can send them a link if the site has no email.
alter table users add column reset_requested_at timestamptz;

-- Newcomers see a short menu until they finish the basics, unless they ask for everything.
alter table users add column show_everything boolean not null default false;
