# Stage 1 plan: live Transcripts for board Meetings

Stage 1 gives OSUBB a web app that writes down an 8-hour board Meeting in Romanian as it happens, keeps only text, and hands the result over as a .txt file or a Google Doc. Terms in capitals are defined in [CONTEXT.md](../CONTEXT.md). Decisions were taken in the planning session of 2026-12-04.

## What Stage 1 delivers

- An Operator signs in with Google on a laptop, starts a Meeting and sees Romanian text appear live. Each paragraph carries the clock time and a Speaker label, for example `[14:32] Vorbitor 2: ...`.
- Pause stops all listening and leaves a marker with its start and end time.
- A Meeting survives breaks, crashes, network outages and a change of laptop. It ends only when someone presses End.
- After End, the Operator can make Corrections, then Export as .txt or as a Google Doc into a folder picked at that moment. After a Google Doc Export the app asks whether to delete its own copy.
- A Glossary screen and an allow-list screen.
- No audio is stored, with the two exceptions recorded in [ADR 0001](adr/0001-audio-never-reaches-our-server.md).

## Decisions

| # | Topic | Decision |
|---|---|---|
| 1 | Build or adopt | Build in parallel with testing the ready-made Soniox app; stop if that app proves good enough |
| 2 | Device | Laptop only: Chrome or Edge, on a charger, tab kept visible |
| 3 | Relation to the OSUBB app | Fully standalone ([ADR 0002](adr/0002-standalone-from-the-osubb-app.md)) |
| 4 | Sign-in | Each person's own Google account, restricted by an allow-list |
| 5 | Interruptions | The same Meeting and Transcript continue until someone presses End |
| 6 | Meeting form | Usually one room; remote people join on a different laptop; microphone only |
| 7 | Fully online Meetings | Call played through the laptop speakers, or Meet captions with Tactiq. Direct call-audio capture is the first item after Stage 1 |
| 8 | Pause | One button; no audio leaves the laptop; marker with times, never the reason |
| 9 | Paragraph contents | Clock time and Speaker label; no names |
| 10 | Who can open a Transcript | Its Operator and Admins |
| 11 | Retention | Kept until deleted by hand; the app offers deletion after a Google Doc Export |
| 12 | Google Doc location | A folder picked at each Export |
| 13 | Where audio is processed | Not a criterion; the engine is chosen on accuracy and price |
| 14 | Telling participants | An OSUBB procedure; the app does not enforce it |
| 15 | Stack and host | Next.js and Supabase, hosted on Cloudflare on a subdomain of osubb.ro |
| 16 | Vendor accounts | All registered under an OSUBB-owned email |
| 17 | Corrections | After the Meeting has ended; the corrected text replaces the original |
| 18 | Admin screens | Glossary and allow-list both get a screen |
| 19 | Languages | Romanian with English terms mixed in |
| 20 | Engine comparison | One 10–15 minute pilot clip is recorded, compared across engines, then deleted |
| 21 | Network outage | The laptop holds all audio in memory, sends it on reconnect, then discards it |
| 22 | Microphone | Compare the laptop microphone with a borrowed speakerphone in the pilot, then decide |
| 23 | Done | One real 8-hour board Meeting transcribed end to end (see "Done" below) |
| 24 | Supabase idle pause | A small scheduled query, a few times a day, keeps the free project from being paused between Meetings (decided 2026-12-04, after the planning session) |

### Defaults chosen without asking

Change any of these that are wrong.

- **Engine:** Soniox first, behind a swappable interface. Switch only if the pilot clip shows another engine clearly better, especially on names.
- **Who edits the lists:** anyone on the allow-list edits the Glossary; only Admins edit the allow-list.
- **One laptop at a time:** continuing a Meeting on another laptop takes it over after a confirmation. Only its Operator or an Admin can continue it.
- **Forgotten Meetings:** a Meeting never ends by itself; it is listed as unfinished until someone ends it.
- **Text file:** UTF-8, one paragraph per block in the form `[14:32] Vorbitor 2: text`, with Pause and Gap markers inline.
- **Delete prompt:** shown after a successful Google Doc Export only, not after a .txt Export.
- **Status on screen:** the Operator always sees whether the app is listening, paused or disconnected. This is for the Operator, not a notice to participants.
- **"Operator":** my word for the person running the app; rename it if OSUBB has its own.

## Verify first

These unknowns could change the design, so each gets a small experiment before the feature that depends on it is built.

Status on 2026-12-04, after reading the vendors' documentation and building the project skeleton. No check has been run against a real account yet. Details and sources are in [stage-1-technical-notes.md](stage-1-technical-notes.md).

1. **Outage backlog.** Whether Soniox's live stream accepts held audio faster than real time. If not, the backlog goes to its file transcription instead, and the text is slotted in at the right clock time.
   - *Status:* documented as supported: on reconnect the held audio is resent at once and processed faster than real time. No limit is documented, so a long outage still needs a live test.
2. **Stream switch.** Soniox caps one stream at 5 hours. Confirm text is not lost at the switch, and whether Speaker label numbering restarts (if so, the Transcript marks the reset).
   - *Status:* the cap is confirmed (300 minutes). Speaker numbering across two separate streams is not documented; plan for it to restart. Live test still needed.
3. **Next.js on Cloudflare.** That the app, Supabase Google sign-in and the key-issuing route run there, and which Cloudflare plan limits apply.
   - *Status:* the skeleton builds and runs on Cloudflare's local runtime; nothing is deployed. The free plan allows 10 ms of CPU per request, which fits only if pages are static and server routes are light. Two Next.js features are unavailable or experimental on Cloudflare (Cache Components and `proxy.ts`), which shapes how sign-in is built.
4. **Folder picker.** That Google's picker with the lowest-permission Drive access can create a Doc in a picked folder, including a shared drive, by uploading text for conversion.
   - *Status:* the picker and upload settings are known. Google's documentation does not say whether picking a folder grants the right to create a file in it. Live test still needed.
5. **Supabase free plan.** How it behaves when idle between Meetings.
   - *Status:* answered and decided. A free project is paused after about a week of low activity and must be restored by hand. With one Meeting a week this would happen, so a small scheduled query keeps the project active (decision 24).
6. **Engine settings.** How the Glossary is passed as context, the Romanian-plus-English setting, and how long a short-lived key lasts.
   - *Status:* answered. The Glossary goes in the stream's `context` (about 10,000 characters at most), languages are set as hints for Romanian and English, and a short-lived key can open a stream for up to an hour after it is issued.

## Work packages

Estimates are mine, in focused working days.

| # | Package | Contents | Days |
|---|---|---|---|
| 0 | Setup and experiments | OSUBB-owned accounts, repository, first deploy on the subdomain, the six checks above, the scheduled query that keeps Supabase active | 2 |
| 1 | Live capture | Microphone to engine, live text, paragraphs with time and Speaker label, Glossary and language settings | 2 |
| 2 | Meeting lifecycle | Start, Pause with marker, End, continue after a crash, text saved as it arrives (locally and to the database) | 2 |
| 3 | Long-session reliability | Stream switch before 5 hours, reconnect with held audio, Gap markers, screen kept awake, input-level meter and silence warning | 3–4 |
| 4 | Access and lists | Google sign-in, allow-list, Admin role, Operator-and-Admin access to Transcripts, both screens | 2 |
| 5 | Corrections | Paragraph editing after End | 1–2 |
| 6 | Export | .txt, Google Doc into a picked folder, delete prompt, delete | 2 |
| 7 | Long-run rehearsal | A test mode that feeds recorded audio in place of the microphone and shortens the 5-hour cap, to rehearse 8 hours without a meeting | 1–2 |
| 8 | Pilot comparison | Clip through Soniox, Vatis Tech and Deepgram; error counts; microphone comparison | 1 |
| 9 | Acceptance fixes | Problems found in the real Meetings | 2 |
| | **Total** | | **18–21** |

As a main project this is roughly 3–4 calendar weeks. The last steps wait on board Meeting dates.

## Timeline against board Meetings

| When | What happens |
|---|---|
| Next board Meeting (A) | Soniox app and Google Docs Voice Typing run for the full day. Pilot clip recorded with the laptop microphone and, if borrowed, a speakerphone |
| Between A and B | Packages 0–3 and 8. Decision on engine, microphone, and whether the ready-made app makes the build unnecessary |
| Board Meeting B | The custom app runs for real, with manual note-taking continuing as a safety net |
| Between B and C | Packages 4–7 and fixes |
| Board Meeting C | Acceptance run |

## Done

Stage 1 is finished when one real 8-hour board Meeting has been transcribed end to end with:

- no text lost through breaks, the 5-hour stream switch and one deliberate network drop;
- Corrections made afterwards;
- an Export as .txt and as a Google Doc into a picked folder.

## Running cost

| Item | Cost |
|---|---|
| Soniox, 32 hours a month | about $3.84/month at list price |
| Cloudflare, Google sign-in and Drive | expected $0 on free plans; Cloudflare's free CPU limit is confirmed only once the app is deployed |
| Supabase | $0 on the free plan, kept active by a scheduled query (decision 24) |
| Speakerphone | one-off, only if the pilot shows a clear gain; price not researched |

## Not in Stage 1

- PV generation and the "Transformă în PV" button (Stage 2).
- Real names on Speaker labels (Stage 2).
- Capturing a call's audio directly (first item after Stage 1).
- Phones and tablets.
- Corrections while a Meeting is running.
- Any participant notice or consent step in the app.
- Any link to the OSUBB app.
- Automatic deletion of Transcripts.

## Main risks

- **Accuracy in the room.** No one has measured Romanian on meeting-room audio; expect noticeably more errors than on clean speech. The pilot clip and the microphone test are the check.
- **Eight hours in a browser tab.** Sleep, a hidden tab or a crash stops capture. Text is saved as it arrives, and anything missed shows as a Gap.
- **Held audio during an outage.** It lives only in memory, so a crash during the outage loses it.
- **Notice to participants.** The app does not enforce it, so it depends on OSUBB telling people every time. Romanian law penalises recording private conversations without right, and the Transcript is personal data.
- **Cloudflare and Next.js.** Less trodden than the default host; checked first in package 0.
