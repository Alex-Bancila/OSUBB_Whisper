# Stage 1 technical notes

Facts gathered on 2026-12-04 for whoever builds Stage 1. Each fact was read from the vendor's current documentation or observed on this machine that day, unless marked **not checked**. The plan is in [stage-1-plan.md](stage-1-plan.md); terms in capitals are defined in [CONTEXT.md](../CONTEXT.md).

Nothing here has been tested against a real vendor account, because the OSUBB-owned accounts do not exist yet.

## What exists in the repository

The skeleton plus the parts of Stage 1 that need no vendor account (branch `feat/stage-1-core`).

| Piece | Where | Tested |
|---|---|---|
| Transcript model: paragraphs by speaker, Pause, Gap, Speaker label restart | `src/domain/transcript.ts` | Unit tests |
| .txt Export in Romanian, Bucharest time | `src/domain/export-txt.ts`, `time.ts` | Unit tests |
| Soniox configuration with the Glossary, cut to 8,000 characters | `src/speech/soniox/config.ts` | Unit tests |
| Soniox token mapping | `src/speech/soniox/messages.ts` | Unit tests |
| Capture layer: outages, resend, Pause, End, stream rotation | `src/speech/meeting-capture.ts`, `stream-rotation.ts` | Unit tests with a fake engine |
| One Soniox stream through `@soniox/client` 2.6.0 | `src/speech/soniox/session.ts` | **Not run**: needs a Soniox key |
| Microphone as 16 kHz 16-bit PCM in 100 ms chunks (AudioWorklet) | `src/speech/microphone.ts` | **Not run**: needs a page |
| `POST /api/soniox-key`: checks the Supabase token and the allow-list, returns a 5-minute Soniox key | `src/app/api/soniox-key/`, `src/server/` | Unit tests; not run against Soniox |
| Database: allow-list, Meetings, Transcript entries, Glossary, RLS, sign-up hook, keep-alive function | `supabase/schemas/`, one migration | 27 pgTAP tests on local Supabase |
| Keep-alive: the Worker calls `keep_alive()` every 6 hours | `custom-worker.ts`, `src/server/keep-alive.ts` | Unit tests; cron not run on Cloudflare |
| Saving while recording: batched upserts, retried, with a copy in `localStorage` until the database has it | `src/meeting/entry-saver.ts`, `rows.ts` | Unit tests; in the browser on local Supabase |
| Continuing a Meeting: a Gap for the time nothing ran, or staying in an open Pause | `src/meeting/continuation.ts` | Unit tests; in the browser |
| Pages: sign-in, Meeting list, Meeting screen (Începe, Pauză, Reia, Încheie, status, level meter, silence warning, takeover by another laptop), Corrections, .txt Export, delete, Glossary, Acces | `src/app/`, `src/meeting/use-recorder.ts` | In the browser on local Supabase with the simulated engine |
| Rehearsal tools, development only: `?test=1` (simulated engine, with buttons that cut the network for 30 s or 2 min) or `?test=soniox` (real engine); both can play an audio file instead of the microphone and switch streams after a few minutes instead of 280 | `src/speech/simulated.ts`, `src/speech/microphone.ts`, `src/app/sedinta/live-meeting.tsx` | Unit tests for an outage and an early stream switch; outage in the browser |
| Reading long lists in pages of 1,000 rows (the API returns at most 1,000 rows per request), so a long Transcript loads in full | `src/lib/paging.ts`, `src/lib/data.ts` | Unit tests |
| Unsaved local copies are tied to the person; signing out saves them first, or warns before removing them | `src/meeting/local-copy.ts`, `src/components/app-shell.tsx` | Unit tests; sign-out in the browser |
| Sign-in errors in the address are shown only as our own fixed messages, never as the address's text | `src/lib/sign-in-errors.ts` | Unit tests; in the browser |
| Reminder for a forgotten Meeting: 30 minutes without words, or a 10-hour Meeting; warning, beeps, tab title; never ends the Meeting | `src/meeting/reminder.ts`, `src/app/sedinta/forgotten-reminder.tsx` | Unit tests; in the browser with the simulated engine and 1-minute limits (both reasons, Continuă, Încheie) |
| CI on GitHub: lint, types, unit tests, both builds, and the database tests on a local Supabase | `.github/workflows/ci.yml` | Runs on every pull request |
| Pilot comparison (work package 8), Admins only, at `/comparatie`: a hand-checked reference against each engine's text; word error rate with and without diacritics, substitutions, omissions and additions, names from the Glossary (and any typed in) got right, and each mistake listed with name errors first. Accepts our .txt Export as is. Nothing is saved | `src/pilot/compare.ts`, `src/app/comparatie/` | Unit tests; in the browser with sample text |
| Google Doc Export: Drive token, folder picker (shared drives too), text uploaded and converted to a Doc, split into numbered parts above 900,000 characters, "Salvează în My Drive" if the folder refuses, then the delete prompt | `src/export/`, `src/app/sedinta/google-doc-export.tsx` | Unit tests for splitting and upload; **not run against Google**: needs the Cloud project |

All pages are static files that render in the browser; only `/api/soniox-key` runs on the Worker. That keeps the Worker's CPU use low on the free plan.

Checked in the browser on 2026-12-04 against local Supabase: an email not on the allow-list is refused at sign-up; sign-in by email link; creating a Meeting; live text from the simulated engine; Pause; reloading the tab during a Pause and resuming; End; a Correction that survives a reload; adding a Glossary term; adding someone to the allow-list. The real microphone could not be tested there (the preview browser blocks it).

The Google Doc Export is built but untested: its button stays disabled until the three `NEXT_PUBLIC_GOOGLE_` values are set at build time.

**Meeting length.** The app sets no upper limit: a Meeting runs until someone presses Încheie, with a fresh Soniox stream before each 5-hour cap. The limits left are the laptop (the tab must stay open and visible), Soniox's price per hour, and the size of one Google Doc (1.02 million characters, by Google's Drive help page; an 8-hour Meeting is roughly half that, and a longer one is split into numbered Docs).

**Reminder for a forgotten Meeting** (decided 2026-12-08). The Meeting screen warns "Ședința mai rulează. O închei?" with three short beeps and a ⚠ in the tab title when nothing has been transcribed for 30 minutes while listening (time in a Pause does not count), or once the Meeting is 10 hours old, then again every 2 hours. Continuă hides it until the next limit; Încheie opens the usual confirmation. It never ends a Meeting by itself. The limits are in `src/meeting/reminder.ts`; rehearsals can shorten them with `?test=1`.

**Hidden tab.** A browser runs a hidden tab's timers only about once a second. Held audio after an outage is therefore paced by the clock, not by timer ticks, so it still catches up at three times real time. The simulated microphone does use a timer, so rehearse with the tab visible.

**Local sign-in.** Google sign-in needs the OSUBB Google Cloud project. Until then, development builds show a second sign-in by email link; the email arrives in the local mail viewer (Mailpit, http://127.0.0.1:55434). Production builds do not show it.

**Local Supabase.** `npx supabase start` runs it in Docker on ports 55430–55439 (API 55431, database 55432, Studio 55433), because other local projects on this machine use the default ports. Schema changes go in `supabase/schemas/`, then `npx supabase db schema declarative sync --name <name> --apply` writes the migration. `npx supabase test db` runs the pgTAP tests.

**Memory during an outage.** Held audio is 32 KB a second, about 115 MB an hour, kept in the browser tab's memory. An outage of several hours is therefore possible on a normal laptop, but not unbounded.

Checks of the skeleton, run on Windows 11 with Node 24.13.1 (rerun on the branch on 2026-12-04: lint, typecheck, 62 unit tests, the Cloudflare build and the pgTAP tests pass):

| Command | Result |
|---|---|
| `npm run lint` | Passes |
| `npm run typecheck` | Passes |
| `npm test` | Passes with no test files |
| `npm run build` | Passes; `/` is prerendered as static |
| `npx opennextjs-cloudflare build` | Passes; Worker is 877 KiB compressed (4,147 KiB raw) |
| `opennextjs-cloudflare preview` | Serves the page with HTTP 200 on the local Workers runtime, but only with a short state path (see "Windows" below) |
| `npm audit` | 4 moderate findings, all one advisory in `terser`, pulled in by the adapter's build tooling. The only offered fix downgrades the adapter to 0.2.1 |

Not done: no deploy, no git repository, no commit.

## Cloudflare and Next.js

**Adapter choice.** Cloudflare's own Next.js guide (dated 2026-11-05) now recommends vinext, which is in beta and re-implements Next.js. The skeleton uses the OpenNext adapter with real Next.js instead, which Cloudflare lists as the alternative path. This choice was mine and has not been confirmed.

**Supported and unsupported features** (opennext.js.org/cloudflare):

- All Next.js 16 minor versions are supported. Only the Node.js runtime works; `runtime = 'edge'` does not.
- `proxy.ts` (Next.js 16 middleware) has experimental support since adapter 1.20.3, and the adapter's build prints that it is "not officially maintained". Avoid it.
- Cache Components are "not fully supported on Cloudflare yet" (the adapter's build warning; tracked in opennextjs-cloudflare PR 1318). `create-next-app` 16.5 turns `cacheComponents` and `partialPrefetching` on by default; both are turned off in `next.config.ts`. `'use cache'` is therefore unavailable.

**Caching.** `open-next.config.ts` uses the static-assets incremental cache, which serves prerendered pages from Workers Static Assets with no R2, KV, D1 or Durable Object binding. It is read-only: revalidation is not supported. Pages must be fully static or rendered per request.

- The cache is filled by `opennextjs-cloudflare preview`, `deploy` and `upload`. It is not filled by `opennextjs-cloudflare build` or by plain `wrangler dev` (observed).
- If revalidation is ever needed, OpenNext's small-site set is an R2 bucket (`NEXT_INC_CACHE_R2_BUCKET`), a Durable Object queue (`NEXT_CACHE_DO_QUEUE`) and a D1 tag cache (`NEXT_TAG_CACHE_D1`).

**Plan limits** (developers.cloudflare.com/workers/platform/limits, OpenNext docs):

| Limit | Workers Free | Workers Paid |
|---|---|---|
| Requests | 100,000 a day | Usage-based |
| CPU time per request | 10 ms | 30 s by default, up to 5 min |
| Subrequests per request | 50 | Not looked up |
| Worker size, compressed | 3 MiB | 10 MiB |

- Server-rendering a page is typically reported at 10–20 ms of CPU, so the Free plan only fits if pages are static and route handlers are light. Whether the real app fits is unknown until it is deployed.
- There is no wall-clock limit on a response that is still streaming to a connected client.

**Windows.** OpenNext states that Windows "full support is not guaranteed" and recommends WSL or a Linux CI build. On this machine the build and the local preview both worked. One failure was found and explained: the local Workers runtime stops with `SQLITE_CANTOPEN` when the project folder's path is long, because its state files then exceed about 258 characters. A shorter project path fixes it, as does `--persist-to <short folder>`. WSL (Ubuntu 24.04) and Docker 29.8.0 are installed if a Linux build is needed.

**Environment variables.**

- Local Next.js development reads `.env.local`. The local Workers runtime reads `.dev.vars`.
- In production, values are set on the Worker. `NEXT_PUBLIC_` values are inlined at build time, so they must be present when the build runs.
- `opennextjs-cloudflare deploy -- --keep-vars` keeps variables set in the dashboard.

**Custom domain.** The route form is `"routes": [{ "pattern": "<subdomain>.osubb.ro", "custom_domain": true }]`. **Not checked:** I believe this needs osubb.ro's DNS to be managed in the same Cloudflare account. Where osubb.ro's DNS is hosted today is an open question for OSUBB.

## Soniox (speech engine)

Source: docs.soniox.com.

**Connection.**

- Endpoint: `wss://stt-rt.soniox.com/transcribe-websocket`. An EU host `stt-rt.eu.soniox.com` exists; its path is **not checked**. Regions (US, EU, Japan, India) are chosen per project on request.
- Browser authentication: pass the key as WebSocket protocols `["soniox-api-key", key]`. Sending `api_key` in the first message is deprecated and refused from 15 January 2027.
- Limits: 10 concurrent streams, 100 requests a minute, 2,097,144 bytes per audio message.
- Real-time audio and transcripts are not stored by Soniox.

**Short-lived keys.** `POST https://api.soniox.com/v1/auth/temporary-api-key` with `{usage_type: "transcribe_websocket", expires_in_seconds: 1–3600, client_reference_id?, single_use?, max_session_duration_seconds?: 1–18000}` returns `{"api_key": "snx_temp_...", "expires_at": ...}`. Expiry only limits opening new streams; an open stream continues.

**First message (configuration).**

| Field | Value for this app |
|---|---|
| `model` | `"stt-rt-v6"` (v5 is deprecated) |
| `audio_format`, `sample_rate`, `num_channels` | `"pcm_s16le"`, `16000`, `1`, or `"auto"` for a container format |
| `language_hints` | `["ro", "en"]` |
| `language_hints_strict` | Leave off; Soniox does not recommend it for mixed-language speech |
| `enable_speaker_diarization` | `true` |
| `enable_endpoint_detection`, `max_endpoint_delay_ms` | Optional, for paragraph breaks |
| `context` | The Glossary: `{general: [{key, value}], text, terms: [...]}` |
| `enable_reconnect` | `true` (see "Outage" below) |
| `idle_timeout_ms` | 3,000–20,000; default 20,000 |

- `context` is limited to 8,000 tokens, about 10,000 characters, and is billed as input text at $4 per million tokens.

**Responses.** `{"tokens": [{text, start_ms, end_ms, confidence, is_final, speaker, language}], final_audio_proc_ms, total_audio_proc_ms}`.

- Final tokens are sent once and must be appended. Non-final tokens are replaced by each new response.
- `speaker` is a string, `"1"`, `"2"` and so on, with at most 15 speakers per stream.
- Special tokens: `<end>` marks an endpoint; `<fin>` follows a `{"type": "finalize"}` request.
- A finished stream sends `{"tokens": [], "finished": true}`. Errors arrive as `{error_code, error_type, error_message, request_id}` and the socket closes.

**Ending, pausing and keeping alive.**

- End a stream with an empty text frame.
- Send `{"type": "keepalive"}` at least every 20 seconds when no audio is flowing.
- Idle and paused time is billed for the full stream duration. On Pause, close the stream and open a new one on resume.

**Five-hour cap.** One stream ends at 300 minutes with error 413 `max_duration_reached`; open a new connection before that. Soniox does not say whether speaker numbers stay the same across two separate streams, so the app must expect Speaker label numbering to restart. **Needs a live test.**

**Outage.** With `enable_reconnect`, the docs say to resend the buffered audio straight away and that the server paces it. Resent audio is processed faster than real time, speakers are kept across the reconnect, and a reconnect may use an expired short-lived key to resume its own stream. No maximum backlog or speed is documented. **Needs a live test** with a long outage.

From reading the `@soniox/client` 2.6.0 source (not the docs): the SDK continues the same stream only while the drop is shorter than the stream's idle timeout (at most 20 s). After that it opens a fresh stream, retries 3 times, and keeps at most 1,000 audio chunks, dropping the oldest. That does not meet decision 21 (hold all audio through an outage), so `MeetingCapture` sits above the SDK: it holds all audio in memory, resends audio that was sent but never finalised, sends the backlog at 3× real time on a fresh stream (the speed is a guess until tested), and records a Speaker label restart for each new stream.

**Other.** The official browser SDK is `@soniox/client`. A file-transcription API exists (`stt-async-v6`, $0.10 an hour against $0.12 an hour for real time) and is the fallback if a long backlog cannot be resent.

## Supabase

Sources: supabase.com/docs and supabase.com/changelog.

**Keys.** Use the publishable key (`sb_publishable_...`) in the browser and a secret key (`sb_secret_...`) only on a server. The legacy `anon` and `service_role` keys work "until the end of 2026", so a new project should not use them. Documented variable names for Next.js are `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

**Tables are not exposed automatically.** Since 2026-05-30, new projects do not expose new `public` tables to the Data API. Each table needs explicit grants in the same migration as its Row Level Security, for example `grant select, insert, update, delete on public.<table> to authenticated;`. Without a grant the API returns error 42501. This app needs no grant to `anon`, because every screen requires sign-in.

**Row Level Security rules to follow** (Supabase's security checklist):

- Enable it on every table in `public`.
- Write policies as `to authenticated` plus a predicate on who the caller is. `to authenticated` alone lets any signed-in user read every row.
- An UPDATE policy needs both `using` and `with check`, and UPDATE also needs a SELECT policy or it silently changes nothing.
- Never base a decision on `user_metadata`; users can edit it. The Admin flag belongs in the allow-list table.
- Avoid `security definer` functions in `public`; they bypass Row Level Security and are callable by everyone.

**Verifying the caller on the server.** `supabase.auth.getClaims(jwt?)` verifies an access token. On projects with asymmetric signing keys, which is the default for new projects, it verifies locally against a cached key set without calling Supabase. The claims include `sub` and `email`. The signature was confirmed in the installed supabase-js 2.120.0.

**Sign-in with Google.**

- In Google Cloud, create an OAuth client of type "Web application". Add the app's origin as an authorised JavaScript origin, and the callback URL shown on Supabase's Google provider page as the authorised redirect URI. Scopes: `openid`, `userinfo.email`, `userinfo.profile`.
- Paste the client ID and secret into Supabase's Google provider page.
- Client code is `supabase.auth.signInWithOAuth({ provider: 'google' })`.
- For an app that keeps the session in the browser, the implicit flow needs no further step. The server-side flow needs a callback route, `exchangeCodeForSession`, the `@supabase/ssr` package and cookies.
- Supabase's documented Next.js server-side pattern refreshes tokens in `proxy.ts`, which is the part that is experimental on Cloudflare.
- Google's consent screen shows `<project-id>.supabase.co` unless the Supabase project has a custom domain. **Not checked:** whether a custom domain needs a paid plan.

**Allow-list.** Supabase has a "Before User Created" hook: a Postgres function `(event jsonb) returns jsonb`. The email is at `event->'user'->>'email'`. Returning `'{}'` allows the sign-up; returning `{"error": {"http_code": 403, "message": "..."}}` rejects it. The function needs `grant execute ... to supabase_auth_admin` and `revoke execute ... from authenticated, anon, public`.

- The hook runs only when a user is first created. Removing someone from the allow-list later does not stop an account that already exists, so Row Level Security must check the allow-list on every query. The hook is an extra layer, not the control.
- The page does not say which plans include the hook. **Not checked.**

**Free plan pausing.** Supabase pauses Free projects that show low activity over 7 days. It says "a few user requests to the database each day" over the previous week is typically enough to avoid it. A warning email arrives about a week before the pause, and a paused project can be restored from the dashboard for 90 days. With one Meeting a week, this project is likely to be paused between Meetings.

**Decided on 2026-12-04: keep the project active with a small scheduled query** (the alternatives were a paid plan or restoring from the dashboard before each Meeting). What the build needs to know:

- Supabase's own page lists making API calls to the project as a way to prevent a pause. Its terms were not read beyond that page.
- Supabase's wording is "a few" database requests each day, so schedule the query a few times a day, not once. The threshold is not published, so this is not guaranteed; the warning email to the project owner is the safety net, which is one more reason the account must sit under an OSUBB-owned mailbox that someone reads.
- The request must reach the database through the Data API. It must not require opening any table to `anon`; a tiny function that returns a constant, or a secret key held as a Worker secret, are the two obvious ways. The choice is left to the build.
- Cloudflare Cron Triggers can run it: `"triggers": { "crons": ["0 */6 * * *"] }` in `wrangler.jsonc`, in UTC. Workers Free allows 5 Cron Triggers per account, 10 ms of CPU per run and 50 subrequests. One outgoing request should fit, since my understanding is that waiting on the network does not count as CPU time. **Not checked.**
- The adapter's generated Worker exports only a `fetch` handler. A scheduled handler needs a custom worker file that imports the handler from `./.open-next/worker.js`, exports `{ fetch: handler.fetch, scheduled }`, and replaces `main` in `wrangler.jsonc` (opennext.js.org/cloudflare/howtos/custom-worker).
- Locally, Cron Triggers do not fire by themselves; call `http://localhost:8787/cdn-cgi/local/scheduled` to run one.
- Cron changes can take up to 15 minutes to take effect after a deploy.

**Command-line tool.** Version 3 (released 2026-11-04) works against the local stack by default. Hosted commands need `--remote` and ask for confirmation, which CI must answer with `--yes`. `supabase init` now writes `supabase/config.jsonc`. For declarative schemas in `supabase/schemas/`, use `supabase db schema declarative sync`. The local stack needs Docker.

**Client library.** supabase-js needs Node.js 22 or later and TypeScript 5 or later. It retries GET requests on transient errors by default.

## Google Drive and the folder picker

Sources: developers.google.com/drive and developers.google.com/workspace/drive/picker.

- The scope `https://www.googleapis.com/auth/drive.file` is non-sensitive, so it avoids Google's sensitive-scope verification.
- Get a token at Export time with Google Identity Services: `google.accounts.oauth2.initTokenClient({client_id, scope, callback})`, then `requestAccessToken()`. It needs a click, returns a short-lived token and no refresh token. This is a separate consent from the Supabase sign-in.
- Picker for folders: `google.picker.DocsView` with `setIncludeFolders(true)`, `setSelectFolderEnabled(true)` and `setEnableDrives(true)` for shared drives. Build with `PickerBuilder` using `.setOAuthToken(token)`, `.setDeveloperKey(apiKey)` and `.setAppId(cloudProjectNumber)`.
- Enable the "Google Picker API" in the Cloud project. The API key's website restriction must include the app's domain.
- Create the Doc with a multipart upload to `POST https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true`, with metadata `{name, mimeType: 'application/vnd.google-apps.document', parents: [folderId]}` and a `text/plain` or `text/html` part of at most 5 MB.
- Google's Picker sample says the API key's website restrictions must also include `https://docs.google.com/*`, or the picker reports an invalid developer key.
- The documentation does not confirm that picking a folder under `drive.file` grants the right to create a file inside it. **Needs a live test.** If it does not, the fallbacks are to create the Doc in the user's Drive root and let them move it, or to request a broader scope.

## Status of the plan's "Verify first" list

| # | Check | Status |
|---|---|---|
| 1 | Outage backlog | Documented as supported through `enable_reconnect`; no documented limit. Live test still needed |
| 2 | Stream switch at 5 hours | Cap confirmed. Speaker numbering across separate streams is undocumented. Live test still needed |
| 3 | Next.js on Cloudflare | Skeleton builds and runs on the local Workers runtime. Not deployed. Sign-in and the key-issuing route are not built. Free-plan CPU fit unknown |
| 4 | Folder picker | Configuration known. Create-in-picked-folder right is undocumented. Live test still needed |
| 5 | Supabase free plan when idle | Answered: it pauses after about a week of low activity. Decided: a small scheduled query keeps it active |
| 6 | Engine settings | Answered from documentation: Glossary through `context`, `language_hints: ["ro", "en"]`, keys valid up to 3,600 seconds for opening a stream |

## Recommendations not yet agreed

These are my proposals for the build. None has been confirmed.

- **No `proxy.ts` and no server-side session.** Keep the Supabase session in the browser with supabase-js. Route handlers receive the access token in an `Authorization: Bearer` header and verify it with `getClaims(token)`, then check the allow-list. This avoids the experimental middleware and keeps pages static, which suits the Free plan's CPU limit.
- **Allow-list enforced in Row Level Security**, with the Before User Created hook as an optional second layer.
- **Close the Soniox stream on Pause**, because paused time is billed.
- **Rotate the stream well before 300 minutes**, and mark in the Transcript that Speaker label numbering restarted.
- **Database schema as declarative files** in `supabase/schemas/`, tested against the local stack in Docker.
