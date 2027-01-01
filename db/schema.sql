create table if not exists social_channels (
  network      text not null,
  account_id   text not null,
  page_id      text,
  name         text not null,
  access_token text not null,
  connected_at timestamptz not null default now(),
  expires_at   timestamptz,
  primary key (network, account_id)
);

create table if not exists social_posts (
  id           uuid primary key default gen_random_uuid(),
  caption      text not null,
  overrides    jsonb not null default '{}'::jsonb,
  media_url    text,
  targets      text[] not null,
  scheduled_at timestamptz not null,
  status       jsonb not null default '{}'::jsonb,
  lease_until  timestamptz,
  lease_owner  text,
  created_at   timestamptz not null default now()
);

create index if not exists social_posts_due
  on social_posts (scheduled_at)
  where lease_until is null;

-- Uploaded media. Served back from /api/social/media/<id>/<name>.<ext> so the
-- networks can fetch it without a cookie; ids are random and immutable.
create table if not exists social_media (
  id         uuid primary key default gen_random_uuid(),
  mime       text not null,
  name       text not null,
  bytes      bytea not null,
  size       integer not null,
  created_at timestamptz not null default now()
);

-- One row per network per day, written by /api/social/insights/run.
-- Nulls mean the network did not return that number (scope missing, or the
-- metric does not exist there); they are never filled with estimates.
create table if not exists social_insights (
  network      text not null,
  day          date not null,
  followers    integer,
  reach        integer,
  engagements  integer,
  posts        integer,
  captured_at  timestamptz not null default now(),
  primary key (network, day)
);

-- Infant, the project intake assistant on the public site. One lead row per
-- conversation, built up by tool calls while the visitor confirms the brief;
-- infant_messages keeps the plain-text transcript for the desk.
create table if not exists infant_leads (
  id                 uuid primary key default gen_random_uuid(),
  session_id         text unique not null,
  name               text,
  email              text,
  phone              text,
  project_type       text,
  summary            text,
  requirements       jsonb not null default '[]'::jsonb,
  budget_range       text,
  timeline           text,
  status             text not null default 'new',
  proposal           jsonb,
  call_requested     boolean not null default false,
  call_slot          text,
  call_note          text,
  brief_emailed_at   timestamptz,
  studio_notified_at timestamptz,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

create index if not exists infant_leads_created on infant_leads (created_at desc);

create table if not exists infant_messages (
  id         bigserial primary key,
  session_id text not null,
  role       text not null check (role in ('user', 'assistant')),
  content    text not null,
  created_at timestamptz not null default now()
);

create index if not exists infant_messages_session on infant_messages (session_id, id);
