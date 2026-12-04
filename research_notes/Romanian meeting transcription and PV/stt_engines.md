# STT engines for a custom real-time Romanian meeting transcription tool (status: 2026-12-03)

Note on method: prices and language support were read from vendor pages on 2026-12-03 unless marked otherwise. "Vendor claim" = self-reported, not independently verified. All per-month costs are my own arithmetic from the cited list prices.

## 1. Cloud streaming APIs: which support Romanian in real-time, and at what price?

### Takeaway
Romanian real-time streaming is confirmed from official pages for Soniox, Deepgram Nova-3, AssemblyAI (3.7 / Universal-3.6 Pro Realtime), Speechmatics, ElevenLabs Scribe (v2 Realtime / v3 Live), Google (Chirp 3 and Gemini 3.5 Transcribe Live), Amazon Transcribe and the Romanian specialist Vatis Tech; list prices range from about $0.12/h (Soniox, Vatis at EUR 0.12/h) to about $1/h (OpenAI gpt-live-transcribe, Google Chirp 3). Romanian is NOT confirmed for Deepgram Flux, Mistral Voxtral Realtime 3, Gladia real-time or OpenAI's new live model (their pages do not list languages), and Azure prices could not be read.

### Cited Findings

**Soniox (stt-rt-v6)**
- Real-time STT costs $0.12/hour ($2.00 per 1M input audio tokens); async $0.10/hour. Diarization, language identification and formatting are included in the hourly rate; supplied context is billed as input text tokens ($4.00/1M real-time). — [Soniox pricing](https://soniox.com/pricing)
- Romanian is a supported language with real-time WebSocket streaming and diarization in both real-time and async; the real-time model is `stt-rt-v6`. The page gives no Romanian WER. — [Soniox Romanian page](https://soniox.com/speech-to-text/romanian)
- Max stream duration is 300 minutes per real-time session (fixed, cannot be raised); 100 requests/minute default. — [Soniox limits](https://docs.soniox.com/stt/rt/limits-and-quotas)
- Soniox "does not store your audio or transcript data unless explicitly requested" via a storage-capable service (the async API). An EU region exists (`api.eu.soniox.com`, `stt-rt.eu.soniox.com`) but is enabled on request via sales. — [Soniox security and privacy](https://soniox.com/docs/stt/security-and-privacy); [Soniox data residency](https://soniox.com/docs/stt/data-residency)
- Soniox's public benchmark (Pipecat STT benchmark, Nov 2026, real-time, semantic WER) is English-focused and has no Romanian figures: Soniox 0.74%, AssemblyAI universal-3-6-pro 0.89%, Azure 0.98%, Speechmatics linden-1 1.11%, AWS 1.26%, Deepgram nova-3 1.32%, Gemini 3.5 transcribe live 1.93%, OpenAI gpt-realtime-whisper 2.41%, ElevenLabs scribe_v2_realtime 3.05% (vendor-run). — [Soniox benchmarks](https://soniox.com/benchmarks)

**Vatis Tech (Romanian specialist)**
- Real-time (one WebSocket, Romanian only) costs EUR 0.12 per audio hour, billed per second; batch EUR 0.10/h (Romanian + 50+ languages); EUR 10 free credit for new API accounts, valid 90 days. — [Vatis pricing](https://vatis.tech/pricing)
- "Live audio and text are never stored"; live audio stays in Europe (EU endpoint `api.eu.vatis.tech`, gateways in Frankfurt and Paris); on-premise/private cloud via enterprise tier. — [Vatis pricing](https://vatis.tech/pricing); [Vatis home](https://vatis.tech/)
- Vendor claims: median 226 ms from end of speech to final text; custom vocabulary up to 10,000 entries; diarization with per-word timing (page does not say whether these two apply to streaming); own benchmark on 203.7 h of Romanian audio in 8 domains shows about 4 errors per 100 words in batch vs about 7 for the next best provider, and 38% fewer errors than the next best in real time. — [Vatis home](https://vatis.tech/)
- Older Vatis pages still show different prices (EUR 0.9/h + EUR 5/month for API access; EUR 0.22/h or 0.17/h async), so the pricing was recently restructured. — [about.vatis.tech pricing](https://about.vatis.tech/pricing)
- A JS client for the live service exists (`@vatis-tech/asr-client-js`, config `LIVE_ASR`, `ro_RO`). — [npm](https://www.npmjs.com/package/@vatis-tech/asr-client-js)

**Deepgram (Nova-3; Flux)**
- Romanian (`ro`) is supported by Nova-3 and Nova-2; Flux multilingual covers only en, es, fr, de, hi, ru, pt, ja, it, nl (no Romanian). — [Deepgram models and languages](https://developers.deepgram.com/docs/models-languages-overview)
- Romanian was added to Nova-3 in the December 2025 expansion; it is selected with `language=ro` on `/v1/listen` for both real-time and pre-recorded audio; improved Romanian batch and streaming models shipped on 16 July 2026. — [Deepgram blog](https://deepgram.com/blog/deepgram-expands-nova-3-with-10-new-languages-and-multilingual-keyterm-prompting); [Deepgram Romanian page](https://deepgram.com/product/speech-to-text/romanian); [Deepgram changelog 2026-07-16](https://developers.deepgram.com/changelog/2026/7/16)
- Streaming price, pay-as-you-go: Nova-3 Monolingual $0.0048/min (promotional, "was $0.0077") = $0.29/h; Nova-3 Multilingual $0.0058/min = $0.35/h. Streaming add-ons: diarization $0.0020/min, keyterm prompting $0.0013/min; smart formatting included. $200 free credit, no expiry, no card. 150 concurrent streams. — [Deepgram pricing](https://deepgram.com/pricing.md)
- EU endpoint `api.eu.deepgram.com` is generally available; opting out of the model improvement program (`mip_opt_out=true`) gives zero data retention after the response. — [Deepgram regional endpoints](https://developers.deepgram.com/reference/regional-endpoints); [Deepgram EU endpoint post](https://deepgram.com/learn/deepgram-eu-endpoint-now-generally-available)
- Vendor claim: Romanian real-time "in under 300 ms"; no Romanian WER published on the page. — [Deepgram Romanian page](https://deepgram.com/product/speech-to-text/romanian)

**AssemblyAI**
- Romanian is one of 32 languages supported (with native code-switching) by AssemblyAI-STT-3.7-Realtime, -Realtime-Agent and Universal-3.6 Pro Realtime. — [AssemblyAI streaming languages](https://www.assemblyai.com/docs/faq/language-support-for-real-time-transcription.md)
- Prices: STT-3.7-Realtime $0.30/h; 3.7-Realtime-Agent and Universal-3.6 Pro Realtime $0.45/h; streaming diarization +$0.12/h; keyterms prompting (up to 100 terms) included on 3.7 models; billing is on session duration, so idle connection time counts. $50 free credits. EU endpoints (`streaming.eu.assemblyai.com`) cost the same. The older Universal-Streaming Multilingual ($0.15/h) is "replaced". — [AssemblyAI pricing](https://www.assemblyai.com/pricing)
- The older Universal-Streaming Multilingual model covered only English, Spanish, German, French, Portuguese and Italian. — [AssemblyAI multilingual streaming docs](https://assemblyai.com/docs/streaming/universal-streaming/multilingual-transcription)

**Speechmatics**
- Romanian (`ro`) is in the transcription language table (Enhanced and Standard; Melia 1 accepts `ro` as a hint in batch and real-time). No Romanian-English bilingual pack exists. — [Speechmatics languages](https://docs.speechmatics.com/speech-to-text/languages)
- Real-time list prices per hour: Melia 1 $0.40, Linden 1 $0.30, Enhanced $0.80, Standard $0.45. $100 free credits, no card (free accounts: 2 concurrent real-time sessions). Diarization included on all models in real-time; custom dictionary on Enhanced, Standard and Linden 1 (real-time) but not Melia 1. Processing location selectable (EU/US/AUS) on self-serve. Opting in to model training gives 33% off. — [Speechmatics pricing](https://www.speechmatics.com/pricing.md)
- Vendor-reported Romanian FLEURS WER: Speechmatics Enhanced 5.28%, Amazon Transcribe 8.94%, Google Chirp 2 10.91%, Whisper large-v3 12.31%, Azure 13.33%, Deepgram Nova-2 33.89%. — [Speechmatics Romanian page](https://www.speechmatics.com/speech-to-text/romanian)

**ElevenLabs (Scribe v2 Realtime / Scribe v3 Live)**
- List prices per hour: Scribe v3 Live $0.22, Scribe v2 Realtime $0.22, Scribe v3 / v2 batch $0.20; realtime keyterm prompting + keyterm library +$0.050/h; free plan includes 2.5 h realtime and 4.5 h batch (the FAQ and the table on the same page disagree slightly). — [ElevenLabs API pricing](https://elevenlabs.io/pricing/api)
- Third-party listings still show $0.39/h for Scribe v2 Realtime; a price cut is recorded for 9 Nov 2026. — [Vercel AI Gateway listing](https://vercel.com/ai-gateway/models/scribe-v2-realtime); [usagepricing change log](https://www.usagepricing.com/blueprint/activity/elevenlabs-2026-11-09-scribe-v3-stt-price-cut)
- Romanian (`ron`) is in the "Excellent (<= 5% WER)" tier for Scribe v2; realtime diarization is available with Scribe v3 Live; realtime keyterm prompting accepts up to 100 keyterms. — [ElevenLabs STT docs](https://elevenlabs.io/docs/overview/capabilities/speech-to-text)
- Vendor-reported Romanian FLEURS WER: Scribe v1 3.0-3.1% (5.5% on Common Voice), Gemini 2.0 Flash 3.9%, Whisper large-v3 13.0%, Deepgram Nova-2 35.4%. This page is old (it still says a real-time version "will be released soon"). — [ElevenLabs Romanian page](https://elevenlabs.io/speech-to-text/romanian)
- EU residency endpoint for realtime STT exists (`wss://api.eu.residency.elevenlabs.io/`); Zero Retention Mode is enterprise-only; if `enable_logging=false` is requested without it, the session continues and is still logged. A `session_time_limit_exceeded` event exists; the limit value was not found. — [ElevenLabs data residency](https://elevenlabs.io/docs/overview/administration/data-residency); [ElevenLabs realtime event reference](https://elevenlabs.io/docs/eleven-api/guides/how-to/speech-to-text/realtime/event-reference.md)

**OpenAI**
- `gpt-live-transcribe` is the recommended model for live audio: $0.017 per minute of realtime audio (= $1.02/h), only on Realtime transcription sessions; supports prompt, keyword hints and a `languages` array. `gpt-realtime-whisper` is also $0.017/min. — [gpt-live-transcribe model page](https://developers.openai.com/api/docs/models/gpt-live-transcribe.md); [gpt-realtime-whisper model page](https://developers.openai.com/api/docs/models/gpt-realtime-whisper)
- `gpt-transcribe` costs $0.0045/min (= $0.27/h) for files, streamed file transcripts and committed turns in Realtime sessions over WebSocket. — [gpt-transcribe model page](https://developers.openai.com/api/docs/models/gpt-transcribe)
- `gpt-live-transcribe` returns no speaker labels, word timestamps or confidence scores; server VAD is not supported (client-side VAD recommended); connect by WebSocket (`wss://api.openai.com/v1/realtime?intent=transcription`) or WebRTC with a short-lived client secret. — [OpenAI realtime transcription guide](https://developers.openai.com/api/docs/guides/realtime-transcription)
- `whisper-1`, `gpt-4o-transcribe`, `gpt-4o-mini-transcribe` and `gpt-4o-transcribe-diarize` are deprecated with shutdown on 26 Feb 2027; diarization exists only in the deprecated diarize model and not in Realtime sessions; file limit 25 MB. — [OpenAI speech-to-text guide](https://developers.openai.com/api/docs/guides/speech-to-text)
- Realtime sessions were extended to a 60-minute maximum (stated for the Realtime API in general, not confirmed for transcription sessions). — [OpenAI developer notes on the Realtime API](https://developers.openai.com/blog/realtime-api)

**Google (Cloud Speech-to-Text Chirp 3; Gemini Live)**
- Chirp 3 (`chirp_3`, V2 API only) lists Romanian `ro-RO` as GA and supports `StreamingRecognize`. In streaming it does NOT support diarization or word-level timestamps; the denoiser works in streaming only; speech adaptation is GA; regional/multi-regional endpoints (including `eu`) are required. — [Chirp 3 docs](https://docs.cloud.google.com/speech-to-text/docs/models/chirp-3); [Chirp 3 V2 docs](https://cloud.google.com/speech-to-text/v2/docs/chirp_3-model?hl=en)
- V2 standard recognition costs $0.016/min up to 500,000 min/month (= $0.96/h); first 60 minutes per month free. — [Google STT pricing](https://cloud.google.com/speech-to-text/pricing/)
- `gemini-3.5-transcribe-live` lists Romanian (`ro-RO`); a live session streams for up to 10 minutes; no diarization or word timestamps in live mode; custom vocabulary up to 1,000 terms. — [Gemini live transcription docs](https://aistudio.google.com/docs/live-api/live-transcribe)
- Gemini live transcription pricing was not readable from Google; third-party listings give $0.54 per audio hour. — [Vercel AI Gateway listing](https://vercel.com/ai-gateway/models/gemini-3.5-transcribe-live)

**Amazon Transcribe**
- Romanian (`ro-RO`) is supported for batch and streaming (added to streaming in October 2024). — [AWS supported languages](https://docs.aws.amazon.com/transcribe/latest/dg/supported-languages.html); [AWS announcement](https://aws.amazon.com/about-aws/whats-new/2024/10/amazon-transcribe-streaming-transcription-additional-languages)
- Pricing page examples use $0.01/min for streaming and $0.006/min for batch in US East (tier table not captured); free tier 60 min/month for 12 months; diarization and custom vocabularies are included. — [AWS Transcribe pricing](https://aws.amazon.com/transcribe/pricing/)

**Azure AI Speech**
- `ro-RO` Romanian (Romania) is supported for real-time transcription, batch, fast transcription and LLM Speech; custom speech for ro-RO accepts plain text and pronunciation data. — [Azure Speech language support](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/language-support?tabs=stt)
- Free F0 tier: 5 audio hours/month of standard real-time transcription; real-time diarization and continuous language ID are paid per-hour add-ons; dollar amounts render as "$-" on the page and could not be read. — [Azure Speech pricing](https://azure.microsoft.com/en-us/pricing/details/speech/)
- An academic benchmark ran Microsoft's transcription service on Romanian audio, which confirms Romanian support at least in batch. — [RO-N3WS paper](https://arxiv.org/html/2603.02368)

**Gladia**
- Real-time costs EUR 0.68/h on self-serve; EUR 50 free credit valid one year (about 73 h real-time); diarization is async-only; custom vocabulary included; zero data retention is enterprise-only and self-serve is opted in to model training by default (free opt-out); 30 concurrent real-time sessions. — [Gladia pricing](https://www.gladia.io/pricing.md)

**Mistral Voxtral**
- `voxtral-mini-transcribe-realtime-3-0` (public preview) costs $0.008/min (= $0.48/h) with "sub-500ms latency across 40+ languages". — [Mistral model page](https://docs.mistral.ai/models/voxtral-mini-transcribe-realtime-3-0)
- The languages page gives the realtime model "45 languages and dialects" without listing them; Romanian (`ro`) is listed only for the 53-language file models (`voxtral-mini-transcribe-3-0`, `voxtral-small-transcribe-3-0`). — [Mistral audio languages](https://docs.mistral.ai/studio/audio/specs-and-limits/languages)

**Groq-hosted Whisper**
- `whisper-large-v3-turbo` costs $0.04 per audio hour with a 10-second minimum billed per request; it is a file endpoint (25 MB max on free tier), not a streaming API. — [Groq pricing](https://groq.com/pricing); [Groq STT docs](https://console.groq.com/docs/speech-to-text)

### Inferences
- For a browser/desktop app that only needs a live Romanian transcript, the cheapest confirmed streaming options are Soniox ($0.12/h, diarization included, 300-minute sessions cover a 3-hour meeting in one stream) and Vatis (EUR 0.12/h, Romanian-only, EU-hosted, nothing stored).
- OpenAI is now one of the most expensive live options ($1.02/h) and has no live diarization; any design based on `whisper-1` or `gpt-4o-transcribe` must be migrated before 26 Feb 2027.
- Gemini live transcription's 10-minute session cap and Google Chirp 3's lack of streaming diarization make both awkward for 2-hour meetings (session rotation needed for Gemini).
- Groq can only be used as "pseudo-streaming" (send 10-30 s chunks), which costs about $0.64 for 16 h but adds seconds of delay and chunk-boundary errors.
- GDPR posture differs: Vatis (EU-only, never stored) and Deepgram (EU endpoint + per-request opt-out) and Soniox (no storage on real-time; EU region on request) are the clearest; ElevenLabs and Gladia reserve zero retention for enterprise plans.

### Gaps
- Azure: the real-time per-hour price and the diarization add-on price could not be read (pricing page shows "$-"; the retail prices API query returned no items); whether real-time diarization and phrase lists are enabled for ro-RO is unconfirmed.
- OpenAI: no official language list found for `gpt-live-transcribe` / `gpt-transcribe`, so Romanian is unconfirmed (older Whisper-family models covered it); transcription-session max length and EU residency for these models unconfirmed.
- Mistral Voxtral Realtime 3 and Gladia real-time (Solaria-1, "100+ languages"): Romanian not explicitly confirmed.
- Soniox free credits, ElevenLabs realtime session limit, and Vatis streaming diarization/custom vocabulary: not documented on the pages read.
- No independent Romanian benchmark of the streaming modes of these vendors was found; all streaming-accuracy claims are vendor claims.

## 2. Cost for ~8 meetings/month x 2 hours (16 audio hours = 960 minutes per month)

### Takeaway
At 16 h/month every confirmed Romanian streaming API costs under about $17/month, and the cheapest (Soniox, Vatis) cost about $2/month; several vendors' sign-up credits alone would cover 10-40 months of this usage.

### Cited Findings
The list prices below are cited; the monthly figures are my arithmetic (hours x price, or 960 min x per-minute price).

| Engine (streaming mode) | List price | 16 h/month | Free credit / tier | Source |
|---|---|---|---|---|
| Soniox stt-rt-v6 (diarization incl.) | $0.12/h | $1.92 | none found | [Soniox pricing](https://soniox.com/pricing) |
| Vatis real-time (Romanian only) | EUR 0.12/h | EUR 1.92 | EUR 10, valid 90 days | [Vatis pricing](https://vatis.tech/pricing) |
| ElevenLabs Scribe v2 Realtime / v3 Live | $0.22/h (+$0.05/h keyterms) | $3.52 ($4.32 with keyterms) | 2.5 h realtime on free plan | [ElevenLabs pricing](https://elevenlabs.io/pricing/api) |
| Deepgram Nova-3 monolingual `ro` | $0.0048/min (promo); +$0.0020 diarization; +$0.0013 keyterms | $4.61 ($7.78 with both add-ons) | $200, no expiry | [Deepgram pricing](https://deepgram.com/pricing.md) |
| AssemblyAI STT-3.7-Realtime | $0.30/h (+$0.12/h diarization) | $4.80 ($6.72 with diarization) | $50 | [AssemblyAI pricing](https://www.assemblyai.com/pricing) |
| Speechmatics Linden 1 / Melia 1 / Enhanced | $0.30 / $0.40 / $0.80 per h (diarization incl.) | $4.80 / $6.40 / $12.80 | $100 | [Speechmatics pricing](https://www.speechmatics.com/pricing.md) |
| OpenAI gpt-transcribe (committed turns, not true streaming) | $0.0045/min | $4.32 | none | [OpenAI model page](https://developers.openai.com/api/docs/models/gpt-transcribe) |
| Mistral Voxtral Realtime 3 (Romanian unconfirmed) | $0.008/min | $7.68 | n/a | [Mistral model page](https://docs.mistral.ai/models/voxtral-mini-transcribe-realtime-3-0) |
| Gemini 3.5 Transcribe Live (price unverified) | about $0.54/h (third-party) | about $8.64 | n/a | [Vercel listing](https://vercel.com/ai-gateway/models/gemini-3.5-transcribe-live) |
| Amazon Transcribe streaming | $0.01/min (pricing example) | $9.60 | 60 min/month for 12 months | [AWS pricing](https://aws.amazon.com/transcribe/pricing/) |
| Gladia real-time (Romanian unconfirmed) | EUR 0.68/h | EUR 10.88 | EUR 50, valid 1 year | [Gladia pricing](https://www.gladia.io/pricing.md) |
| Google Chirp 3 streaming | $0.016/min | $15.36 ($14.40 after 60 free min) | 60 min/month | [Google STT pricing](https://cloud.google.com/speech-to-text/pricing/) |
| OpenAI gpt-live-transcribe | $0.017/min | $16.32 | none | [OpenAI model page](https://developers.openai.com/api/docs/models/gpt-live-transcribe.md) |
| Azure real-time | not readable | 5 h/month free, 11 h billed | 5 h/month (F0) | [Azure pricing](https://azure.microsoft.com/en-us/pricing/details/speech/) |
| Groq whisper-large-v3-turbo (chunked files, not streaming) | $0.04/h | $0.64 | free tier, limits unclear | [Groq pricing](https://groq.com/pricing) |
| Local Whisper / Parakeet / Web Speech API | free software | $0 (hardware/electricity only) | - | see sections 3-5 |

### Inferences
- Credit runway at 16 h/month (my arithmetic): Deepgram $200 lasts about 43 months without add-ons or about 25 months with diarization + keyterms; Speechmatics $100 lasts about 20 months on Linden 1; AssemblyAI $50 lasts about 10 months (7 with diarization); Gladia EUR 50 lasts about 4.6 months; Vatis EUR 10 would cover 83 h but expires after 90 days (about 48 h usable).
- AssemblyAI bills session time including idle connection time, so a meeting with long breaks costs the full wall-clock duration.
- At this volume price is not the deciding factor among the top options (all about $2-7/month); Romanian accuracy on far-field audio, diarization, data handling and build effort matter more.

### Gaps
- Deepgram's $0.0048/min is labelled promotional with no end date; the regular rate would be $0.0077/min (about $7.39/month).
- Azure, Gemini Live and Amazon streaming tier prices need confirmation on the live pricing calculators.

## 3. Local / open-source models: how good are they on Romanian?

### Takeaway
Zero-shot Whisper large-v3 sits at roughly 12-13% WER on Romanian FLEURS (vendor-run tests) and large-v3-turbo is clearly worse on Romanian (20.7% WER on Common Voice 20 before fine-tuning), while Romanian fine-tunes and NVIDIA's multilingual Parakeet/Canary v3-generation models reach about 9-12% on FLEURS and 3-5% on Common Voice; on spontaneous or noisy speech all models degrade sharply (10-30%+ WER). Kyutai STT, Moonshine and the open Voxtral realtime weights do not cover Romanian.

### Cited Findings

**Whisper (zero-shot)**
- Whisper large-v3 on Romanian FLEURS: 13.0% WER (ElevenLabs' test) and 12.31% WER (Speechmatics' test); both are competitor-run vendor numbers. — [ElevenLabs Romanian page](https://elevenlabs.io/speech-to-text/romanian); [Speechmatics Romanian page](https://www.speechmatics.com/speech-to-text/romanian)
- A Hugging Face model card reports zero-shot Whisper large-v3 at 3.4 CER on FLEURS and 3.18 CER on Common Voice 25 (character error rates). — [BuzzASR/romanian](https://huggingface.co/BuzzASR/romanian)
- Whisper large-v2 zero-shot WER: Common Voice 15.8, FLEURS 14.4, VoxPopuli 14.4, RSC (read speech) 28.5; Whisper small: 33.2 / 29.8 / 28.6 / 38.6. — [readerbench/whisper-ro](https://huggingface.co/readerbench/whisper-ro)
- Whisper large-v3-turbo zero-shot on the Common Voice 20 Romanian test set: 20.72% WER, 6.50% CER. — [TransferRapid/whisper-large-v3-turbo_ro](https://huggingface.co/TransferRapid/whisper-large-v3-turbo_ro)

**Romanian fine-tuned Whisper models**
- `readerbench/whisper-ro` (whisper-small fine-tuned on the Echo dataset): WER 12.2 Common Voice, 10.9 FLEURS, 9.4 VoxPopuli, 8.6 Echo, 5.4 RSC, i.e. a small model that beats zero-shot large-v2. — [readerbench/whisper-ro](https://huggingface.co/readerbench/whisper-ro)
- `BuzzASR/romanian` (large-v3 fine-tuned on FLEURS + Common Voice 25): 9.84 WER on FLEURS, 11.36 WER on Common Voice 25; the card warns that other domains, including spontaneous speech, may differ. — [BuzzASR/romanian](https://huggingface.co/BuzzASR/romanian)
- `TransferRapid/whisper-large-v3-turbo_ro` (turbo fine-tuned on about 47 h of Common Voice 20): 4.69% WER, 1.22% CER after fine-tuning; licence CC BY-NC 4.0 (non-commercial); no CTranslate2/faster-whisper build mentioned. — [TransferRapid/whisper-large-v3-turbo_ro](https://huggingface.co/TransferRapid/whisper-large-v3-turbo_ro)
- Another turbo fine-tune on Common Voice 17 reports 11.19 WER on its evaluation set. — [AdaCodruta/whisper_large_v3_turbo_common_voice_17](https://huggingface.co/AdaCodruta/whisper_large_v3_turbo_common_voice_17)

**NVIDIA Parakeet / Canary**
- `parakeet-tdt-0.6b-v3` (600M params, CC BY 4.0) supports Romanian among 25 European languages; Romanian FLEURS WER 12.44% (average over languages 11.97%); streaming via NeMo chunked inference; needs at least 2 GB RAM to load; handles up to 24 min with full attention or 3 h with local attention; average WER rises from 6.34% clean to 8.23% at SNR 5 and 19.88% at SNR -5. — [parakeet-tdt-0.6b-v3 card](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3)
- `canary-1b-v2` (978M params, CC BY 4.0) lists Romanian among 25 languages; needs at least 6 GB RAM; a Romanian-specific WER was not visible on the card. — [canary-1b-v2 card](https://huggingface.co/nvidia/canary-1b-v2)
- "Parakeet Ro 110M" (FastConformer hybrid TDT-CTC, about 110M params, fine-tuned on 2,600+ h of mostly weakly-labelled Romanian): TDT greedy WER 2.16 RSC, 9.08 / 10.85 on spontaneous SSC-eval1 / eval2, 4.20 CDEP (parliament), 3.57 Common Voice 21, 10.61 FLEURS-RO; with CTC beam + 6-gram LM 1.73 / 8.12 / 10.75 / 3.92 / 3.29 / 8.85. The comparison baseline RoWhisper-large-v2 scored 3.09 RSC but 25.05 / 61.46 on spontaneous speech and 9.31 on CV-21. CPU-only throughput RTFx about 126 (24-core i9-13900KF, batch 64). Authors say they "will publicly release" the model; no Hugging Face name given; offline decoding only. — [Pirlogeanu et al., arXiv 2511.03361](https://arxiv.org/html/2511.03361v1)

**Independent Romanian benchmark with commercial systems (RO-N3WS, March 2026; batch, not streaming)**
- Zero-shot WER on ProTV news / Antena1 news / audiobooks / films / stories / podcasts: Whisper Large 12.3 / 5.9 / 14.8 / 27.3 / 10.9 / 11.7; Microsoft 2.9 / 4.8 / 10.6 / 31.1 / 17.6 / 11.5; Vatis 5.2 / 4.4 / 13.0 / 31.2 / 16.0 / 10.2; Google Chirp (USM) 12.1 / 11.3 / 20.2 / 37.6 / 22.4 / 22.4; Whisper Small 31.6 / 26.8 / 40.0 / 60.0 / 41.1 / 31.9; Whisper Small + Echo 9.4 / 10.1 / 18.8 / 54.1 / 21.0 / 21.6. Whisper Large fine-tuned on RO-N3WS: 2.9 / 4.4 / 13.6 / 31.7 / 14.0 / 11.1. The Whisper Large version is not stated. — [RO-N3WS, arXiv 2603.02368](https://arxiv.org/html/2603.02368)

**Models that do not (or not confirmably) cover Romanian**
- Kyutai STT: `stt-1b-en_fr` understands English and French only; `stt-2.6b-en` is English-only. — [kyutai/stt-1b-en_fr](https://huggingface.co/kyutai/stt-1b-en_fr)
- Moonshine supports 8 languages; the specialised models named are Arabic, Chinese, Japanese, Korean, Ukrainian and Vietnamese (no Romanian). — [Flavors of Moonshine](https://arxiv.org/html/2509.02523v1)
- Open-weight Voxtral Realtime (`Voxtral-Mini-4B-Realtime-2602`, Apache 2.0) supports 13 languages (en, zh, hi, es, ar, fr, pt, ru, de, ja, ko, it, nl), not Romanian. — [Mistral Voxtral Transcribe 2 announcement](https://mistral.ai/news/voxtral-transcribe-2)
- Meta Omnilingual ASR covers 1,600+ languages with CER below 10 for 78% of them; per-language results are in a CSV in the repo. — [Meta blog](https://ai.meta.com/blog/omnilingual-asr-advancing-automatic-speech-recognition/)
- The Open ASR Leaderboard multilingual track started with five languages; Whisper large-v3 was the best open multilingual baseline there, and Parakeet v3 / Canary v2 are listed with 25 languages each. — [HF blog on Open ASR Leaderboard](https://huggingface.co/blog/open-asr-leaderboard)

### Inferences
- On clean read speech (FLEURS, Common Voice), local models are 2-4x worse than the best cloud claims (ElevenLabs about 3%, Speechmatics about 5%), and the RO-N3WS data shows the gap is smaller on spontaneous speech, where everything (cloud included) lands at 10-30% WER.
- Do not default to large-v3-turbo for Romanian: its zero-shot Romanian WER (20.7% on CV20) is far worse than large-v3's reported figures; either use full large-v3 or a Romanian fine-tune.
- The most promising local options for Romanian are (a) faster-whisper large-v3 (or a Romanian fine-tune converted to CTranslate2), and (b) Parakeet-TDT-0.6b-v3 / Canary-1b-v2 via NeMo, which are small and fast enough for laptop real-time. Fine-tunes trained only on Common Voice risk overfitting to read speech (see RoWhisper's 25-61% WER on spontaneous sets).
- FLEURS/Common Voice numbers come from different normalisation pipelines (vendor pages vs model cards), so only same-source comparisons are reliable.

### Gaps
- No primary-source (OpenAI) per-language Romanian WER for large-v3 or turbo was retrieved; figures above are vendor or model-card measurements.
- Romanian WER for Canary-1b-v2, Omnilingual ASR and the Open ASR Leaderboard (whether Romanian is in the multilingual track) not found.
- No Romanian WER found for any model on far-field meeting audio or in streaming mode.
- Whether "Parakeet Ro 110M" has actually been released on Hugging Face is unverified.

## 4. Hardware for local real-time Whisper, streaming toolkits, and in-browser inference

### Takeaway
Full Whisper large-v3 in real time realistically needs a GPU (about 3 GB VRAM in int8, about 4.5 GB in fp16 for batch-style decoding; the SimulStreaming authors recommend 10 GB for low-latency large-v3), while a CPU-only laptop is limited to small/medium models or turbo/Parakeet-class models; in-browser WebGPU Whisper works for short clips but has reported failures and memory limits on long audio, so it is not a safe basis for 2-hour meetings.

### Cited Findings
- faster-whisper benchmark, large-v2 on an RTX 3070 Ti 8 GB, 13 minutes of audio, beam 5: fp16 1m03s with 4,525 MB VRAM; int8 59s with 2,926 MB VRAM (openai/whisper: 2m23s, 4,708 MB). — [faster-whisper README](https://github.com/SYSTRAN/faster-whisper)
- faster-whisper CPU benchmark uses only the `small` model: Intel i7-12700K, 8 threads, 13 minutes of audio in 1m42s with int8 (1,477 MB RAM); whisper.cpp 2m05s. — [faster-whisper README](https://github.com/SYSTRAN/faster-whisper)
- large-v3-turbo under faster-whisper: about 1,545 MB peak GPU memory in int8 and about 2,537 MB in fp16 (community benchmark). — [HF discussion, deepdml/faster-whisper-large-v3-turbo-ct2](https://huggingface.co/deepdml/faster-whisper-large-v3-turbo-ct2/discussions/3)
- faster-whisper integrates Silero VAD; by default it "only removes silence longer than 2 seconds"; batched inference enables the VAD filter by default. — [faster-whisper README](https://github.com/SYSTRAN/faster-whisper)
- SimulStreaming (AlignAtt policy; successor of whisper_streaming, about 5x faster) recommends a GPU with at least 10 GB VRAM to run large-v3. — [ufal/SimulStreaming](https://github.com/ufal/SimulStreaming)
- WhisperLiveKit (Apache 2.0) packages a local real-time server: backends SimulStreaming (default policy) and LocalAgreement over faster-whisper / mlx-whisper / vanilla Whisper, plus Voxtral, Qwen3 and Canary (NeMo, 25 European languages); bundled HTML/JS UI and WebSocket endpoint `ws://localhost:8000/asr`; `--language` flag (default `auto` "tends to bias toward English"); default model `small`; its benchmarks were run on an NVIDIA H100. — [WhisperLiveKit README](https://raw.githubusercontent.com/QuentinFuxa/WhisperLiveKit/main/README.md)
- Parakeet-TDT-0.6b-v3 needs at least 2 GB RAM to load and supports chunked streaming inference in NeMo (Linux preferred). — [parakeet-tdt-0.6b-v3 card](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3)
- A 110M-parameter Romanian Parakeet ran at about 126x real time on CPU only (24-core desktop i9, batch 64, offline). — [arXiv 2511.03361](https://arxiv.org/html/2511.03361v1)
- In-browser: Transformers.js runs Whisper on WebGPU with WASM fallback; Firefox and Safari need WebGPU flags in some versions. — [Transformers.js WebGPU guide](https://huggingface.co/docs/transformers.js/guides/webgpu)
- In-browser failure reports: a WebGPU transcription Space "may encounter issues when the audio input is too long (over 10 minutes)"; Transformers.js v4 `large-v3-turbo_timestamped` on WebGPU returned one segment for the whole audio; out-of-memory errors when the pipeline is re-created per call. — [Voxtral-WebGPU discussion](https://huggingface.co/spaces/webml-community/Voxtral-WebGPU/discussions/2); [transformers.js issue 1590](https://github.com/huggingface/transformers.js/issues/1590); [transformers.js issue 732](https://github.com/xenova/transformers.js/issues/732)
- ONNX builds for browser use exist for turbo (`onnx-community/whisper-large-v3-turbo`), and a client-side Parakeet v3 WebGPU demo has been published. — [onnx-community/whisper-large-v3-turbo](https://huggingface.co/onnx-community/whisper-large-v3-turbo); [dev.to Parakeet v3 WebGPU](https://dev.to/maikidev/client-side-audio-transcription-using-parakeet-v3-and-webgpu-1916)

### Inferences
- Laptop GPU with 4 GB VRAM: large-v3 int8 (about 2.9 GB) or turbo fits for chunked "near-real-time" decoding (a few seconds' delay); 6-8 GB gives headroom for fp16 and a diarization model. Latency/quality trade-off: shorter chunks give faster text but more boundary errors; LocalAgreement/AlignAtt policies trade about 1-3 s delay for stability.
- CPU-only laptop: the only measured CPU figures are for `small` (about 7.6x real time on a desktop i7), whose Romanian WER is about 30% zero-shot (section 3), so CPU-only Whisper is not good enough for Romanian unless a fine-tuned small model (`readerbench/whisper-ro`, about 11-12% WER) or a Parakeet-class model is used.
- In-browser WebGPU: turbo is the practical ceiling for browser memory and it is the weak variant for Romanian; combined with the long-session failure reports this makes pure in-browser inference a risky choice for 2-hour Romanian meetings. A local Python server (WhisperLiveKit) with a browser front end is the realistic local architecture.
- Local inference trivially satisfies "audio never stored and never leaves the device", which is its main advantage over cloud for GDPR.

### Gaps
- No measured real-time factor for large-v3 or turbo on a typical laptop CPU or on 4-6 GB laptop GPUs in streaming mode was found (one third-party page claims large-v3 is slower than real time on an i9-12900K CPU; unverified).
- No documented test of a 2-hour continuous WebGPU Whisper session was found.

## 5. Browser Web Speech API (SpeechRecognition, lang "ro-RO") as a zero-cost option

### Takeaway
It is free and trivial to integrate, but in Chrome the default path sends audio to a server-side recogniser, sessions end on silence and must be restarted, there is no diarization, and Firefox does not support it; it is acceptable as a fallback or prototype, not as the main engine for meeting minutes.

### Cited Findings
- "The browser decides where speech recognition is performed"; with a server-based service "an audio recording is sent to a server for processing", which raises privacy concerns and does not work offline. — [MDN, Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- On-device recognition exists (`processLocally = true`, `SpeechRecognition.available()` / `install()`), needs a one-time language pack per language and fails with `service-not-allowed` if the pack is missing; MDN's examples only show `en-US` and do not list supported languages. — [MDN, Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- Contextual biasing is available through `recognition.phrases` (`SpeechRecognitionPhrase` with boost 0-10). — [MDN, Using the Web Speech API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API/Using_the_Web_Speech_API)
- On-device support shipped in Chrome/Edge 139; Firefox is listed as not supported. — [caniuse processLocally](https://caniuse.com/mdn-api_speechrecognition_processlocally)
- A Chrome engineer stated Chrome plans to move away from cloud-based recognition over time; Firefox intends to support only on-device recognition. — [blink-dev Intent to Ship](https://groups.google.com/a/chromium.org/g/blink-dev/c/VNOok2dbmHM); [Mozilla dev-platform intent](https://groups.google.com/a/mozilla.org/g/dev-platform/c/6f4l8P9hO6o)
- Developer reports (2013-2016, anecdotal): continuous recognition stops after roughly a minute or after several seconds of silence and fires `onend`; apps restart it in `onend`, ideally with a delay to avoid loops. — [chromium-html5 thread](https://groups.google.com/a/chromium.org/g/chromium-html5/c/s2XhT-Y5qAc); [W3C public-speech-api list](https://lists.w3.org/Archives/Public/public-speech-api/2015May/0000.html)

### Inferences
- The API returns only text alternatives and confidence, so speaker labels are impossible; restarts on `onend` lose words at the boundaries during a 2-hour meeting.
- Sending meeting audio to Google's consumer speech service without a data-processing agreement is hard to justify for an NGO under GDPR; the on-device path would fix this only if a Romanian language pack exists.

### Gaps
- Whether Chrome offers an on-device Romanian (ro-RO) language pack, and any measured ro-RO accuracy for the Web Speech API, were not found.
- Current (2026) Chrome session time limits for the cloud path are undocumented; evidence is old forum posts.

## 6. Known problems for meeting audio (far-field, overlap, hallucinations, diacritics, names/jargon, code-switching)

### Takeaway
The measured Romanian evidence shows accuracy collapsing from under 5% WER on clean broadcast speech to 10-30%+ on spontaneous, noisy or expressive speech for every system, and Whisper additionally hallucinates on silence; the practical mitigations are a close microphone, VAD gating, and an engine with custom vocabulary / keyterm prompting for names and acronyms.

### Cited Findings
- Domain shift on Romanian: the same commercial systems that score 2.9-5.2% WER on TV news score 10-12% on podcasts and about 31% on films (Microsoft 2.9 -> 11.5 -> 31.1; Vatis 5.2 -> 10.2 -> 31.2; Whisper Large 12.3 -> 11.7 -> 27.3). — [RO-N3WS, arXiv 2603.02368](https://arxiv.org/html/2603.02368)
- A Romanian Whisper fine-tune (RoWhisper-large-v2) that scores 3.09% on read speech scores 25.05% and 61.46% on two spontaneous-speech test sets. — [arXiv 2511.03361](https://arxiv.org/html/2511.03361v1)
- Noise sensitivity example: Parakeet v3's average WER rises from 6.34% (clean) to 11.66% at SNR 0 and 19.88% at SNR -5. — [parakeet-tdt-0.6b-v3 card](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3)
- Whisper hallucination on silence/noise is well documented; long-form failure patterns are silence-region hallucination, repetition loops and content skips. VAD cannot fully remove non-speech (Silero VAD v5 reaches only 61% utterance-level accuracy on ESC-50); a fine-tuning approach (Calm-Whisper) reports over 80% fewer non-speech hallucinations. — [Calm-Whisper, arXiv 2505.12969](https://arxiv.org/pdf/2505.12969); [Investigation of Whisper hallucinations, arXiv 2501.11378](https://arxiv.org/pdf/2501.11378)
- A 2026 failure taxonomy of streaming dictation found over-aggressive VAD dropping real speech (whispered-speech WER 51.4% with Silero dropping audio vs 10.7% with another VAD) and self-hosted setups replacing speech with stock phrases. — [Beyond Word Error Rate, arXiv 2611.16919](https://arxiv.org/pdf/2611.16919)
- Custom vocabulary / prompting options by engine: Deepgram keyterm prompting (multilingual, paid add-on) — [Deepgram blog](https://deepgram.com/blog/deepgram-expands-nova-3-with-10-new-languages-and-multilingual-keyterm-prompting); AssemblyAI keyterms up to 100 terms included — [AssemblyAI pricing](https://www.assemblyai.com/pricing); ElevenLabs realtime up to 100 keyterms — [ElevenLabs docs](https://elevenlabs.io/docs/overview/capabilities/speech-to-text); Soniox free-text context billed as tokens — [Soniox pricing](https://soniox.com/pricing); Vatis custom vocabulary up to 10,000 entries — [Vatis](https://vatis.tech/); Speechmatics custom dictionary (not on Melia 1) — [Speechmatics pricing](https://www.speechmatics.com/pricing.md); OpenAI prompt + keywords — [OpenAI realtime transcription guide](https://developers.openai.com/api/docs/guides/realtime-transcription); Gemini live up to 1,000 terms — [Gemini docs](https://aistudio.google.com/docs/live-api/live-transcribe); Google Chirp 3 speech adaptation — [Chirp 3 docs](https://docs.cloud.google.com/speech-to-text/docs/models/chirp-3); `whisper-1` prompt limited to 224 tokens — [OpenAI STT guide](https://developers.openai.com/api/docs/guides/speech-to-text).
- Code-switching Romanian/English: AssemblyAI's realtime models "natively code-switch across 32 languages" including Romanian; Speechmatics Melia 1 switches automatically among its languages but has no Romanian-English bilingual pack; Deepgram code-switching uses `language=multi` and Romanian coverage there is not stated. — [AssemblyAI streaming languages](https://www.assemblyai.com/docs/faq/language-support-for-real-time-transcription.md); [Speechmatics languages](https://docs.speechmatics.com/speech-to-text/languages); [Deepgram Romanian page](https://deepgram.com/product/speech-to-text/romanian)
- Far-field help built into APIs: Google Chirp 3 has a denoiser that works in streaming only. — [Chirp 3 docs](https://docs.cloud.google.com/speech-to-text/docs/models/chirp-3)
- Diacritics: example outputs of a Romanian Whisper fine-tune show correct diacritics ("Astăzi", "superbă"). — [TransferRapid model card](https://huggingface.co/TransferRapid/whisper-large-v3-turbo_ro)
- Overlapping speech: the open streaming pipeline assigns each ASR token to exactly one speaker ("no simultaneous-speaker output"). — [WhisperLiveKit README](https://raw.githubusercontent.com/QuentinFuxa/WhisperLiveKit/main/README.md)

### Inferences
- Expect roughly 10-20% WER on a real multi-speaker Romanian room recording even with the best engines; the transcript should be treated as raw material for minutes (to be cleaned by a person or an LLM), not as a verbatim record.
- For local Whisper: always gate with VAD, disable conditioning on previous text if loops appear, and force `language=ro` (auto-detect biases to English) to avoid English output during code-switching.
- Names of members, the organisation's acronyms and Romanian legal/administrative terms should be fed as keyterms/context; this favours engines with free or cheap biasing (Soniox context, AssemblyAI, Vatis, ElevenLabs).
- A cheap USB conference speakerphone or passing a close microphone will likely improve accuracy more than switching engine.

### Gaps
- No public measurement of Romanian diacritics accuracy, Romanian proper-name recall or Romanian/English code-switching WER was found for any engine.
- No Romanian far-field meeting corpus results were found.

## 7. Speaker diarization in (near) real time

### Takeaway
Built-in streaming diarization exists at Soniox (included), Speechmatics (included), Deepgram (+$0.12/h), AssemblyAI (+$0.12/h) and ElevenLabs Scribe v3 Live, but not at OpenAI, Google Chirp 3 streaming, Gemini Live or Gladia real-time; open-source streaming diarization (Streaming Sortformer, diart) works at about 1 s latency but is limited (4 speakers for Sortformer) and less accurate than offline pipelines.

### Cited Findings
- Vendor streaming diarization: Soniox included — [Soniox pricing](https://soniox.com/pricing); Speechmatics included on all models — [Speechmatics pricing](https://www.speechmatics.com/pricing.md); Deepgram $0.0020/min streaming add-on — [Deepgram pricing](https://deepgram.com/pricing.md); AssemblyAI +$0.12/h — [AssemblyAI pricing](https://www.assemblyai.com/pricing); ElevenLabs realtime diarization with Scribe v3 Live — [ElevenLabs docs](https://elevenlabs.io/docs/overview/capabilities/speech-to-text).
- No streaming diarization: OpenAI Realtime transcription — [OpenAI STT guide](https://developers.openai.com/api/docs/guides/speech-to-text); Google Chirp 3 `StreamingRecognize` — [Chirp 3 docs](https://docs.cloud.google.com/speech-to-text/docs/models/chirp-3); Gemini live — [Gemini docs](https://aistudio.google.com/docs/live-api/live-transcribe); Gladia (async only per pricing page) — [Gladia pricing](https://www.gladia.io/pricing.md).
- WhisperLiveKit uses Streaming Sortformer by default (up to 4 speakers; extra speakers get merged into existing labels) and lists Diart as "not recommended". — [WhisperLiveKit README](https://raw.githubusercontent.com/QuentinFuxa/WhisperLiveKit/main/README.md)
- Streaming baselines in 2026 papers: Streaming Sortformer v2.1 at 1,040 ms latency and diart at 1,000 ms. — [FASTDIAR, arXiv 2610.02941](https://arxiv.org/pdf/2610.02941)
- Offline accuracy reference: commercial PyannoteAI 11.2% DER, open-source DiariZen 13.3% DER; Sortformer v2-streaming among the best overall. — [Benchmarking Diarization Models, arXiv 2509.26177](https://arxiv.org/html/2509.26177v1)
- NVIDIA states its newer Nemotron 3 Diarization supports up to 8 speakers (vendor blog). — [NVIDIA developer blog](https://developer.nvidia.com/blog/?p=104696)

### Inferences
- For meeting minutes (decisions, action items, who proposed what) speaker labels are useful but not essential: an anonymous "Speaker 1/2/3" stream that the secretary maps to names once is enough, and a transcript without labels can still be turned into minutes if the chair names speakers aloud.
- Because audio is discarded, diarization cannot be redone offline afterwards; if speaker attribution matters, it must come from the streaming engine (Soniox or Speechmatics give it at no extra cost).
- With more than 4 active speakers in one room, open-source streaming diarization (Sortformer) will mislabel; vendor diarization is the safer choice.

### Gaps
- No evaluation of streaming diarization accuracy on Romanian or on single far-field microphones was found.

## 8. Bottom line: ranking of engine choices for live Romanian meeting transcription

### Takeaway
For a solo developer with a tiny budget in an EU/GDPR context, the best-supported shortlist is: (1) Soniox real-time, (2) Vatis Tech real-time, (3) Deepgram Nova-3 or Speechmatics as credit-funded alternatives, and (4) a local faster-whisper large-v3 / Parakeet v3 pipeline (WhisperLiveKit) when audio must never leave the laptop; the ranking on accuracy is an inference because no independent Romanian streaming benchmark exists.

### Cited Findings
- Soniox: $0.12/h real-time with diarization and language ID included, 300-minute sessions, no storage of real-time audio/transcripts, EU region on request. — [Soniox pricing](https://soniox.com/pricing); [Soniox limits](https://docs.soniox.com/stt/rt/limits-and-quotas); [Soniox security](https://soniox.com/docs/stt/security-and-privacy)
- Vatis: EUR 0.12/h, Romanian-only real-time, EU-hosted, live audio and text never stored; independently measured at 4.4-5.2% WER on Romanian TV news and 10.2% on podcasts in batch mode. — [Vatis pricing](https://vatis.tech/pricing); [RO-N3WS](https://arxiv.org/html/2603.02368)
- Deepgram Nova-3 `ro`: $0.29/h streaming (promo), $200 non-expiring credit, EU endpoint and per-request zero-retention opt-out; diarization and keyterms are paid add-ons. — [Deepgram pricing](https://deepgram.com/pricing.md); [Deepgram regional endpoints](https://developers.deepgram.com/reference/regional-endpoints)
- Speechmatics: $0.30-0.80/h real-time with diarization included, $100 credit, selectable EU processing, vendor-reported 5.28% Romanian FLEURS WER (Enhanced). — [Speechmatics pricing](https://www.speechmatics.com/pricing.md); [Speechmatics Romanian page](https://www.speechmatics.com/speech-to-text/romanian)
- ElevenLabs Scribe: $0.22/h real-time, Romanian in the top accuracy tier (batch model), realtime diarization in v3 Live, but zero retention is enterprise-only. — [ElevenLabs pricing](https://elevenlabs.io/pricing/api); [ElevenLabs docs](https://elevenlabs.io/docs/overview/capabilities/speech-to-text)
- AssemblyAI STT-3.7-Realtime: $0.30/h (+$0.12/h diarization), Romanian with native code-switching, 100 keyterms included, EU endpoint, $50 credit. — [AssemblyAI pricing](https://www.assemblyai.com/pricing)
- Local: WhisperLiveKit gives a ready local WebSocket server + web UI with Sortformer diarization; large-v3 needs about 3-4.5 GB VRAM; Parakeet v3 supports Romanian at 12.44% FLEURS WER. — [WhisperLiveKit README](https://raw.githubusercontent.com/QuentinFuxa/WhisperLiveKit/main/README.md); [faster-whisper README](https://github.com/SYSTRAN/faster-whisper); [parakeet-tdt-0.6b-v3 card](https://huggingface.co/nvidia/parakeet-tdt-0.6b-v3)

### Inferences
Ranking (accuracy / cost at 16 h per month / build effort):

| Rank | Engine | Romanian accuracy evidence | Cost at 16 h/month | Build effort | Main caveat |
|---|---|---|---|---|---|
| 1 | Soniox stt-rt-v6 | Vendor claims only for Romanian; top of its own English real-time benchmark | about $2 | Low: one WebSocket, tokens with speaker labels, one 3-hour session | No independent Romanian numbers; EU region must be requested; free credits unknown |
| 2 | Vatis real-time | Only vendor with independent Romanian results (batch) and a Romanian-specific model | about EUR 2 | Low-medium: WebSocket + JS client; thinner docs | Romanian-only (English passages may suffer); streaming diarization/vocabulary unconfirmed; small vendor |
| 3 | Deepgram Nova-3 `ro` (or Speechmatics Linden/Enhanced) | Vendor claims; Deepgram's older Nova-2 was very weak on Romanian (34-35% FLEURS in competitor tests), Nova-3 Romanian is new (Dec 2025, updated Jul 2026) | $0 for 2+ years on the $200 credit (Speechmatics: about 20 months on $100) | Low: mature SDKs, browser examples | Must test Nova-3 Romanian quality before committing; add-ons priced separately at Deepgram |
| 4 | Local faster-whisper large-v3 or Parakeet v3 via WhisperLiveKit | About 12-13% FLEURS WER zero-shot; fine-tunes 9-11% | $0 | High: Python server, GPU laptop, VAD/hallucination tuning, 4-speaker diarization limit | Needs a GPU laptop in the room; worst accuracy on noisy audio; best privacy |
| - | ElevenLabs Scribe v3 Live / AssemblyAI 3.7 | Strong vendor numbers (Scribe batch about 3% FLEURS) | $3.50-6.70 | Low | Sessions logged unless enterprise zero-retention (ElevenLabs); session-time billing (AssemblyAI) |
| - | OpenAI gpt-live-transcribe, Google Chirp 3, Azure, Amazon | Mixed (Google Chirp weakest in RO-N3WS; Microsoft strong on news) | $10-16 (Azure partly free: 5 h/month) | Medium-high (cloud console setup, auth, session limits) | Highest prices, no streaming diarization at OpenAI/Google |
| - | Web Speech API | None measured | $0 | Very low | Audio goes to Google in Chrome, session restarts, no speaker labels |

- Suggested architecture: put the engine behind a small adapter interface (start stream / push PCM / receive partial + final segments with optional speaker id), implement Soniox first, and keep Vatis and a local Whisper back end as swappable alternatives; run the same 10-minute recording of a real meeting through 3-4 engines before deciding, since no public Romanian meeting benchmark exists.
- A browser front end cannot hold a vendor API key safely; every cloud option needs either short-lived tokens from a tiny backend (OpenAI client secrets, similar temporary-key mechanisms at other vendors) or a local relay process, which adds a little build effort to all "low" ratings above.

### Gaps
- No head-to-head, independent test of Soniox v6, Deepgram Nova-3, AssemblyAI 3.7, Scribe v3 Live and Vatis real-time on Romanian meeting audio exists in the sources found; the ranking should be validated with a pilot recording.
- Temporary-token mechanisms for Soniox, Deepgram, Vatis and Speechmatics were not checked in this run.

