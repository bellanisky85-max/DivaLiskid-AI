create table if not exists public.diva_ai_policy_settings (
  singleton boolean primary key default true check (singleton),
  policy jsonb not null default '{"customRulesEnabled":true,"categories":{"matureThemes":true,"profanity":true,"graphicViolence":true,"dangerousActs":true,"selfHarm":true,"hateHarassment":true,"privacy":true,"misinformation":true,"videoCompilation":true},"refusalMessage":"I can’t help with that request, but I can help with a safer alternative."}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
insert into public.diva_ai_policy_settings (singleton) values (true) on conflict (singleton) do nothing;
alter table public.diva_ai_policy_settings enable row level security;
revoke all on public.diva_ai_policy_settings from anon, authenticated;
grant all on public.diva_ai_policy_settings to service_role;
