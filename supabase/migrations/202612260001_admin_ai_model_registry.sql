-- Owner-controlled optional AI model registry.
-- Only the Cloudflare Workers service role can read or mutate provider credentials.
create extension if not exists pgcrypto;

create table if not exists public.diva_ai_models (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  provider text not null check (char_length(provider) between 1 and 80),
  model text not null check (char_length(model) between 1 and 200),
  base_url text not null check (base_url like 'https://%'),
  api_key_ciphertext text not null,
  enabled boolean not null default false,
  tasks text[] not null default '{}',
  priority integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists diva_ai_models_enabled_priority_idx
  on public.diva_ai_models(enabled, priority asc, created_at asc);

create table if not exists public.diva_admin_audit_log (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null check (char_length(action) <= 100),
  target_type text not null default 'ai_model',
  target_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists diva_admin_audit_log_created_idx
  on public.diva_admin_audit_log(created_at desc);

alter table public.diva_ai_models enable row level security;
alter table public.diva_admin_audit_log enable row level security;

-- Deliberately no authenticated-user policies: browser clients cannot read
-- provider credentials, even when the signed-in account has an admin role.
revoke all on public.diva_ai_models from anon, authenticated;
revoke all on public.diva_admin_audit_log from anon, authenticated;
grant all on public.diva_ai_models to service_role;
grant all on public.diva_admin_audit_log to service_role;

drop trigger if exists diva_ai_models_updated_at on public.diva_ai_models;
create trigger diva_ai_models_updated_at before update on public.diva_ai_models
for each row execute function public.diva_set_updated_at();
