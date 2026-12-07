# Meeting Transcription

A web app that writes down an OSUBB meeting in Romanian as it happens, keeps only the text, and hands it over as a text file or a Google Doc.

**Status:** Stage 1 is built except the Google Doc Export: sign-in, Meetings with Pause and End, live text, Corrections, .txt Export, Glossary and allow-list. It has run only on local Supabase with a simulated speech engine; nothing has run against real Soniox, Supabase, Google or Cloudflare accounts. See [the technical notes](docs/stage-1-technical-notes.md#what-exists-in-the-repository).

## Read first

- [CONTEXT.md](CONTEXT.md): the project's vocabulary (Meeting, Transcript, Operator, Pause, Gap and so on).
- [docs/stage-1-plan.md](docs/stage-1-plan.md): what Stage 1 delivers, the decisions taken and the work packages.
- [docs/stage-1-technical-notes.md](docs/stage-1-technical-notes.md): vendor facts checked on 2026-12-04 and what still needs a live test.
- [docs/adr/](docs/adr/): decisions that are hard to reverse.
- [reports/](reports/) and [research_notes/](research_notes/): the earlier research on existing apps and speech engines.

## Stack

Next.js 16 (App Router, TypeScript, Tailwind) deployed to Cloudflare Workers through the OpenNext adapter, with Supabase for sign-in and the database, and Soniox for speech-to-text.

## Commands

Requires Node.js 22 or later.

| Command | What it does |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Next.js development server on port 3000 |
| `npm run lint` | ESLint |
| `npm run typecheck` | Generate route types, then type-check |
| `npm test` | Run the tests once (Vitest) |
| `npm run build` | Next.js production build |
| `npm run preview` | Build for Cloudflare and run it on the local Workers runtime |
| `npm run deploy` | Build for Cloudflare and deploy |
| `npx supabase start` | Local Supabase in Docker (API on port 55431, Studio on 55433) |
| `npx supabase db reset` | Rebuild the local database from the migrations and `supabase/seed.sql` |
| `npx supabase test db` | Database access tests (pgTAP) |

### Setting up the accounts

The step-by-step guide for Supabase, Google Cloud, Cloudflare and Soniox, and which values to send the developer, is in [docs/account-setup.md](docs/account-setup.md).

### First Admin and sign-up rule

Only emails in `allowed_users` can use the app. On a new Supabase project, add the first Admin in the SQL editor:

```sql
insert into public.allowed_users (email, is_admin) values ('someone@osubb.ro', true);
```

Then, under Authentication → Hooks, enable the Before User Created hook with the Postgres function `private.hook_before_user_created`, so nobody outside the list can create an account.

### Trying it locally

1. `npx supabase start`, then copy its API URL and publishable key into `.env.local` (see `.env.example`).
2. `npm run dev` and open http://localhost:3000.
3. Sign in with the development-only email link as `admin@example.org` (the seed makes it an Admin). The email arrives in Mailpit at http://127.0.0.1:55434.
4. Add `&test=1` to a Meeting's address to use a simulated microphone and speech engine. The test panel can cut the simulated network, switch streams after a few minutes, or play an audio file instead of the microphone. `&test=soniox` keeps the real engine (it needs `SONIOX_API_KEY` in `.env.local`) with the same panel.

Before `npm run preview`, copy `.dev.vars.example` to `.dev.vars`. For local development, copy `.env.example` to `.env.local` and fill it in.

### Windows

The Cloudflare build and preview work on Windows, but the adapter's authors do not guarantee it. If the preview fails with `SQLITE_CANTOPEN`, the project folder's path is too long: move the project to a shorter path, or add `-- --persist-to <a folder with a short path>` to the preview command.

## Accounts to create

All under an OSUBB-owned email address, not a personal one.

| Service | What is needed from it |
|---|---|
| Supabase | A project; its URL and publishable key; Google enabled as a sign-in provider |
| Cloudflare | A Workers account; the subdomain of osubb.ro pointed at the Worker |
| Soniox | An API key, kept on the server only |
| Google Cloud | An OAuth client for sign-in; later, the Picker API and an API key for the Google Doc Export |

Never commit keys. `.env*` and `.dev.vars*` are ignored by git, except the two example files.
