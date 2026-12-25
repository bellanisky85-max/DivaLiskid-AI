# DivaLiskid AI — Supabase data setup

The main app now supports cloud conversation history, saved feature drafts and account-synced workspace preferences. The separate database schema is kept in:

`supabase/migrations/202612250001_initial_app_data.sql`

## Apply the database migration

1. Open the Supabase project for DivaLiskid AI.
2. Open **SQL Editor**.
3. Choose **New query**.
4. Open the migration file in this GitHub repository and copy its complete SQL contents.
5. Paste the SQL into the Supabase SQL Editor and select **Run**.
6. Return to DivaLiskid AI, refresh the app and sign in again.

The migration creates these user-owned tables:
- `diva_conversations` and `diva_messages` for saved chat history.
- `diva_feature_drafts` for cloud-synced feature workspace drafts.
- `diva_user_preferences` for settings synced across sessions.
- `diva_memory_notes` for user-managed memory notes.

Row Level Security is enabled on every table. Each signed-in user can access only rows whose `user_id` matches their authenticated account. Do not disable these policies.

## Important status

Adding the migration file to GitHub does **not** execute it in Supabase. Cloud history and account sync become active only after the SQL has been run successfully. Local drafts and local preferences continue to work before then.

The separate Admin app has its own Cloudflare Worker configuration and deployment workflow. Privileged admin APIs and user-management actions are not enabled until server-side role checks, audit logging and protected endpoints are implemented.
