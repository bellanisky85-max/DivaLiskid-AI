-- Persist the owner's active inference-model choice.
-- DivaLiskid Model Engine remains the default whenever selected_model_id is NULL.
create table if not exists public.diva_ai_runtime_settings (
  singleton boolean primary key default true check (singleton = true),
  selected_model_id uuid references public.diva_ai_models(id) on delete set null,
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

insert into public.diva_ai_runtime_settings (singleton, selected_model_id)
values (true, null)
on conflict (singleton) do nothing;

alter table public.diva_ai_runtime_settings enable row level security;

-- Only the admin Worker service role can read or change runtime model selection.
revoke all on public.diva_ai_runtime_settings from anon, authenticated;
grant all on public.diva_ai_runtime_settings to service_role;
