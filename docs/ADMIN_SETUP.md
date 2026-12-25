# DivaLiskid AI — Separate Admin app setup

The administrator interface is deployed as a separate Cloudflare Worker:

https://divaliskid-ai-admin.bellanisky85.workers.dev/

The admin app uses the same Supabase authentication project as the main app. It allows access only when the signed-in account has the server-managed claim `app_metadata.role = admin`.

## Grant the owner account administrator access

Only the project owner should run this. In Supabase Dashboard:

1. Open **SQL Editor** and create a new query.
2. Replace `YOUR_LOGIN_EMAIL` below with the exact email address used for the owner account.
3. Run the query.

```sql
update auth.users
set raw_app_meta_data =
  coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where lower(email) = lower('YOUR_LOGIN_EMAIL');
```

To verify the role:

```sql
select email, raw_app_meta_data ->> 'role' as app_role
from auth.users
where lower(email) = lower('YOUR_LOGIN_EMAIL');
```

Sign out of the admin app and sign in again after changing the role so Supabase issues a fresh access token.

## Current admin-app status

- Separate admin login and role gate: deployed.
- Overview and management workspaces: interface deployed.
- User directory, usage reporting, media job data, device session records and audit history: protected backend endpoints and live data integration are still pending.
- No privileged admin operation is exposed as a working control until server-side authorization and audit logging are connected.

Never place a Supabase service-role key in the browser or in a public GitHub file.
