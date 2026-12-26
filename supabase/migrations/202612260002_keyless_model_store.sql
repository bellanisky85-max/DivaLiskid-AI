-- Support keyless models hosted by the platform's Workers AI binding.
alter table public.diva_ai_models alter column base_url drop not null;
alter table public.diva_ai_models alter column api_key_ciphertext drop not null;
alter table public.diva_ai_models add column if not exists source text not null default 'external';
alter table public.diva_ai_models drop constraint if exists diva_ai_models_source_check;
alter table public.diva_ai_models add constraint diva_ai_models_source_check check (source in ('external','cloudflare_workers_ai'));
create unique index if not exists diva_ai_models_model_source_unique on public.diva_ai_models(model, source);
