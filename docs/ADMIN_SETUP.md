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


## Owner-only AI model manager

The AI services section lets the owner register optional OpenAI-compatible chat-completion endpoints, assign task categories, set routing priority, enable or disable an entry, rotate its API key, and remove it. Diva Native Engine remains the main engine. The registry does not silently change the main engine.

### One-time database setup

Run the SQL migration `supabase/migrations/202612260001_admin_ai_model_registry.sql` in the Supabase SQL Editor after the initial app-data migration. It creates the private model registry and administrator audit log. Browser roles have no access to provider credentials.

### Cloudflare Admin Worker secrets

In Cloudflare Dashboard, open the `divaliskid-ai-admin` Worker, then **Settings → Variables and Secrets**. Add these as encrypted secrets (not plain variables):

- `SUPABASE_SERVICE_ROLE_KEY`: the Supabase project's service-role secret. It must never be placed in GitHub or browser build variables.
- `DIVA_CONFIG_ENCRYPTION_KEY`: a long, random secret used to encrypt provider API keys before they are stored. Keep a secure backup; changing it makes previously stored keys unreadable.

The Supabase URL and publishable/anon key are public configuration values in `admin/wrangler.toml`. The service-role key and encryption key are server-only secrets.

After applying the migration and setting both secrets, deploy the admin Worker again. The AI Model Manager will then be able to load and save model entries. If either secret or the migration is missing, the UI reports a configuration error rather than pretending a model was saved.

### Current scope

- Admin-only model registry: add, list, enable/disable, and remove compatible optional model entries.
- Provider API keys are encrypted server-side and never returned to the browser.
- Each model can be assigned task categories and a routing priority.
- All create/update/delete operations are written to the protected admin audit log.
- Runtime routing of saved registry entries through the main Diva Native Engine/Core is a separate integration step; registering a model alone does not activate it for user chats.
