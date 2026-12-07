# Setting up the accounts

A step-by-step guide to the four vendor accounts the app needs, in the order that works best. Each vendor depends on values from the one before, so do them in this order.

Everything here was written from the vendors' documentation (checked 2026-12-04, see [stage-1-technical-notes.md](stage-1-technical-notes.md)) and has not been tried on a real account yet. If a screen looks different, follow the screen and note the difference so this page can be corrected.

## Before you start

- **Use an OSUBB-owned email for every account** (decision 16), with a mailbox someone reads. Supabase sends its "your project will be paused" warning there, and Google, Cloudflare and Soniox send billing and security notices.
- **Keep secrets out of chat, email and the repository.** Each secret goes straight from one vendor's page into another vendor's settings. The table at the end says which values are safe to send to the developer.
- Pick the subdomain now (for example `transcriere.osubb.ro`). It is needed in three places below. This guide writes it as `https://<app>`.

## 1. Supabase (database and sign-in)

1. Sign in at supabase.com with the OSUBB account and create an **organization** for OSUBB on the Free plan.
2. Create a **project**:
   - Name: anything clear, for example `transcriere`.
   - Region: an EU region, for example Frankfurt (`eu-central-1`). The text of Meetings is personal data, so keep it in the EU.
   - Database password: generate one and store it in OSUBB's password manager. It is only needed for `supabase db push` below.
3. Apply the database schema from a computer with this repository:

   ```powershell
   npx supabase login
   ```

   ```powershell
   npx supabase link --project-ref <project-ref>
   ```

   ```powershell
   npx supabase db push --remote
   ```

   The project ref is the 20-letter id in the project's URL. `db push` asks for the database password and for confirmation.
   - `supabase login` opens a browser and creates a token with full access to the account. That is fine on your own computer. For CI, make a scoped token instead (Supabase account settings, Access Tokens).
   - Do **not** run `supabase config push`: `supabase/config.jsonc` holds local development settings and would overwrite the hosted ones.
4. **Add the first Admin.** In the SQL editor, run (with the real address):

   ```sql
   insert into public.allowed_users (email, is_admin) values ('someone@osubb.ro', true);
   ```

   Further people are added in the app, on the Acces page.
5. **Turn on the sign-up rule.** Authentication → Hooks → add a "Before User Created" hook of type Postgres function, and choose `private.hook_before_user_created`. It refuses sign-ups from addresses that are not on the allow-list.
   - Not checked: whether this hook is available on the Free plan. If it is not, the app still works: Row Level Security checks the allow-list on every request, and the hook is only an extra layer.
6. **URL configuration.** Authentication → URL Configuration:
   - Site URL: `https://<app>`
   - Redirect URLs: `https://<app>/**`
7. **Leave the Google provider for now**; it needs the Google client from step 2.4.
8. Note two values from Project Settings → API Keys (or the Connect button):
   - Project URL, `https://<project-ref>.supabase.co`
   - Publishable key, `sb_publishable_...`

   Do not create or copy a secret key (`sb_secret_...`) or the legacy `service_role` key. The app does not use either.

The Free plan pauses a project after about a week with little activity. The Worker's scheduled run (step 3.5) calls the database every 6 hours to prevent that. If a "will be paused" email still arrives, tell the developer.

## 2. Google Cloud (sign-in with Google and the Google Doc Export)

1. Sign in at console.cloud.google.com with the OSUBB account. If osubb.ro uses Google Workspace, create the project inside the osubb.ro organization so it does not belong to one person.
2. Create a **project**, for example `osubb-transcriere`. On its dashboard, note the **project number** (digits, not the project id).
3. **OAuth consent screen** (Google Auth Platform → Branding / Audience):
   - App name: for example "Transcriere ședințe OSUBB"; support and developer contact: the OSUBB address.
   - Audience: **Internal** if everyone who will sign in has an osubb.ro Google Workspace account. Internal apps need no Google review. If some people sign in with other Google accounts, choose **External** and publish the app ("In production"); with only non-sensitive scopes Google should not require a review.
   - Scopes (Data Access): `openid`, `.../auth/userinfo.email`, `.../auth/userinfo.profile` and `.../auth/drive.file`. The last one lets the app create files in Drive and open only files it created or the user picked; it is non-sensitive.
   - Authorized domains: `osubb.ro` and `<project-ref>.supabase.co` (Supabase's Google guide asks for the latter).
4. **OAuth client** (Google Auth Platform → Clients → Create client), type **Web application**:
   - Authorized JavaScript origins: `https://<app>` and `http://localhost:3000` (for development).
   - Authorized redirect URIs: `https://<project-ref>.supabase.co/auth/v1/callback` (the exact value is shown on Supabase's Google provider page).
   - Create it, then copy the **client ID** and **client secret**.
5. Back in **Supabase**: Authentication → Sign In / Providers → Google. Turn it on and paste the client ID and client secret. The secret goes only here.
6. **Enable two APIs** (APIs & Services → Library): **Google Drive API** and **Google Picker API**.
7. **API key for the folder picker** (APIs & Services → Credentials → Create credentials → API key), then restrict it:
   - Application restrictions: Websites, with `https://<app>/*`, `http://localhost:3000/*` and `https://docs.google.com/*` (Google's picker sample says the last one is required).
   - API restrictions: only Google Picker API.

   This key is sent to the browser by design; the restrictions are what protect it.

Google's sign-in page will show `<project-ref>.supabase.co` as the app it is signing in to, unless the Supabase project has a custom domain. That is expected.

## 3. Cloudflare (hosting)

1. Sign in at dash.cloudflare.com with the OSUBB account. The Workers Free plan is enough to start (10 ms CPU per request; the app's pages are static, so this should fit).
2. **Put osubb.ro on this account**, if it is not there already. This depends on where osubb.ro's DNS is managed today; whoever manages the domain must move its nameservers to Cloudflare, or the app gets a `*.workers.dev` address until then. Moving DNS can break email and existing sites if records are missed, so copy every existing record first.
3. **Create the Worker from the GitHub repository** (Workers & Pages → Create → Import a repository), choosing `Alex-Bancila/OSUBB_Whisper`:
   - Worker name: `meeting-transcription` (must match `wrangler.jsonc`).
   - Build command: `npx opennextjs-cloudflare build`
   - Deploy command: `npx opennextjs-cloudflare deploy`
   - Production branch: `main`.

   Cloudflare then builds and deploys on every push to `main`.
4. **Variables.** In the Worker's settings:
   - **Build variables** (Settings → Build → Variables and secrets), because Next.js writes `NEXT_PUBLIC_` values into the pages while building:
     - `NEXT_PUBLIC_SUPABASE_URL`
     - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
     - `NEXT_PUBLIC_GOOGLE_CLIENT_ID`
     - `NEXT_PUBLIC_GOOGLE_PICKER_API_KEY`
     - `NEXT_PUBLIC_GOOGLE_PROJECT_NUMBER`
   - **Runtime variables** (Settings → Variables and secrets):
     - `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` again, as plain text; the scheduled keep-alive reads them at run time.
     - `SONIOX_API_KEY` as a **Secret** (step 4.3).
   - Redeploy after changing build variables, since they only take effect in a new build.
   - Do not deploy with `npm run deploy` from a computer that has a `.env.local` pointing at local Supabase: those values would be built into the pages.
5. **Scheduled run.** `wrangler.jsonc` already asks for a run every 6 hours (`0 */6 * * *`, UTC). After the first deploy, check the Worker's Settings → Trigger Events lists it. A change can take up to 15 minutes to show.
6. **Custom domain**, once osubb.ro is on the account: Worker → Settings → Domains & Routes → Add → Custom domain → `<app>`. Then tell the developer the subdomain, so the commented `routes` entry in `wrangler.jsonc` can be filled in.

## 4. Soniox (speech engine)

1. Sign up at soniox.com with the OSUBB account and open the console.
2. Add a payment method or credit. Real-time transcription is billed per hour of audio (about $0.12 an hour when checked); a paused Meeting closes the stream and is not billed.
   - Optional: Soniox offers an EU region per project on request. The app currently uses the default (US) host; ask the developer before switching, as the address changes.
3. Create an **API key** for the project and paste it straight into the Cloudflare Worker as the secret `SONIOX_API_KEY` (step 3.4).
4. For local tests with the real engine (`?test=soniox`), the developer needs a key too. Either create a second key for development and share it through OSUBB's password manager, or add it to `.env.local` on the developer's computer yourself. Do not send it by chat or email.

## 5. What to send to the developer

| Value | Where it comes from | Send it? |
|---|---|---|
| Chosen subdomain | Your decision | Yes |
| Supabase project URL and project ref | Supabase step 1.8 | Yes |
| Supabase publishable key (`sb_publishable_...`) | Supabase step 1.8 | Yes; it is public by design |
| Google OAuth client ID | Google step 2.4 | Yes; public by design |
| Google Picker API key | Google step 2.7 | Yes; public by design, protected by its restrictions |
| Google project number | Google step 2.2 | Yes |
| Supabase database password | Supabase step 1.2 | **No**; password manager only |
| Supabase secret or `service_role` key | not needed | **No**; do not create one |
| Google OAuth client secret | Google step 2.4 | **No**; only into Supabase |
| Soniox API key | Soniox step 4.3 | **No**; only into Cloudflare, or a password manager |
| Any account password or sign-in code | | **No** |

To give the developer access instead of values, invite them as a member: a Developer role on the Supabase organization, a project role in Google Cloud, a Workers role on the Cloudflare account. Then they can read the public values themselves.

## 6. First checks after setup

These are the "Verify first" items in [the plan](stage-1-plan.md#verify-first) that need real accounts:

1. Open `https://<app>`, sign in with Google as the first Admin, and add a second person on the Acces page.
2. Sign in with an address that is not on the list; it must be refused.
3. Start a short test Meeting with the microphone, Pause, Reia, End, and Export a .txt.
4. Export to a Google Doc in a shared-drive folder (check 4).
5. A day later, check the Worker's scheduled runs succeeded (Worker → Logs or Observability).
6. The longer Soniox tests (an outage of several minutes, a stream switch) can then run from a developer computer with `?test=soniox`.
