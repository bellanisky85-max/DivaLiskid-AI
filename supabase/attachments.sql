-- DivaLiskid AI private attachment storage
-- Run this once in Supabase Dashboard > SQL Editor.
-- Files are private and each user is restricted to a folder named with their auth user ID.

insert into storage.buckets (id, name, public, file_size_limit)
values ('user-attachments', 'user-attachments', false, 20971520)
on conflict (id) do update
set public = false,
    file_size_limit = 20971520;

drop policy if exists "DivaLiskid users read own attachments" on storage.objects;
create policy "DivaLiskid users read own attachments"
on storage.objects for select
to authenticated
using (
  bucket_id = 'user-attachments'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "DivaLiskid users upload own attachments" on storage.objects;
create policy "DivaLiskid users upload own attachments"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'user-attachments'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "DivaLiskid users delete own attachments" on storage.objects;
create policy "DivaLiskid users delete own attachments"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'user-attachments'
  and (storage.foldername(name))[1] = auth.uid()::text
);
