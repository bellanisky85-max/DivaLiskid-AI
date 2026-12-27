create table if not exists public.diva_app_appearance (
  singleton boolean primary key default true check (singleton),
  appearance jsonb not null default '{"theme":"light","accent":"black","accentColor":"#111111","chatBackground":"white","surfaceColor":"#ffffff","textColor":"#202123","layout":"modern","spacing":"comfortable","sidebar":"chatgpt","chatWidth":"wide","bubbleStyle":"chatgpt"}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);
insert into public.diva_app_appearance (singleton)
values (true)
on conflict (singleton) do nothing;
alter table public.diva_app_appearance enable row level security;
drop policy if exists "Public can read app appearance" on public.diva_app_appearance;
create policy "Public can read app appearance" on public.diva_app_appearance
  for select to anon, authenticated using (true);
revoke insert, update, delete on public.diva_app_appearance from anon, authenticated;
grant select on public.diva_app_appearance to anon, authenticated;
