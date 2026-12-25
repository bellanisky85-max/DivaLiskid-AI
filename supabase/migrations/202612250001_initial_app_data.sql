-- DivaLiskid AI shared user data foundation
-- Apply in Supabase SQL Editor or with the Supabase CLI.
-- All user-owned rows are isolated by Row Level Security.

create extension if not exists pgcrypto;

create table if not exists public.diva_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'New chat' check (char_length(title) <= 160),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists diva_conversations_user_updated_idx
  on public.diva_conversations(user_id, updated_at desc);

create table if not exists public.diva_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.diva_conversations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null check (char_length(content) <= 120000),
  created_at timestamptz not null default now()
);

create index if not exists diva_messages_conversation_created_idx
  on public.diva_messages(conversation_id, created_at asc);

create table if not exists public.diva_feature_drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  feature text not null check (char_length(feature) <= 100),
  title text not null check (char_length(title) <= 200),
  details text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists diva_feature_drafts_user_updated_idx
  on public.diva_feature_drafts(user_id, updated_at desc);

create table if not exists public.diva_user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  preferences jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.diva_memory_notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) <= 200),
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists diva_memory_notes_user_updated_idx
  on public.diva_memory_notes(user_id, updated_at desc);

create or replace function public.diva_set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists diva_conversations_updated_at on public.diva_conversations;
create trigger diva_conversations_updated_at before update on public.diva_conversations
for each row execute function public.diva_set_updated_at();

drop trigger if exists diva_feature_drafts_updated_at on public.diva_feature_drafts;
create trigger diva_feature_drafts_updated_at before update on public.diva_feature_drafts
for each row execute function public.diva_set_updated_at();

drop trigger if exists diva_user_preferences_updated_at on public.diva_user_preferences;
create trigger diva_user_preferences_updated_at before update on public.diva_user_preferences
for each row execute function public.diva_set_updated_at();

drop trigger if exists diva_memory_notes_updated_at on public.diva_memory_notes;
create trigger diva_memory_notes_updated_at before update on public.diva_memory_notes
for each row execute function public.diva_set_updated_at();

alter table public.diva_conversations enable row level security;
alter table public.diva_messages enable row level security;
alter table public.diva_feature_drafts enable row level security;
alter table public.diva_user_preferences enable row level security;
alter table public.diva_memory_notes enable row level security;

drop policy if exists "Users manage own conversations" on public.diva_conversations;
create policy "Users manage own conversations" on public.diva_conversations
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own messages" on public.diva_messages;
create policy "Users manage own messages" on public.diva_messages
for all to authenticated using (
  auth.uid() = user_id and exists (
    select 1 from public.diva_conversations c
    where c.id = conversation_id and c.user_id = auth.uid()
  )
) with check (
  auth.uid() = user_id and exists (
    select 1 from public.diva_conversations c
    where c.id = conversation_id and c.user_id = auth.uid()
  )
);

drop policy if exists "Users manage own feature drafts" on public.diva_feature_drafts;
create policy "Users manage own feature drafts" on public.diva_feature_drafts
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own preferences" on public.diva_user_preferences;
create policy "Users manage own preferences" on public.diva_user_preferences
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Users manage own memory notes" on public.diva_memory_notes;
create policy "Users manage own memory notes" on public.diva_memory_notes
for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.diva_conversations to authenticated;
grant select, insert, update, delete on public.diva_messages to authenticated;
grant select, insert, update, delete on public.diva_feature_drafts to authenticated;
grant select, insert, update, delete on public.diva_user_preferences to authenticated;
grant select, insert, update, delete on public.diva_memory_notes to authenticated;
