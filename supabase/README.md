# Supabase

SQL migrations live in `migrations/`, named `YYYYMMDDHHMMSS_description.sql`. Apply them **in order**.
The schema design is in `docs/database-schema.md`.

## One-time setup (M3)

Check progress at any time at **http://localhost:3000/dev/setup** (development only).

### 1. Keys → `apps/web/.env.local`

Supabase dashboard → **Project Settings → API Keys**:

| Variable | Where |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Project URL (`https://<ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable key (`sb_publishable_…`) |
| `SUPABASE_SECRET_KEY` | Secret key (`sb_secret_…`). Server-only; not needed until M5. Never commit or share it. |

Restart `npm run dev` after editing the file.

### 2. Run the migration

Dashboard → **SQL Editor → New query** → paste the whole of
`migrations/20261225090000_identity_settings.sql` → **Run**. It should finish with "Success. No rows returned".

(Or with the CLI: `npx supabase link --project-ref <ref>` then `npx supabase db push`.)

### 3. Auth settings

Dashboard → **Authentication**:

- **URL Configuration**
  - Site URL: `http://localhost:3000` (change to the real domain at launch)
  - Redirect URLs: add `http://localhost:3000/auth/**` (and later `https://<domain>/auth/**`)
- **Sign In / Providers → Email**: enabled. "Confirm email" can stay on.
- **Emails → Templates → Magic Link**: the default email has only a link. Our sign-in screen asks for a **code**, so replace the body with:

  ```html
  <h2>Your sign-in code</h2>
  <p>Enter this code to sign in to The Venture Network:</p>
  <p style="font-size:28px;font-weight:600;letter-spacing:6px">{{ .Token }}</p>
  <p>Or <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">click here to sign in</a>.</p>
  <p>The code expires in one hour. If you didn't ask for it, you can ignore this email.</p>
  ```

  Do the same for the **Confirm signup** template (first sign-in of a new email), using `type=signup` in the link.
- **Rate limits**: defaults are fine for now. Supabase's built-in email sender is limited to a few emails per hour.
  Before launch, set up custom SMTP (Resend) under **Emails → SMTP Settings**.

### 4. Make yourself admin

Sign in once at `/signin` (this creates your profile), then in the SQL editor:

```sql
update public.profiles set role = 'admin' where email = 'YOUR-EMAIL-HERE';
```

After that, give other people roles from **/admin/users** in the app (changes are logged).

### 5. Optional now, needed before launch

- **Google sign-in**: create an OAuth client in Google Cloud Console (type "Web application"; authorised redirect URI
  `https://<ref>.supabase.co/auth/v1/callback`), then paste its client ID and secret under **Authentication → Providers → Google**.
- **Bot protection**: create a Cloudflare Turnstile widget, put its site key in `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, and its
  secret key under **Authentication → Attack Protection → CAPTCHA** (provider: Turnstile).

## Later migrations

Run each new file in `migrations/` once, in name order, the same way as step 2:

| File | Milestone | What it adds |
|---|---|---|
| `20261225090000_identity_settings.sql` | M3 | Profiles, roles, settings, audit log |
| `20261225120000_opportunity_foundation.sql` | M4 | Opportunities, the six checks, statuses, reference data, daily refresh |
| `20261225150000_ai_extraction.sql` | M5 | AI usage log and spend caps, source-change flags, AI inbox columns |

Every migration is tested before you run it: `npm test -w @tvn/db` runs all of them in a throwaway Postgres.

## Types

Later: `npx supabase gen types typescript --project-id <ref> > packages/shared/src/database.types.ts`.
