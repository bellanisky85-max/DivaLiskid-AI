-- Allow owner-selected provider secrets already configured on the main Cloudflare Worker.
-- Credentials remain in Worker secrets and are never copied into the database.
alter table public.diva_ai_models
  drop constraint if exists diva_ai_models_source_check;

alter table public.diva_ai_models
  add constraint diva_ai_models_source_check
  check (source in (
    'external',
    'cloudflare_workers_ai',
    'gemini_env',
    'openrouter_env'
  ));
