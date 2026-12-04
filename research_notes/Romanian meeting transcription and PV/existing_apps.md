# Existing off-the-shelf apps for LIVE Romanian meeting transcription from a microphone (state as of 2026-12-03)

Method note: every language-support claim below was checked on 2026-12-03 against the vendor's own help/pricing page unless marked otherwise. "Confirmed" = stated on an official page I fetched. "Unverified" = vendor page was blocked/ambiguous, or only a third-party source says it. Prices are as listed by vendors (mostly USD; EUR only where the vendor lists EUR).

## 1. Which products genuinely support Romanian for LIVE transcription (not just uploaded files)?

### Takeaway
Romanian live speech-to-text from a microphone is confirmed in: Google Docs Voice Typing, Google Meet live captions (captions only, not saved), Microsoft Teams live transcription, Word Dictate (preview language), Windows 11 voice typing (Win+H), Apple Dictation, SpeechTexter (free Chrome web app), Soniox App, Tactiq (as a capture layer on top of Meet/Teams/Zoom) and Granola (desktop only). Google Meet transcripts and Gemini "Take notes for me" do NOT support Romanian; Windows 11 Live Captions and Apple Notes audio transcription do NOT support Romanian; the Romanian vendor Vatis Tech has live Romanian only as an API, not as a ready-made app.

### Cited Findings

**Google**
- Google Docs Voice Typing: "Romanian" is in the supported-language list; works with latest Chrome, Edge and Safari; "Voice commands are available only in English. The account language and document language must both be English."; "Punctuation might not be available in every language."; the page states no time limit. — [Google Docs Help](https://support.google.com/docs/answer/4492226?hl=en)
- Google Meet live captions: Romanian is in the list (not marked beta) under "All users can use captions in these languages" (88 languages listed). Captions "only display for the parts of the conversation where you're in the meeting and have captions turned on" — the page describes no saving/export. — [Google Meet Help: Use live captions](https://support.google.com/meet/answer/15077804?hl=en)
- Romanian was first added to Meet closed captions in a 2023 Workspace update (older source). — [Google Workspace Updates, June 2023](https://workspaceupdates.googleblog.com/2023/06/expanded-language-support-for-closed-captions-translated-captions-google-meet.html)
- Google Meet transcripts: NOT available in Romanian. "Meeting transcripts are available in:" English, French, German, Italian, Japanese, Korean, Portuguese, Spanish. Eligible editions listed: Business Standard/Plus, Enterprise Starter/Standard/Plus, Workspace Individual, Teaching and Learning Upgrade, Education Plus (Nonprofits not named on the page). Transcript is delivered after the meeting to the organizer's Drive "Google Meet" folder. — [Google Meet Help: Transcripts](https://support.google.com/meet/answer/12849897?hl=en)
- Gemini "Take notes for me" in Meet: NOT available in Romanian (English, French, German, Italian, Japanese, Korean, Portuguese, Spanish; "This feature supports one language at a time"); "requires an eligible Google Workspace edition or Google AI plan"; recommended for meetings 15 min to 8 h; notes saved as a Google Doc in organizer's Drive. — [Google Meet Help: Take notes for me](https://support.google.com/meet/answer/14754931?hl=en)
- Android Live Transcribe: official help page does not list languages (could not confirm Romanian from it); Google's product page says "over 70 languages and dialects". History kept up to 3 days ("After three days, it's automatically deleted"), text can be copied or exported ("Export all stored transcription"); "Audio and transcriptions are securely encrypted and temporarily stored in the Live Transcribe app." — [Android Accessibility Help](https://support.google.com/accessibility/android/answer/9158064?hl=en); [android.com Live Transcribe](https://www.android.com/intl/en_uk/accessibility/live-transcribe/)
- Pixel Recorder: language availability varies by Pixel model; Romanian not confirmed in any result. — [Pixel Help](https://support.google.com/pixelphone/answer/16267698?hl=en)

**Microsoft**
- Teams live transcription: "Romanian (Romania)" is a supported spoken language; "The transcription appears in real time and includes each speaker's name and time stamp"; can "start a live transcription only" (recording not required); "By default, meeting organizers and co-organizers can download it as a .docx or .vtt file." Translated transcription needs Teams Premium. — [Microsoft Support: View live transcription in Teams](https://support.microsoft.com/en-us/office/view-live-transcription-in-microsoft-teams-meetings-dc1a8f23-2e20-4684-885e-2152e06a4a8b)
- Teams admin docs (updated 2026-11-07) list Romanian (Romania) among transcription languages; transcription is an admin meeting-policy toggle (on by default for new policies); "Transcripts are stored together with meeting recordings in OneDrive and SharePoint storage"; live captions are never saved. — [Microsoft Learn](https://learn.microsoft.com/en-us/microsoftteams/meeting-transcription-captions)
- Word Dictate: Romanian is a "Preview language" (a Romanian punctuation-command table exists); "The dictation feature is only available to Microsoft 365 subscribers."; "Preview Languages may have lower accuracy or limited punctuation support." — [Microsoft Support: Dictate in Word](https://support.microsoft.com/en-us/office/dictate-your-documents-in-word-3876e05f-3fcc-418f-b8ab-db7ce0d11d3c)
- Word Transcribe: "Romanian (Romania)" supported; has "Record directly in Word", but it is record-then-transcribe, limited to "300 minutes of uploaded audio per month" on Microsoft 365, and "The audio file, whether recorded or uploaded, is saved to the Transcribed Files folder in OneDrive." — [Microsoft Support: Transcribe your recordings](https://support.microsoft.com/en-us/office/transcribe-your-recordings-7fc2efec-245e-45f0-b053-2a97531ecf57)
- Windows 11 voice typing (Win+H): Romanian (Romania) is in the supported list; needs internet ("uses online speech recognition"); types into any text field. — [Microsoft Support: Voice typing](https://support.microsoft.com/en-us/windows/use-voice-typing-to-talk-instead-of-type-on-your-pc-fec94565-c4bd-329d-e59a-af033fa5689f)
- Windows 11 Live Captions: Romanian is NOT a speech-recognition language (it only appears as a source language for translation into English on Copilot+ PCs); "Generated captions are not stored anywhere on the device or the cloud." — [Microsoft Support: Live captions](https://support.microsoft.com/en-us/windows/use-live-captions-to-better-understand-audio-b52da59c-14b8-4031-aeeb-f6a47e6055df)

**Apple**
- Apple Dictation supports "Romanian (Romania)"; Live Captions does not list Romanian; "Notes: Audio Transcription" lists Cantonese, French, German, Italian, Japanese, Korean, Mandarin, Portuguese, Spanish (plus English) — no Romanian; "Phone: Call Transcription" does not include Romanian. — [Apple iOS Feature Availability](https://www.apple.com/ios/feature-availability/)

**Third-party apps — Romanian live confirmed**
- Soniox App (iOS, Android, macOS, Windows, web): Romanian is one of "60+ languages"; "transcribes Romanian audio in real time with no bot joining the call and no plugins required"; "automatically detects and labels different speakers"; "Soniox never stores your recordings and never uses your audio to train models." — [Soniox App](https://soniox.com/soniox-app); [Soniox Romanian meeting transcription](https://soniox.com/soniox-app/use-cases/romanian-meeting-transcription); [Smart Scribe Romanian](https://soniox.com/soniox-app/smart-scribe/romanian)
- SpeechTexter (free web app): Romanian is in its 70+ language list; "Powerful real-time continuous speech recognition" using Google speech recognition; desktop requires Chrome ("other browsers are not supported"); no registration. — [SpeechTexter](https://www.speechtexter.com/)
- Tactiq (Chrome/Edge extension capturing Meet/Teams/Zoom live transcript): lists "Romanian (Romania)" ro-RO for Google Meet and Microsoft Teams, "Romanian" ro for Zoom; advises to "Match your meeting platform's spoken or caption language to the language shown in Tactiq". No in-person/microphone-only mode is described. — [Tactiq Help: languages](https://help.tactiq.io/en/articles/8627989-what-languages-does-tactiq-support); [Tactiq Romanian page](https://tactiq.io/transcribe/romanian-transcription)
- Granola: Romanian is in the 31-language desktop list (macOS and Windows); NOT in the 17-language mobile list. — [Granola docs: multi-language](https://docs.granola.ai/help-center/customising-granola/multi-language)

**Third-party apps — Romanian supported, but LIVE in Romanian not confirmed / or not truly live**
- Fireflies.ai: "Romanian" (code ro) is in the supported-languages table ("languages supported for meeting transcription and summaries"); the page does not distinguish live vs post-meeting. Free-plan guide lists "Displays live transcripts and meeting notes during calls" and "Transcribe in-person meetings using the Fireflies mobile app". — [Fireflies supported languages](https://guide.fireflies.ai/articles/2973706448-learn-about-fireflies-supported-languages); [Fireflies free plan features](https://guide.fireflies.ai/articles/6176608577-free-tier-features)
- Notta: has a Romanian speech-to-text page (describes file upload; lists a generic "Transcribe live as you speak" feature without naming Romanian); official bilingual-transcription article lists Romanian among 23 languages usable via "Instant record"; Notta claims 58 transcription languages. — [Notta Romanian page](https://www.notta.ai/en/tools/romanian-speech-to-text); [Notta support: bilingual transcription](https://support.notta.ai/hc/en-us/articles/23437010425755); [Notta voice-to-text](https://www.notta.ai/en/tools/voice-to-text)
- Transkriptor (has a Romanian-language site): "peste 100 de limbi"; page is self-contradictory — says the in-person recorder converts to text "în timp real", but the mobile steps are record first, then "alege limba de transcriere și apasă pe Transcrie"; video-meeting transcripts are generated after the meeting. — [Transkriptor RO](https://transkriptor.com/ro/transcrierea-sedintei/)
- MeetGeek: "100+ languages"; "record in-person meetings using the MeetGeek mobile app"; App Store listing names Romanian (per search result); no live-transcript claim found. — [MeetGeek pricing](https://meetgeek.ai/pricing); [MeetGeek App Store](https://apps.apple.com/app/id6476133984)
- Jamie: "Notes & transcripts in 99+ languages" (Romanian not named); "In-person meetings" on every plan; no bot. No statement that a live transcript is shown. — [Jamie pricing](https://www.meetjamie.ai/pricing)
- Plaud (hardware recorder + app): Romanian is among "112+ languages", but transcription is generated per recording after the fact, one language per recording. — [Plaud support](https://support.plaud.ai/hc/en-us/articles/53422487420953-How-many-languages-does-Plaud-support-for-transcription)
- Vatis Tech (Romanian vendor): products are a Real-time API "for live Romanian speech", a Batch API, Audio Intelligence, and a "Transcription App" described as "Upload, edit and export online". No live-microphone meeting app; the homepage live demo is limited to two minutes. — [Vatis Tech](https://vatis.tech/); [Vatis pricing](https://vatis.tech/pricing)

**Romanian not confirmed**
- tl;dv: "over 30 languages"; Romanian not shown on the features page I could read. — [tl;dv languages](https://tldv.io/features/languages/)
- Read AI: "natively support more than 25 languages" (March 2026 post); Romanian not confirmed. — [Read AI blog](https://www.read.ai/post/six-new-languages-now-supported)
- Krisp: vendor pages give conflicting language counts (16–17 on product pages); Romanian not named in any result. — [Krisp meeting transcription](https://krisp.ai/es/meeting-transcription/)

**Open-source desktop options (not SaaS, but ready-to-install)**
- Meetily (free, open source, macOS/Windows): live local transcript using Whisper or Parakeet with manual language selection, local AI summaries, no cloud. — [Meetily GitHub](https://github.com/Zackriya-Solutions/meetily)
- Buzz (free, open source): "live realtime audio transcription from the microphone", offline, Whisper-based; docs warn live mode may lag and is resource-intensive. — [Buzz GitHub](https://github.com/chidiwilliams/buzz)

### Inferences
- The only zero-cost route that writes Romanian text straight into a Google Doc as people speak is Google Docs Voice Typing; the only zero-cost route with a saved, speaker-labelled live transcript is Google Meet captions (Romanian, all users) captured by Tactiq and exported to Google Docs — Google's own Meet transcript/Gemini notes cannot be used because they exclude Romanian.
- For an in-person meeting, Meet+Tactiq or Teams transcription can be used by opening a one-device meeting on a laptop in the room; all speech will then be attributed to that single participant (no real diarization).
- Whisper-based local apps (Meetily, Buzz) support Romanian in principle because Whisper is multilingual, but nothing I fetched states Romanian quality for them.

### Gaps
- Otter.ai: official supported-languages page returned HTTP 403, so current status is not verified in this session. My pre-2026 knowledge is that Otter supports only English, Spanish, French (and later Japanese), with no Romanian — treat as unverified/older.
- Android Live Transcribe: Romanian not confirmed on an official list (only "over 70 languages"); needs a check in the app's language picker.
- Notta and Fireflies: Romanian is on their language lists, but no official page explicitly says the LIVE on-screen transcript works in Romanian; needs a 5-minute hands-on test.
- Fathom, Bluedot, Sonix, Happy Scribe, Speechmatics (end-user apps), Pixel Recorder, Voice Memos: no authoritative page confirming or denying Romanian live transcription was retrieved. (Fathom/Bluedot/tl;dv are primarily bot/extension recorders for online calls; Sonix/Happy Scribe are primarily upload-based — prior knowledge, not re-verified.)
- MeetGeek's country of origin (I believe it is Romanian-founded) was not confirmed by any page fetched.
- No other Romanian-made ready-to-use live transcription/minutes app was found; Romanian-language searches returned only Transkriptor, Tactiq, Soniox and TurboScribe marketing pages.

## 2. For products that support Romanian: pricing, session length, audio storage, export, diarization, platforms, accuracy

### Takeaway
Free options (Docs Voice Typing, SpeechTexter, Meet captions + Tactiq free tier, Win+H) cost nothing but have no diarization and weak punctuation; paid single-seat options cluster at about USD 8–20/month (Tactiq Pro $8, Notta Pro $8.17, Soniox Pro $10–19.99, MeetGeek Pro $9.99–15.99, Fireflies Pro about $10–18). Only Teams (speaker names per participant), Soniox, Fireflies, Transkriptor, MeetGeek and Jamie advertise speaker identification; independent Romanian-accuracy reviews of these apps were not found.

### Cited Findings

| Product | Price / free tier | Session length | Audio stored? | Export | Speakers | Platforms | Source |
|---|---|---|---|---|---|---|---|
| Google Docs Voice Typing | Free | No limit stated | Not stated on page | Text lands directly in the Google Doc | No | Chrome, Edge, Safari (desktop) | [Google](https://support.google.com/docs/answer/4492226?hl=en) |
| Google Meet captions (+ Tactiq) | Captions free for all users; Tactiq Free = 10 transcripts/month + 5 AI credits; Pro $8/user/mo (annual), Team $16.67 | Not stated | Tactiq saves text transcript; captions themselves not saved by Meet | "Send it to Google Docs, Notion, Word or PDF" | Per participant name | Chrome/Edge extension | [Meet](https://support.google.com/meet/answer/15077804?hl=en); [Tactiq pricing](https://tactiq.io/pricing); [Tactiq RO](https://tactiq.io/transcribe/romanian-transcription) |
| Microsoft Teams live transcription | Needs an eligible Microsoft 365 licence + admin policy (page names no licence) | Not stated | Transcript stored in OneDrive/SharePoint; recording optional | .docx or .vtt | Speaker name + timestamp per participant | Teams desktop/web | [Microsoft Support](https://support.microsoft.com/en-us/office/view-live-transcription-in-microsoft-teams-meetings-dc1a8f23-2e20-4684-885e-2152e06a4a8b); [Microsoft Learn](https://learn.microsoft.com/en-us/microsoftteams/meeting-transcription-captions) |
| Word Dictate | Microsoft 365 subscription | Not stated | Not stated | Text lands in Word document | No | Word desktop/web | [Microsoft](https://support.microsoft.com/en-us/office/dictate-your-documents-in-word-3876e05f-3fcc-418f-b8ab-db7ce0d11d3c) |
| Windows 11 voice typing | Free with Windows 11 | Not stated | Not stated | Any text field (e.g. Notepad -> .txt) | No | Windows 11, online | [Microsoft](https://support.microsoft.com/en-us/windows/use-voice-typing-to-talk-instead-of-type-on-your-pc-fec94565-c4bd-329d-e59a-af033fa5689f) |
| SpeechTexter | Free, no registration | Not stated (long unbroken dictation can stall) | "doesn't store any text that you dictate"; speech processed by Google | .txt or .doc | No | Chrome desktop; some Android browsers; no iOS | [SpeechTexter](https://www.speechtexter.com/) |
| Soniox App | Free with "free credits added every week" (amount not published); Pro $19.99/mo or $10/mo billed annually ($120/yr) | Not published ("designed for extended conversations") | "never stores your recordings"; text outputs stored | Not specified ("Ready to copy, share, or edit") | Yes | iOS, Android, macOS, Windows, web | [Soniox pricing](https://soniox.com/soniox-app/pricing); [Soniox App](https://soniox.com/soniox-app) |
| Notta | Free: 120 min/month, max 3 min per conversation; Pro $8.17/mo billed annually ($97.99/yr), 1,800 min/month, 5 h per recording; Business $16.67/mo annual; "50% OFF education discount" on Pro | 5 h per recording (paid) | Not stated on pages fetched | TXT, DOCX, EXCEL, PDF, SRT (needs Pro) | Not confirmed in pages fetched | Web, mobile | [Notta pricing](https://www.notta.ai/en/pricing); [Notta RO page](https://www.notta.ai/en/tools/romanian-speech-to-text) |
| Fireflies | Free: "3 free meeting transcriptions" (unlimited if Auto Join on), "400 minutes of storage per seat", "20 free one-time AI credits", recordings "up to 2 hours" | 2 h per meeting on Free | Yes, recordings count against storage | "Download transcripts & recordings" listed (plan not specified on page) | Yes (meeting bot); in-person not stated | Web, Chrome ext, desktop, iOS/Android | [Fireflies free tier](https://guide.fireflies.ai/articles/6176608577-free-tier-features); [Fireflies pricing](https://fireflies.ai/pricing) |
| Transkriptor | 90-min free trial; Lite $9.99/mo (300 min); Pro $19.99/mo or $8.33/mo annual (2,400 min); Team $30 or $20/user/mo | Not stated | Records audio then transcribes | SRT, PDF, DOCX, TXT | Yes | Web, mobile | [Transkriptor RO](https://transkriptor.com/ro/transcrierea-sedintei/) |
| MeetGeek | Basic free: 3 h transcription/month, recordings up to 2 h each, 3 months transcript storage, 1 month audio storage; Pro $15.99 monthly or $9.99/user/mo yearly; Business $27 or $17; "30% lifetime discount" for non-profits and educational organizations | 2 h per recording on free | Yes (audio retained 1 month on free) | Google Docs/Word/Excel export (marked unavailable on Basic) | Not stated on page | Web, iOS, Android | [MeetGeek pricing](https://meetgeek.ai/pricing) |
| Jamie | Free: 10 AI notes/month, "30min meeting duration limit"; Plus EUR 21; Pro EUR 39/mo (annual); Team EUR 33/seat/mo | 30 min on Free | Not stated for app; "Hosted in EU & GDPR compliant" | Google Docs, Notion, OneNote on all plans | "Speaker recognition & memory" | Desktop, mobile; in-person supported | [Jamie pricing](https://www.meetjamie.ai/pricing) |
| Granola (desktop) | Not retrieved | Not retrieved | Not retrieved | Not retrieved | Not retrieved | macOS, Windows (Romanian desktop only) | [Granola docs](https://docs.granola.ai/help-center/customising-granola/multi-language) |
| Vatis Tech app (upload only) | Starter free 10 min; Basic EUR 10/mo (10 h); Standard EUR 27/mo (30 h); Pro EUR 89/mo (100 h); extra EUR 5/h; real-time API EUR 0.12/h, batch API EUR 0.10/h, EUR 10 API credit for new accounts | n/a (no live app) | "Live audio is never stored" (API); EU processing (Frankfurt, Paris), "GDPR compliant" | TXT, DOCX, PDF, SRT | Yes ("Speaker labels and timestamps") | Web app + API | [Vatis pricing](https://vatis.tech/pricing); [Vatis](https://vatis.tech/) |

Accuracy evidence for Romanian (all vendor-published unless noted):
- Vatis Tech claims a batch WER of 3.83% on its own benchmark and cites a University of Bucharest study giving it 95.6% accuracy on Antena 1 news, highest of seven models. — [Vatis Tech](https://vatis.tech/)
- Soniox claims 1.25% WER for Romanian vs 3.24% for OpenAI and 3.16% for ElevenLabs Scribe v2 Realtime in its own 2026 benchmark on YouTube audio. — [Soniox vs OpenAI](https://soniox.com/compare-stt/soniox-vs-openai/romanian); [Soniox vs ElevenLabs](https://soniox.com/compare-stt/soniox-vs-elevenlabs/romanian)
- ElevenLabs reports Scribe at 3.0% WER on FLEURS Romanian vs 13.0% for Whisper Large v3 and 3.9% for Gemini Flash 2. — [ElevenLabs Romanian STT](https://elevenlabs.io/speech-to-text/romanian)
- Notta claims "up to 98.86% accuracy" for high-quality audio (not Romanian-specific). — [Notta RO page](https://www.notta.ai/en/tools/romanian-speech-to-text)
- SpeechTexter says accuracy "higher than 90% should be expected", varying by language and speaker. — [SpeechTexter](https://www.speechtexter.com/)
- Microsoft itself warns that Romanian in Word Dictate is a preview language that "may have lower accuracy or limited punctuation support". — [Microsoft Support](https://support.microsoft.com/en-us/office/dictate-your-documents-in-word-3876e05f-3fcc-418f-b8ab-db7ce0d11d3c)
- Fireflies paid pricing from a third-party review (October 2026): Pro $10/seat/month billed annually or $18 monthly; another guide gives $0/$10/$19/$39 tiers. Official pricing page did not render prices. — [Castmagic review](https://www.castmagic.io/blog/fireflies-pricing)
- Third-party claim (not Microsoft): Business Basic/Standard/Premium and E3/E5 include Teams recording and transcription, while "Microsoft Teams Essentials and the free version of Teams do not". — [WPS support article](https://www.wps.com/office-quick-solution/login-account-issues/which-microsoft-365-plans-include-teams-recording-and-transcription/)

### Inferences
- Meetings of 2–3 hours rule out the free tiers of Notta (3 min/conversation), Jamie (30 min), Fireflies (2 h cap, 400 min storage) and MeetGeek (2 h per recording, 3 h/month total).
- Products that satisfy "no audio kept" by design: Google Docs Voice Typing, Win+H, SpeechTexter, Meet captions+Tactiq (captures caption text, not audio), Teams transcription-only mode, Soniox App. Fireflies, MeetGeek, Transkriptor, Plaud and Word Transcribe are recording-centric and keep audio.
- The low WER numbers are for the vendors' API models on broadcast/YouTube audio; a multi-speaker room recorded with one laptop microphone will be considerably worse, and no source measured that.

### Gaps
- No independent 2026 review or Reddit/forum report comparing Romanian quality across these meeting apps was found; all numbers are vendor claims.
- Which Microsoft 365 licences include Teams transcription, and whether the nonprofit Business Basic grant (free seats) still exists and includes it, could not be confirmed from Microsoft (the Microsoft nonprofit page timed out; only a third-party page was found).
- Soniox App: free weekly credit amount, max session length and export file formats are not published on the pages fetched; EU data residency/GDPR position not stated there.
- Google Workspace for Nonprofits/Education eligibility for Gemini in Meet was not pursued further because the features exclude Romanian anyway.
- Notta audio-retention behaviour, Granola pricing/audio handling, and Tactiq's exact free-tier export formats were not retrieved.
- Free Google Meet time limits for a one-device "meeting" used as an in-person captioner were not checked.

## 3. Which offer AI summaries with a custom template or custom prompt, in Romanian?

### Takeaway
Several paid tools advertise custom summary templates or prompts (Notta, Transkriptor, Jamie, MeetGeek, Tactiq, Soniox), but none of the official pages fetched explicitly guarantees Romanian-language summary output except implicitly (Fireflies "transcription and summaries in 100+ languages", Jamie "notes & transcripts in 99+ languages", Granola "Auto" summary language). Google's built-in Gemini notes do not work for Romanian at all.

### Cited Findings
- Gemini "Take notes for me" excludes Romanian (8 languages only). — [Google Meet Help](https://support.google.com/meet/answer/14754931?hl=en)
- Fireflies: "Fireflies supports transcription and summaries in 100+ languages, including regional variants"; Romanian is in the table. Free plan gives only "20 free one-time AI credits" per seat. Custom templates/prompts are not mentioned on the pricing page. — [Fireflies languages](https://guide.fireflies.ai/articles/2973706448-learn-about-fireflies-supported-languages); [Fireflies free tier](https://guide.fireflies.ai/articles/6176608577-free-tier-features)
- Notta: AI summaries 10/month (Free), 100/month (Pro), 200/month (Business); "Customized AI template" row shows 5 / Unlimited / Unlimited (column mapping unclear). Summary language for Romanian not stated. — [Notta pricing](https://www.notta.ai/en/pricing)
- Transkriptor (Romanian-language page): AI summaries, action items and "șabloane personalizabile de proces-verbal" (customizable minutes templates). — [Transkriptor RO](https://transkriptor.com/ro/transcrierea-sedintei/)
- Jamie: custom note templates — Free 1, Plus 3, Pro/Team unlimited; "Notes & transcripts in 99+ languages". — [Jamie pricing](https://www.meetjamie.ai/pricing)
- MeetGeek: "Custom summary templates" marked unavailable on the free Basic plan. — [MeetGeek pricing](https://meetgeek.ai/pricing)
- Tactiq: "Use AI prompts to generate meeting insights"; "Custom AI Prompts" listed as a feature; Free plan has 5 AI credits/month, Pro 10/month, Team unlimited. Romanian output not explicitly confirmed. — [Tactiq RO page](https://tactiq.io/transcribe/romanian-transcription); [Tactiq pricing](https://tactiq.io/pricing)
- Soniox App: generates "an AI-powered summary with key takeaways and action items" and supports custom prompts to extract specific insights (per its Romanian use-case page); the Smart Scribe page does not say what language the summary is in. — [Soniox Romanian use case](https://soniox.com/soniox-app/use-cases/romanian-meeting-transcription); [Smart Scribe Romanian](https://soniox.com/soniox-app/smart-scribe/romanian)
- Granola desktop: summary language can be "English" or "Auto" ("Summarized notes are generated in the majority language transcribed during the meeting"). — [Granola docs](https://docs.granola.ai/help-center/customising-granola/multi-language)
- Vatis Tech app: "Summaries, chapters and AI Assistant"; custom prompts not mentioned; Audio Intelligence is priced as an API add-on (EUR 0.60 / 1M input tokens, EUR 2.30 / 1M output tokens). — [Vatis Tech](https://vatis.tech/); [Vatis pricing](https://vatis.tech/pricing)
- Meetily (open source): local AI summaries via local LLMs alongside the live transcript. — [Meetily GitHub](https://github.com/Zackriya-Solutions/meetily)

### Inferences
- None of the off-the-shelf tools was found to accept a meeting AGENDA as structured input for the minutes; "custom template/prompt" is the closest feature, and it sits behind paid tiers or small AI-credit quotas in every case.
- The cheapest reliable path to template-driven Romanian minutes is to take the plain-text transcript (from any tool above) and run it through a general LLM with the organization's own template, rather than relying on built-in summarizers whose Romanian output is not documented.

### Gaps
- No vendor page explicitly documents summary quality or template behaviour in Romanian; no independent test found.
- Whether Tactiq/Notta/Soniox custom prompts can take an agenda and produce a Romanian "proces-verbal" in a fixed format is untested.

## 4. Practical gaps and limitations (confirmed vs unverified)

### Takeaway
The free Google/Microsoft dictation tools are single-speaker dictation engines, not meeting transcribers: no speaker labels, weak or no Romanian punctuation, and reported auto-stop on silence; Google's and Apple's proper meeting-transcript/notes features exclude Romanian. Meeting-notetaker SaaS tools mostly record audio, cap free sessions well under 2–3 hours, and treat live Romanian as an undocumented case.

### Cited Findings
Confirmed (official pages):
- Google Docs voice commands, including spoken punctuation/editing commands, "are available only in English"; "Punctuation might not be available in every language." — [Google Docs Help](https://support.google.com/docs/answer/4492226?hl=en)
- Google Meet transcripts and "Take notes for me" exclude Romanian; Meet captions are not saved by Google. — [Transcripts](https://support.google.com/meet/answer/12849897?hl=en); [Take notes](https://support.google.com/meet/answer/14754931?hl=en); [Captions](https://support.google.com/meet/answer/15077804?hl=en)
- Windows 11 Live Captions has no Romanian recognition and stores nothing. — [Microsoft Support](https://support.microsoft.com/en-us/windows/use-live-captions-to-better-understand-audio-b52da59c-14b8-4031-aeeb-f6a47e6055df)
- Apple Notes audio transcription and Live Captions exclude Romanian (Dictation supports it). — [Apple](https://www.apple.com/ios/feature-availability/)
- Word Dictate Romanian is "preview" quality; Word Transcribe keeps the audio in OneDrive and is capped at 300 min/month. — [Dictate](https://support.microsoft.com/en-us/office/dictate-your-documents-in-word-3876e05f-3fcc-418f-b8ab-db7ce0d11d3c); [Transcribe](https://support.microsoft.com/en-us/office/transcribe-your-recordings-7fc2efec-245e-45f0-b053-2a97531ecf57)
- Teams transcription depends on an admin-controlled meeting policy and stores transcripts in OneDrive/SharePoint. — [Microsoft Learn](https://learn.microsoft.com/en-us/microsoftteams/meeting-transcription-captions)
- Granola: no Romanian on mobile. — [Granola docs](https://docs.granola.ai/help-center/customising-granola/multi-language)
- Vatis Tech: no live app, only API; web demo limited to 2 minutes. — [Vatis Tech](https://vatis.tech/)
- Notta Free is capped at 3 minutes per conversation; Jamie Free at 30 minutes; Fireflies Free at 2 hours per meeting and 400 storage minutes; MeetGeek Free at 2 h per recording and 3 h/month. — [Notta](https://www.notta.ai/en/pricing); [Jamie](https://www.meetjamie.ai/pricing); [Fireflies](https://guide.fireflies.ai/articles/6176608577-free-tier-features); [MeetGeek](https://meetgeek.ai/pricing)
- SpeechTexter: Chrome-only on desktop, no iOS, Android app "No longer supported or updated"; long unbroken dictation can make the engine stop responding. — [SpeechTexter](https://www.speechtexter.com/)
- Android Live Transcribe keeps history only 3 days and temporarily stores audio. — [Android Accessibility Help](https://support.google.com/accessibility/android/answer/9158064?hl=en)
- Plaud transcribes only after recording, one language per recording. — [Plaud support](https://support.plaud.ai/hc/en-us/articles/53422487420953-How-many-languages-does-Plaud-support-for-transcription)

Unverified / third-party only:
- Google Docs Voice Typing reportedly switches off after a silence (guides disagree: about 5 s vs 20–30 s), stops when the tab loses focus or the internet drops, with no setting to disable this. Sources are blogs of vendors selling alternative dictation tools; Google's page does not document it. — [Yaps blog](https://www.yaps.ai/blog/google-docs-voice-typing-keeps-stopping); [smallest.ai blog](https://smallest.ai/blog/google-docs-voice-typing)
- Tactiq help articles conflict on whether Google Meet captions must be switched on (one says not needed; Companion-mode article says transcription begins after captions are turned on). — [Tactiq: Google Meet](https://help.tactiq.io/en/articles/9535734-how-to-use-tactiq-with-google-meet); [Tactiq: Companion mode](https://help.tactiq.io/en/articles/10203613-how-to-use-tactiq-to-transcribe-google-meet-meetings-in-companion-mode)
- Transkriptor's "real time" claim conflicts with its own record-then-transcribe steps. — [Transkriptor RO](https://transkriptor.com/ro/transcrierea-sedintei/)

### Inferences
- "Microphone only" tools (Docs Voice Typing, Win+H, SpeechTexter, Soniox mobile) capture an online meeting only if the remote participants' audio is played through loudspeakers near the mic; Tactiq/Teams capture online audio natively but need a meeting to exist.
- GDPR: tools that keep text only and no audio (Docs Voice Typing, Meet captions + Tactiq, Teams transcription-only, Soniox) reduce the personal-data footprint; EU hosting is explicitly claimed only by Jamie and Vatis Tech among the pages fetched.
- None of the free routes gives real speaker diarization for a single room microphone.

### Gaps
- Whether Google Docs Voice Typing inserts any automatic punctuation in Romanian was not confirmed (Google only says punctuation may be unavailable in some languages).
- Actual stop-on-silence behaviour of Win+H and Word Dictate in Romanian is undocumented.
- Whether Soniox, Notta or Fireflies process/store data in the EU was not found on the pages fetched.

## 5. Bottom line: which 2–3 existing products come closest, and what do they cost for one organization?

### Takeaway
Closest fits for live Romanian text without stored audio are: (1) Google Meet Romanian captions captured with Tactiq and exported to Google Docs (free up to 10 transcripts/month, or $8/month for one seat), with Google Docs Voice Typing as the zero-setup fallback; (2) Soniox App (free weekly credits, Pro about $120/year) for in-room real-time Romanian with speaker labels, summaries and no audio retention; (3) Microsoft Teams transcription-only mode (Romanian, speaker names, .docx) if the organization already has Microsoft 365 licences. Notta Pro (about $98/year, possibly half with the education discount) is the main paid alternative with TXT/DOCX export and custom summary templates, but its live Romanian mode needs a hands-on test.

### Cited Findings
- Option 1 cost: Meet captions in Romanian are available to "All users"; Tactiq Free = 10 transcripts/month and 5 AI credits, Pro = $8/user/month billed annually (unlimited transcripts); export to Google Docs, Notion, Word or PDF; education pricing available on application. — [Meet captions](https://support.google.com/meet/answer/15077804?hl=en); [Tactiq pricing](https://tactiq.io/pricing); [Tactiq RO page](https://tactiq.io/transcribe/romanian-transcription)
- Option 1 fallback: Google Docs Voice Typing, free, Romanian supported, text directly in a Google Doc; no Romanian voice/punctuation commands. — [Google Docs Help](https://support.google.com/docs/answer/4492226?hl=en)
- Option 2 cost: Soniox App Free ($0, weekly credits) or Pro $19.99/month / $10/month billed annually ($120/year); real-time Romanian, speaker labels, summaries, custom prompts, "never stores your recordings"; "All plans use the same high-accuracy models". — [Soniox pricing](https://soniox.com/soniox-app/pricing); [Soniox Romanian use case](https://soniox.com/soniox-app/use-cases/romanian-meeting-transcription)
- Option 3: Teams live transcription supports Romanian (Romania), real-time with speaker name and timestamp, transcription-only start, .docx/.vtt download. — [Microsoft Support](https://support.microsoft.com/en-us/office/view-live-transcription-in-microsoft-teams-meetings-dc1a8f23-2e20-4684-885e-2152e06a4a8b)
- Alternative: Notta Pro $8.17/month billed annually ($97.99/year), 1,800 min/month, 5 h per recording, 100 AI summaries/month, "50% OFF education discount" on Pro; export TXT, DOCX, EXCEL, PDF, SRT. — [Notta pricing](https://www.notta.ai/en/pricing); [Notta RO page](https://www.notta.ai/en/tools/romanian-speech-to-text)
- Alternative for post-meeting (not live) Romanian minutes with customizable templates: Transkriptor Pro $8.33/month annual (2,400 min), TXT/DOCX export. — [Transkriptor RO](https://transkriptor.com/ro/transcrierea-sedintei/)
- Romanian vendor Vatis Tech would only fit if someone builds a thin client on its real-time API (EUR 0.12 per audio hour; EUR 10 starting credit); its ready-made app is upload-only. — [Vatis pricing](https://vatis.tech/pricing)

### Inferences
- For one small organization the realistic annual cost range is EUR 0 (Docs Voice Typing; Meet + Tactiq free tier if no more than 10 meetings/month) to roughly EUR 90–115/year for a single paid seat (Tactiq Pro about $96/yr, Notta Pro about $98/yr, Soniox Pro $120/yr); only one seat is needed because one device does the capture.
- No single off-the-shelf product was confirmed to meet all of: live Romanian + no audio kept + direct Google Docs output + agenda/template-driven Romanian minutes. Meet + Tactiq covers the first three; Soniox covers live + no audio + summaries but its Google Docs/TXT export is undocumented. This residual gap (template/agenda-driven Romanian minutes, direct Docs output) is what a custom tool would add.
- A 15-minute hands-on trial with real Romanian meeting audio of Tactiq-on-Meet, Soniox and Notta is necessary before adopting any of them, since Romanian live quality in a multi-speaker room is undocumented.

### Gaps
- Teams option cost is unknown until the organization's Microsoft 365 licensing (if any) and nonprofit-grant eligibility are checked.
- Soniox free-credit quantity and export formats, and Notta's live Romanian behaviour, remain unverified.
- No evidence was found on how any of these handle 2–3 hour continuous Romanian sessions in practice (stability, drift, cost in credits).
