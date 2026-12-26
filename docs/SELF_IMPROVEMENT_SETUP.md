# Diva Self-Improvement: repository inspection setup

The first in-app self-improvement milestone is read-only repository inspection. It reads a fixed allowlist of source/configuration files and asks a configured free AI provider for an evidence-based review. It does not write to GitHub, create branches, merge pull requests, or deploy.

## Optional Cloudflare runtime secret

The current DivaLiskid-AI repository is public, so read-only inspection can work without a GitHub token. GitHub may apply unauthenticated API rate limits. If the repository becomes private or you need higher API limits, create a fine-grained personal access token restricted to this repository:

- Repository access: Only select repositories → `DivaLiskid-AI`
- Repository permissions:
  - Contents: Read-only
  - Metadata: Read-only (GitHub requires this)
- Do not grant Contents: write, Actions: write, Administration, or other permissions for this inspection-only milestone.

If you create a token, in Cloudflare Workers & Pages open the `divaliskid-ai` Worker → Settings → Variables and Secrets → Runtime variables and secrets. Add:

- Name: `GITHUB_TOKEN`
- Type: Secret
- Value: the fine-grained token

Optional runtime variables:
- `GITHUB_REPOSITORY`: defaults to `bellanisky85-max/DivaLiskid-AI`
- `GITHUB_BRANCH`: defaults to `main`

Never put the token in Vite build variables, browser code, GitHub commits, chat messages, or screenshots. The token is optional for the currently public repository.

## Administrator access

The endpoint verifies the signed-in Supabase user and requires `app_metadata.role = admin`. This is intentionally restricted because the endpoint reads private source code.

If the intended owner account has not been granted the admin role, an authorized Supabase project administrator can apply the existing admin-role SQL procedure. Do not grant admin status to arbitrary users.

## Verification

1. Sign in to DivaLiskid AI with the authorized administrator account.
2. Open Feature Center → Diva Self-Improvement.
3. Select **Inspect DivaLiskid AI repository**.
4. Confirm the report lists the inspected paths and base revision.
5. Confirm the response says no repository files were changed.

The automated Node test suite runs with `npm test`. Both web build and Cloudflare deployment workflows run the tests before building/deploying.

## Code proposal milestone

The admin-only proposal endpoint reads a bounded allowlist of current source files and asks a configured free provider for a unified diff. The Worker validates that the diff only references existing allowlisted files and rejects path traversal, file additions/deletions, renames, and unsupported paths. The app displays the proposed diff, risk label, summary, base commit, and suggested tests.

This endpoint does not write to GitHub, create branches, run tests, create pull requests, or deploy. AI-generated diffs are untrusted proposals, not verified code. The next milestone must apply an approved proposal only to an isolated branch, run `npm test` and `npm run build`, preserve the base commit for rollback, and request separate approval before a pull request is merged. Production deployment remains a separate approval.


## Isolated branch application milestone

The reviewed-proposal action is an explicit administrator-triggered operation. It checks that the proposal base commit still matches the configured base branch, validates each diff hunk against the current source, restricts changes to the existing source allowlist, creates a separate branch, writes the changed files there, and opens a draft pull request. It never merges or deploys.

To enable this action, configure the Cloudflare Worker runtime secret GITHUB_TOKEN with a fine-grained GitHub token restricted to this repository and these permissions:

- Contents: Read and write
- Pull requests: Read and write
- Metadata: Read-only

Do not put this token in Vite build variables or browser code. Without the secret, inspection and proposal generation remain available but branch application returns a configuration error.

After the draft PR is opened, GitHub Actions runs npm test and npm run build for the pull request. Review the full diff and CI results. Merge and Cloudflare deployment remain separate approval steps.
