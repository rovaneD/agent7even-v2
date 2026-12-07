-- "Have Voix call me": a spa owner asks for a demo call on the site; Voix's sales agent calls them.
-- Each row is the consent record (exact wording, time, number) and the call's result.
create table if not exists voix_call_requests (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  contact_name  text not null,
  spa_name      text,
  phone         text not null,              -- E.164, US only
  time_zone     text not null,              -- caller's IANA zone, from the browser
  consent_text  text not null,              -- exact checkbox wording shown
  consent_at    timestamptz not null,
  source        text not null default 'site', -- site | flyer | dm
  ip            text,
  user_agent    text,
  status        text not null default 'queued'
                check (status in ('queued','calling','completed','no_answer','voicemail','failed','blocked','opted_out')),
  scheduled_for timestamptz not null default now(),
  call_id       text,
  error         text,
  summary       text
);
create index if not exists voix_call_requests_phone_idx on voix_call_requests (phone, created_at desc);
create index if not exists voix_call_requests_due_idx on voix_call_requests (status, scheduled_for);
alter table voix_call_requests enable row level security;

-- Numbers that told Voix they never asked for a call. Never called again.
create table if not exists voix_do_not_call (
  phone      text primary key,
  reason     text,
  created_at timestamptz not null default now()
);
alter table voix_do_not_call enable row level security;
