create table case_emails (
  id text primary key default new_id(),
  case_id text not null references records(id) on delete cascade,
  parent_id text references case_emails(id) on delete cascade,
  thread_id text not null,
  message_id text not null unique,
  sender text not null,
  recipient text not null,
  subject text not null,
  body text not null,
  created_at timestamptz not null default now(),
  created_by text references users(id) on delete set null,
  delivery text not null check (delivery in ('demo','local','pending','sent','failed','received'))
);
create index case_emails_case_time on case_emails(case_id,created_at);
create index case_emails_thread on case_emails(thread_id);
