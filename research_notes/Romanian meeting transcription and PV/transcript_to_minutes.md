# Transcript + agenda -> house-style Romanian minutes (proces-verbal) with LLMs — evidence base (as of 2026-12-03)

Note on currency: model names and prices below were read from the official pricing/docs pages on 2026-12-03 unless marked otherwise. Items confirmed only from older or third-party sources are flagged "(older source)" or "(unverified)".

## 1. Few-shot / in-context examples vs. fine-tuning vs. retrieval of past minutes (5-50 example pairs)

### Takeaway
For style imitation with 5-50 pairs, the 2026 evidence and vendor guidance point to prompting a strong long-context model with a written style guide plus 3-5 full example minutes (optionally picked by similarity from the archive), not fine-tuning. Fine-tuning is also practically shrinking: OpenAI has closed it to new users and is winding it down, Anthropic's first-party API has none, and only Google Vertex (Gemini Flash family) remains a mainstream hosted option.

### Cited Findings
- Anthropic's current prompting guide: "Examples are one of the most reliable ways to steer Claude's output format, tone, and structure." Examples should be Relevant ("Mirror your actual use case closely"), Diverse ("vary enough that Claude doesn't pick up unintended patterns") and Structured (wrap in `<example>` / `<examples>` tags). Tip: "Include 3–5 examples for best results." — [Anthropic prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Anthropic long-context guidance (inputs of 20k+ tokens): "Put long-form data at the top ... above your query, instructions, and examples"; "Queries at the end can improve response quality by up to 30 percent in tests, especially with complex, multidocument inputs"; wrap each document in `<document>` tags with `<document_content>` and `<source>` subtags; "Ground responses in quotes: ... ask Claude to quote relevant parts of the documents first before carrying out its task." — [Anthropic prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- OpenAI: the official pricing page states "Fine-tuning is closed to new users. Existing users can keep training. Fine-tuned models stay available until their base models are deprecated." Only old bases are listed: gpt-4.1 (training $25/M tokens; inference $3 in / $12 out), gpt-4.1-mini (training $5/M; $0.80 / $3.20), gpt-4o (training $25/M; $3.75 / $15), gpt-4o-mini (training $3/M; $0.30 / $1.20). No GPT-5.x or GPT-6.x model is fine-tunable. — [OpenAI API pricing](https://developers.openai.com/api/docs/pricing)
- OpenAI's model-optimization guide says the methods "remain available to eligible customers during the wind-down"; eligible existing customers "can create new training jobs until December 15, 2026, provided the base model is still available"; "Inference ends when the base model shuts down." It also says "The prompt engineering process may be all you need in order to get great results for your use case" and advises building evals to establish a baseline before changing prompts. — [OpenAI model optimization guide](https://developers.openai.com/api/docs/guides/model-optimization)
- Google: supervised fine-tuning is offered on Vertex / Gemini Enterprise Agent Platform for Gemini 3.8 Flash, 3.5 Flash, 3.5 Flash-Lite, 3.1 Flash-Lite, 2.5 Pro, 2.5 Flash, 2.5 Flash-Lite (no Gemini 4 model). Google says tuning is "a good option when you have a well-defined task with available labeled data", and prompting is preferred when the output "can be clearly and concisely defined in a prompt" and the prompt consistently produces it. Limits: 131,072 input+output tokens per training example; Gemini 3.x tuning runs only on `us` and `eu` multi-region endpoints; tuning is excluded from any SLA; controlled generation should not be applied to tuned models. The page gives no minimum or recommended number of examples. — [Google supervised tuning docs](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/gemini-supervised-tuning)
- Anthropic: the first-party pricing page lists no fine-tuning product at all. — [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing). The only Claude fine-tuning ever offered was Claude 3 Haiku on Amazon Bedrock (GA 1 Nov 2024, text-only) (older source) — [AWS What's New](https://aws.amazon.com/about-aws/whats-new/2024/11/fine-tuning-anthropics-claude-3-haiku-amazon-bedrock), [Anthropic news](https://www.anthropic.com/news/fine-tune-claude-3-haiku-ga). An AWS blog page carries a notice that Claude 3 Haiku reaches end of life on 10 Sep 2026 (unverified against an Anthropic source) — [AWS ML blog](https://aws.amazon.com/blogs/machine-learning/fine-tune-anthropics-claude-3-haiku-in-amazon-bedrock-to-boost-model-accuracy-and-quality)
- Mistral: its pricing page (search snippet, not fetched in full) lists classifier fine-tuning at $1 per million training tokens plus $2/month storage per model; the fetched docs pricing page does not cover fine-tuning of general-purpose models (unverified) — [Mistral pricing (FR)](https://mistral.ai/fr/pricing/api/), [Mistral docs pricing](https://docs.mistral.ai/inference/pricing?region=eu)
- Research, many-shot ICL (Agarwal et al., NeurIPS 2024): moving from few-shot to hundreds/thousands of in-context examples gives "significant performance gains"; many-shot ICL "performs comparably to fine-tuning"; cost grows linearly with the number of examples. — [Many-Shot In-Context Learning](https://arxiv.org/abs/2404.11018)
- Research, small-data fine-tuning: specialised (fine-tuned) models need on average about 100 samples to match or beat general models, and results vary a lot at small sample sizes — [arXiv 2402.12819](https://arxiv.org/pdf/2402.12819v4). A Dec 2025 paper notes fine-tuning "may underperform when training examples are scarce" and that hyperparameter selection is hard in small-data settings — [Fine-tuned In-Context Learners](https://arxiv.org/html/2512.19879v1). Counterpoint: with model and example count held equal (125M-30B models), few-shot fine-tuning can generalise as well as ICL — [Mosbach et al., ACL Findings 2023](https://arxiv.org/abs/2305.16938)
- Task-specific evidence (minuting): in the AutoMin 2025 shared task the prompted GPT-4 baseline was the strongest minuting system on both corpora (adequacy about 3.67 on ELITR project meetings, 4.78 on EuroParlMin), ahead of the only participant, a fine-tuned BART summariser; in the QA task prompted LLMs with the full transcript in context "far outperformed" the participant systems. — [Findings of the Third AutoMin Challenge](https://arxiv.org/html/2509.13814v1)
- Product evidence: Fireflies builds a custom summary template from pasted/uploaded sample notes, which it analyses to learn "structure, writing style, tone, and formatting" and then turns into a reusable instruction template (not a tuned model). — [Fireflies custom summary templates](https://guide.fireflies.ai/articles/7796555530-how-to-create-and-manage-custom-summary-templates)

### Inferences
- With 5-50 pairs the dataset is below the roughly 100-sample point where fine-tuning starts to pay off in the literature. A 2-hour transcript-PV pair (about 55k tokens, see section 6) fits inside Google's 131k-token-per-example tuning limit, but each pair is one very long example, so 5-50 of them give the tuner very few gradient-relevant examples of the house style; fine-tuning is statistically weak here.
- Fine-tuning would also lock the app to an old or small base model (gpt-4.1-mini, Gemini Flash), while the hardest part of the task (faithful selection from a noisy 2-hour Romanian transcript) benefits most from the strongest current model.
- Recommended shape: a written style guide distilled from the archive (can be drafted by an LLM from the past minutes, then corrected by a volunteer) + 2-5 complete past minutes as `<example>` blocks + glossary. If the archive grows, pick the examples per request by meeting type/agenda similarity (simple retrieval), keeping the fixed style guide in the cached prefix.
- Human-written minutes alone (without their transcripts) are enough as style examples; the paired transcripts are valuable mainly as an evaluation set, not as prompt content.

### Gaps
- No controlled study was found comparing few-shot prompting vs. fine-tuning specifically for house-style imitation of minutes; the conclusion rests on general ICL-vs-FT studies, vendor guidance and the AutoMin result.
- Current status of Claude fine-tuning on Bedrock for any current Haiku model was not confirmed.
- Google's tuning price per million training tokens for the current Flash models was not retrieved (the docs point to a separate pricing page).
- Fine-tuning costs on open-model hosts (Together, Fireworks, etc.) were not researched.

## 2. Agenda-guided / query-focused meeting summarization: what the literature says about pipeline patterns

### Takeaway
The strongest and best-replicated pattern is a staged pipeline with the whole transcript in context: extract and label grounded facts first (decisions, action items, context), then organise them under an outline (here: the agenda), then write, then run one review pass. Chunked map-reduce/hierarchical merging is a fallback for small-context models and tends to hurt faithfulness; evidence for a separate topic-segmentation step is weak to mixed.

### Cited Findings
- AutoMin 2025 (third automatic minuting shared task): the prompted GPT-4 baseline (asked for 5-10 bullets) beat the fine-tuned participant; in meeting QA, single-pass prompting with the full transcript in context (GPT-4o 7.74/10) far outperformed RAG/extractive and small-context systems (best participant about 4.55); organisers attribute the gap to extractive design and limited context windows. Only two teams took part and no Czech minuting submissions were received, so non-English minuting was not evaluated. — [Findings of the Third AutoMin Challenge](https://arxiv.org/html/2509.13814v1)
- Data used in AutoMin: the ELITR Minuting Corpus has 120 English and 59 Czech project meetings (about 180 hours), ASR transcripts manually corrected, several independently written minutes per meeting; names are replaced by placeholder tags for GDPR reasons. — [ELITR Minuting Corpus, LREC 2022](https://aclanthology.org/2022.lrec-1.340), [AutoMin 2025 findings](https://arxiv.org/html/2509.13814v1)
- Extract-then-abstract (FRAME, 2025): (1) an LLM extracts facts as statement-context tuples and a judge checks them (about 5% need refinement); (2) each fact gets a function label (Decision, Action Item, Insight, Context) and a 1-10 relevance score, about 40% are kept and duplicates merged; (3) facts are arranged into an outline; (4) the model writes from the outline and a reviewer LLM triggers a revision pass if error limits are exceeded. Versus single-pass GPT-4o, median hallucination severity fell from 3 to 1 on QMSum and 4 to 1 on FAME (0-5 scale), and omission fell by about 2 points. In an ablation, merging extraction and scoring into one prompt increased hallucination and omission. Authors' rationale: grounding each claim in an extracted fact reduces hallucination, and outline planning separates the summary's structure from the meeting's chronology. — [Re-FRAME the Meeting Summarization SCOPE](https://arxiv.org/html/2509.15901v2)
- FAME (ACL Findings 2025): 500 English and 300 German synthetic meetings generated by a multi-agent framework that expands a source summary into an agenda and then simulates the discussion; 14 meeting types. It exists because real meeting data is scarce for privacy/IP reasons. — [You need to MIMIC to get FAME](https://aclanthology.org/2025.findings-acl.599)
- Segment-wise vs single-pass (S3, 2026 preprint, QMSum): authors claim "increased input length alone is insufficient to effectively handle globally dispersed information in long meetings". With Qwen2.5-7B, G-Eval average rose from 4.37 (single pass) to 4.47 (segment-level) and 4.56 (with tree search), exceeding a 72B single-pass baseline (4.54). Caveats: small open models only, self-evaluation as reward, ROUGE-1 fell sharply, 2,048-token sliding windows rather than agenda-based segments. — [Segment-level Tree Search for Long Meeting Summarization](https://arxiv.org/html/2606.08445v1)
- Topic segmentation evidence is weak: on AMI, topic-based segmentation beat fixed-length chunking by only 1.36% BERTScore — [Action-Item-Driven Summarization of Long Meeting Transcripts](https://arxiv.org/pdf/2312.17581); a GPT-3.5 study found LDA topic segmentation gave worse results than a fixed window (search snippet only, not fetched) — [TU Delft repository](https://repository.tudelft.nl/file/File_ccf89f60-1f3f-46d5-82b4-42f4369689f2?preview=1)
- Chunk-and-merge hurts faithfulness: LLMs show a "U-shaped" faithfulness trend (beginning and end summarised faithfully, middle neglected), and changing the input structure through hierarchical merging or incremental updating hurts faithfulness — [On Positional Bias of Faithfulness for Long-form Summarization](https://arxiv.org/html/2410.23609v2). Hierarchical merging can magnify hallucinations across merge rounds; re-injecting source context into the merge steps improves faithfulness — [Context-Aware Hierarchical Merging](https://arxiv.org/html/2502.00977v2)
- Omission is the dominant failure in long-input summarisation: in a large human evaluation of book-length summaries, key events and details were frequently omitted by all LLMs. — [FABLES](https://arxiv.org/pdf/2404.01261)
- Chain of Density (Adams et al., 2023): GPT-4 writes a sparse summary, then repeatedly adds missing salient entities without lengthening it; humans preferred denser-than-vanilla summaries, with a noted informativeness/readability trade-off (news articles, not meetings). — [From Sparse to Dense](https://arxiv.org/abs/2309.04269)
- Identify-then-refine (COLING 2025): a two-stage "find mistakes, then rewrite" pass moved summaries from an average rank of 6.75 to about 3.75-3.79 (gold summaries 4.04; GPT-4 single-pass 4.84; lower is better). One GPT-4 instance per error type with chain-of-thought identified errors with about 89% accuracy (hallucination only about 72%); the multi-instance setup cut false negatives from about 30% to about 3.4%. Repeating refinement for many rounds degraded quality (more repetition and hallucination). — [What's Wrong? Refining Meeting Summaries with LLM Feedback](https://arxiv.org/html/2407.11919v1)

### Inferences
- The user-supplied agenda plays the role that FRAME's "outline" and QMSum's "query" play in the literature: it fixes the structure up front, so the model only has to assign extracted facts to agenda items. That argues for "extract facts with the whole transcript in context, tag each with an agenda item, then write per item" rather than cutting the transcript into agenda segments first (meetings jump back to earlier items; hard cuts lose those).
- A 1-3 hour transcript fits in one context on every current frontier model (section 6), so map-reduce is unnecessary; if a cheap small-context model is used, give every chunk call the agenda and glossary and merge with the extracted facts, not with prose summaries.
- One review pass is supported by evidence; many iterative rounds are not.
- An "Alte discuții / Diverse" bucket is needed for facts that match no agenda item, otherwise the model will either drop them or force-fit them.

### Gaps
- No head-to-head study was found comparing agenda-guided segmentation vs. single-pass on current frontier long-context models; the S3 result uses 7B-12B open models.
- QMSum and MeetingBank papers themselves were not fetched; ICSI/AMI are covered only through secondary statistics.
- No Romanian-language meeting summarisation dataset or study was found.

## 3. Faithfulness: hallucinated decisions, wrong attributions, numbers, names

### Takeaway
Omission is more frequent than fabrication, and attribution errors are the typical "hallucination" in meeting summaries. The supported mitigations are: ground every decision/number in a quoted transcript span, keep extraction separate from writing, run one targeted checker pass per error type, and surface low-confidence items to the human instead of guessing.

### Cited Findings
- Error prevalence benchmark: in QMSum Mistake (200 machine summaries from LED, DialogLED, PEGASUS-X, GPT-3.5 and Phi-3 mini), 169 of 200 (85%) contain at least one error; inferred shares: total omission about 81%, partial omission about 79%, hallucination about 62%, irrelevance about 51%, structure about 47%, coreference about 19%. This is a benchmark built from older/smaller models, not a field error rate for current frontier models. — [What's Wrong? Refining Meeting Summaries with LLM Feedback](https://arxiv.org/html/2407.11919v1)
- LLM checkers are weakest exactly on hallucination (about 72% detection accuracy vs. about 89% average) — same source. — [What's Wrong?](https://arxiv.org/html/2407.11919v1)
- Standard automatic metrics sometimes reward hallucinations, so ROUGE-style scores cannot be used to police faithfulness. — [What's under the hood: Investigating Automatic Metrics on Meeting Summarization](https://arxiv.org/html/2404.11124v2)
- On long public-hearing transcripts (Brazilian Portuguese) summarised whole, observed hallucination types include opinions attributed to the wrong person; detectors show a trade-off between catching more hallucinations and mislabelling valid content. — [PublicHearingBR](https://arxiv.org/pdf/2410.07495)
- Quote-first grounding is vendor-recommended: "ask Claude to quote relevant parts of the documents first before carrying out its task." — [Anthropic prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Separating fact extraction from scoring/writing lowers both hallucination and omission (FRAME ablation). — [Re-FRAME](https://arxiv.org/html/2509.15901v2)
- Claim-by-claim verification with the full source in context was the best-performing faithfulness checker in book-length evaluation. — [FABLES](https://arxiv.org/pdf/2404.01261)
- Name errors are mostly misattribution, not invention: when an LLM mapped diarised speaker IDs to names in local-government meetings, last-name exact match was 74%, "with most disagreements reflecting misattribution across speaker segments rather than fabricated names" (search snippet, paper not fetched). — [Participation and Representation in Local Government Speech](https://arxiv.org/pdf/2604.21202)
- Commercial practice for names: AssemblyAI's notetaker guide passes a list of `known_values` (expected participant names) to guide speaker identification, or lets the model infer names from the conversation. — [AssemblyAI meeting notetaker guide](https://www.assemblyai.com/docs/getting-started/end-to-end-examples/meeting-notetaker.md)

### Inferences
- Practical guardrails for the button: (a) stage 1 outputs a JSON list of facts, each with type (decizie / vot / sarcină / termen / sumă / informare), agenda item, responsible person, and a verbatim transcript quote (plus timestamp if the ASR provides one); (b) code verifies that each quote actually occurs in the transcript (fuzzy match) and that every number/date in the final text appears in a quote; (c) the writing stage may only use facts from stage 1; (d) one checker call lists unsupported or missing items; (e) anything unresolved is rendered as a visible marker such as "[de verificat]" for the human editor.
- Vote counts and money amounts should be treated as "never infer": if the transcript does not state the tally, write that the tally was not stated rather than "unanimitate".
- A glossary (member names with roles, department names, acronyms, recurring project/event names, partner names) in the prompt lets the model normalise ASR misspellings; instruct it to map near-matches to glossary entries and to flag names it cannot map.

### Gaps
- No published hallucination/omission rate (as a percentage) for current frontier models on real 1-3 hour meetings was found; only Likert medians (FRAME) and the older-model benchmark above.
- No study was found that quantifies the benefit of a name/acronym glossary for ASR-noisy transcripts; the recommendation rests on product practice and general prompting guidance.

## 4. Does missing speaker identity (no diarization) materially hurt minutes quality?

### Takeaway
No study was found that measures this directly. The available evidence suggests content (decisions, numbers, deadlines) survives without speaker labels, while person-level attribution (who proposed, who took a task, who voted how) is where errors concentrate; an attendee list plus conservative, impersonal phrasing is the practical workaround.

### Cited Findings
- A review of the CHiME-7/8 distant-speech challenges notes that LLM summarisation "can correct or compensate for certain inaccuracies in transcription and speaker attribution" and that it is worth evaluating how much summary quality depends on them; standard diarization error metrics may overstate practical impact (search snippet, paper not fetched). — [CHiME-7 and 8 DASR review](https://arxiv.org/pdf/2507.18161)
- Wrong speaker segments propagate into summaries: a short utterance merged into another speaker's segment shows up under the wrong person's summary; the paper proposes in-meeting human correction of speakers. — [Interactive In-Meeting Speaker Correction with Human Feedback](https://arxiv.org/pdf/2509.18377) (search snippet)
- LLMs can infer names from transcript content: mapping diarised speaker IDs to names in local-government meetings reached 74% last-name exact match, with most disagreements being misattribution across segments rather than invented names. — [Participation and Representation in Local Government Speech](https://arxiv.org/pdf/2604.21202) (search snippet)
- LLM-based identity assignment from the full transcript plus initial diarization labels has been evaluated on the AMI meeting corpus (results not retrieved). — [Identity-Aware LLM Refinement of Speaker Diarization](https://arxiv.org/html/2509.15082v1); LLM post-processing of diarization, including auto-filling speaker names, is also described in [DiarizationLM](https://arxiv.org/html/2401.03506v5)
- Commercial pipelines keep diarization and add a name step: AssemblyAI's notetaker guide runs diarization first, then speaker identification, optionally constrained by a `known_values` list of expected names. — [AssemblyAI meeting notetaker guide](https://www.assemblyai.com/docs/getting-started/end-to-end-examples/meeting-notetaker.md)
- Misattributed opinions are a documented hallucination type when long hearing transcripts are summarised whole. — [PublicHearingBR](https://arxiv.org/pdf/2410.07495)

### Inferences
- For a proces-verbal, most sentences are naturally impersonal ("s-a discutat", "s-a propus", "s-a hotărât"), so the lack of diarization costs less than it would for English-style attributed notes. The risky fields are "Responsabil" for tasks and named dissent/abstentions.
- Workarounds, cheapest first: (1) attendee list with roles as input, and an instruction to name a person only when the transcript makes it explicit (addressed by name, self-nomination, chair's summary) and otherwise write "[responsabil neclar]"; (2) let the note-taker tag a few key moments or confirm task owners in a short review form before export; (3) add diarization later ("Vorbitor 1/2/3" labels) and let the LLM map labels to attendee names with a confidence flag.
- If the chair habitually recaps each decision aloud ("deci rămâne că X face Y până pe Z"), attribution quality rises sharply; this is a process recommendation worth giving the organisation.

### Gaps
- No controlled ablation (same meetings summarised with vs. without speaker labels by a current LLM) was found.
- No Romanian diarization-quality evidence was collected in this note (covered, if at all, by the transcription researcher).

## 5. Romanian-language quality of current LLMs for formal administrative writing

### Takeaway
There is no benchmark of Romanian formal/administrative writing for any current model. Indirect evidence says frontier proprietary models lose almost nothing in Romance languages and held up far better than open-weight models on the one hard Romanian grammar benchmark; Romanian-specific open fine-tunes did not beat their base models there.

### Cited Findings
- Anthropic publishes per-language scores (Global-MMLU, as a percentage of the same model's English score). Romanian is not in the table; the closest Romance languages score, for Fable 5.2 / Opus 5.5 / Sonnet 5.5 / Haiku 5.5: Spanish 99.8 / 99.3 / 99.0 / 98.1, French 99.6 / 99.3 / 98.7 / 97.7, Italian 99.5 / 99.2 / 98.4 / 97.7, Portuguese 99.4 / 99.2 / 98.7 / 98.1. The page says Claude "is capable in many languages beyond those benchmarked" and recommends stating the output language explicitly in the system prompt. — [Anthropic multilingual support](https://platform.claude.com/docs/en/build-with-claude/multilingual-support)
- GRILE (2025; 1,151 multiple-choice questions from Romanian national exams, grammar-focused): Gemini 2.5 Pro reached 82.8% with chain-of-thought; DeepSeek V3 64.6%; Llama 3.3 70B 55.6%; Qwen 2.5 Coder 32B 51.6%; Mistral Small 24B 38.3%; "most open-weight models stay below 65%". Romanian fine-tunes did not consistently help (base gemma-2-9b-it averaged 47.1% vs. about 39-42% for RoGemma2-9B variants; RoLlama/RoMistral similar to their bases). An expert review of 200 Gemini 2.5 Pro explanations found 48% with factual or pedagogical flaws. GPT and Claude were not evaluated. (2025 models, older than today's lineup.) — [GRILE benchmark](https://arxiv.org/html/2508.14279v1)
- OpenLLM-Ro released the first Romanian foundation LLM (RoLlama, on Llama 2) and later Llama 3 / Mistral / Gemma-based variants, with Romanian benchmarks (translated academic sets, MT-Bench, a cultural benchmark); the state-of-the-art claims are the authors' own. — [OpenLLM-Ro technical report](https://arxiv.org/html/2405.07703v4), ["Vorbești Românește?"](https://arxiv.org/html/2406.18266v4)
- Cross-lingual robustness, mid-resource language (Czech) in AutoMin 2025 meeting QA: GPT-4o barely changed (7.74 to 7.69), while most small open models dropped by more than one point (Llama-3.1-8B 7.08 to 6.21). — [AutoMin 2025 findings](https://arxiv.org/html/2509.13814v1)
- Other Romanian evaluation resources that exist (not read in detail): MedQARo medical QA — [arXiv 2508.16390](https://arxiv.org/abs/2508.16390v3); an LLM diacritic-restoration comparison — [arXiv 2511.13182](https://arxiv.org/pdf/2511.13182); Romanian-first model families LLMic and Neurograf v1 — [arXiv 2501.07721](https://arxiv.org/pdf/2501.07721), [arXiv 2610.13134](https://arxiv.org/pdf/2610.13134)

### Inferences
- For formal Romanian with correct diacritics, agreement and administrative register, a current frontier or mid-tier proprietary model (Claude Opus 5.5 / Sonnet 5.5, GPT-6.x Sol/Astra, Gemini 4) is the low-risk choice; the example minutes in the prompt carry the register.
- Small open-weight models (8-32B class, including Romanian fine-tunes) are the risky option for this task: weaker Romanian grammar on GRILE and larger non-English degradation in AutoMin, on top of weaker long-context faithfulness. Running locally would also need hardware the NGO does not have; at the costs in section 6 the API is cheaper than any GPU.
- Mistral is attractive for EU hosting and price, but the only Romanian data point found (Mistral Small 24B at 38% on GRILE) is discouraging for the small tier; Mistral Large 4 would need the developer's own test.

### Gaps
- No Romanian evaluation of GPT-6.x, Claude 5.x, Gemini 4, Mistral Large 4, Gemma 3, Qwen 3 or current Llama models was found.
- No benchmark targets Romanian administrative register (formule de proces-verbal); the developer's own side-by-side test on 3-5 past meetings is the only reliable evidence.

## 6. Context-window and cost arithmetic (current prices, 2026-12-03)

### Takeaway
A 2-hour Romanian meeting is roughly 20,000 words, i.e. about 50k tokens on GPT/Gemini-style tokenizers and about 65k on the current Claude tokenizer; with examples and style guide it fits in one context on every current model. A three-call pipeline costs roughly $0.03-0.05 per PV on the cheapest models, $0.2-0.7 on mid-tier models and $1.2-2.9 on flagships, so even 8 meetings a month stays between about $0.30 and $25. Cost is not the constraint; quality is.

### Cited Findings
Volume anchors
- The ICSI meeting corpus has about 72 hours of meetings and about 795,000 words (about 11,000 words per recorded hour). — [LDC ICSI Meeting Transcripts](https://catalog.ldc.upenn.edu/LDC2004T04)
- English project-meeting transcripts in ELITR-Bench average about 20,000 tokens per hour-long meeting. — [AutoMin 2025 findings](https://arxiv.org/html/2509.13814v1)
- Claude tokenizer: "1M tokens is roughly 555k words ... on the current tokenizer (introduced with Claude Opus 4.7); models before it fit about 750k words in 1M tokens" (English; about 1.8 vs. 1.33 tokens per word). The current tokenizer "produces approximately 30% more tokens for the same text". — [Anthropic models overview](https://platform.claude.com/docs/en/about-claude/models/overview), [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- Tokenizer fertility by language (tokens per word, various tokenizers): English about 1.42, German about 1.95, Polish about 2.55 — [Occiglot EU tokenizer benchmark](https://occiglot.github.io/occiglot/posts/eu_tokenizer_perfomance/); a 25-language study puts English and Romance languages at about 1.2-1.7 and Slavic languages at 2.2-2.5 (search snippet) — [The Tokenizer Tax Across 25 European Languages](https://arxiv.org/pdf/2605.24718); a Romanian study found Romanian translations of English fables needed roughly 85% more tokens than the English originals with a standard multilingual vocabulary (search snippet) — [TF3-RO-50M](https://arxiv.org/pdf/2601.10410)

Context limits
- All current Claude models (Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5) have a 1M-token context window and 128K max output, at standard per-token pricing across the window; exception: Claude Haiku 5.5 charges 5x more ($0.50 / $2.50 instead of $0.10 / $0.50) for any request whose prompt exceeds 100,000 tokens. — [Anthropic models overview](https://platform.claude.com/docs/en/about-claude/models/overview), [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- OpenAI applies higher long-context rates above 272K input tokens on flagship models; Gemini 3.1 Pro Preview has a higher rate above 200k tokens. Neither threshold is reached by this workload. — [OpenAI pricing](https://developers.openai.com/api/docs/pricing), [Gemini API pricing](https://aistudio.google.com/docs/pricing)

Prices per million tokens (input / output; cached-input read)
- Anthropic: Claude Fable 5.2 $8 / $40 (cache hit $0.20); Claude Opus 5.5 $4 / $20 (cache hit $0.20); Claude Sonnet 5.5 $2 / $10 (cache hit $0.10); Claude Haiku 5.5 $0.10 / $0.50 for prompts up to 100k tokens (cache hit $0.01). Cache writes cost 1.25x base input (5-minute TTL) or 2x (1-hour TTL). Batch API is 50% off. No free tier; minimum credit purchase $5. — [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- OpenAI: gpt-6.2-astra $8 / $40 (cached $0.40); gpt-6.2-sol $2 / $10 (cached $0.10); gpt-6.1-terra $1 / $5 (cached $0.05); gpt-6-luna $0.10 / $0.50 (cached $0.01). Batch is 50% of standard; regional-processing (data residency) endpoints carry a 10% uplift. — [OpenAI pricing](https://developers.openai.com/api/docs/pricing)
- Google (Gemini API paid tier): Gemini 4 Carbon $4 / $20 (caching $0.20); Gemini 4 Neon $3 / $15; Gemini 4 Hydrogen $1.50 / $7.50; Gemini 3.8 Flash $0.75 / $3.75 until 31 Dec 2026, then $1.50 / $7.50 from 1 Jan 2027; Gemini 3.5 Flash-Lite $0.30 / $2.50. Batch is about 50% off. Free tier exists for Hydrogen and the Flash models but free-tier data is used to improve Google products. — [Gemini API pricing](https://aistudio.google.com/docs/pricing)
- Mistral: Mistral Large 4 $0.70 / $2.10 (cached $0.07); Mistral Small 4 $0.15 / $0.60; EU inference endpoints with regional data processing at +10%. — [Mistral docs pricing](https://docs.mistral.ai/inference/pricing?region=eu)

EU / GDPR-relevant facts
- Anthropic first-party API: `inference_geo` supports only "global" (default) and "us"; workspace geo (data at rest) is only "us". There is no EU-only option on the first-party API; EU regional/multi-region endpoints exist on Amazon Bedrock and Google Cloud at a 10% premium. Data residency is eligible for zero data retention. — [Anthropic data residency](https://platform.claude.com/docs/en/manage-claude/data-residency), [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing)
- Google tuning/serving for Gemini 3.x is available on an `eu` multi-region endpoint in Vertex. — [Google supervised tuning docs](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/gemini-supervised-tuning)

### Inferences
Planning assumptions (estimates, to be replaced by a real token count on one transcript):
- 9,000-11,000 words per meeting hour, so 2 h is about 20,000 words (1 h about 10,000; 3 h about 30,000).
- Romanian at about 2.0-2.5 tokens per word on GPT/Gemini/Mistral tokenizers (planning value 2.5) and about 30% more on current Claude models (planning value 3.2). Transcript of 2 h: about 50k tokens (GPT/Gemini) or about 65k (Claude); 3 h: about 75k or about 98k.
- Fixed prefix (instructions + style guide + template + glossary + 3 example PVs of about 1,500 words each): about 15k tokens (GPT/Gemini) or about 20k (Claude). Final PV of 1,500-2,000 words: about 5k-6.5k output tokens.
- Three-call pipeline (extract facts, write PV, check), transcript sent in each call: about 190k input + 20k output tokens (GPT/Gemini/Mistral) or about 240k input + 25k output (Claude), including reasoning tokens.

Estimated cost per PV (2-hour meeting, three calls, no caching) and per month at 8 meetings:
- Claude Fable 5.2: about $2.90 per PV, about $23 per month
- Claude Opus 5.5: about $1.45 per PV (about $1.05 with the transcript cached across the three calls), about $8-12 per month
- Claude Sonnet 5.5: about $0.73 per PV (about $0.52 cached), about $4-6 per month
- Claude Haiku 5.5: about $0.04 per PV while every call stays under 100k prompt tokens (about $0.18 if not), about $0.30 per month
- gpt-6.2-astra: about $2.30 per PV; gpt-6.2-sol about $0.58; gpt-6.1-terra about $0.29; gpt-6-luna about $0.03
- Gemini 4 Carbon about $1.16; Gemini 4 Hydrogen about $0.44; Gemini 3.8 Flash about $0.22 now and about $0.44 from January 2027; Gemini 3.5 Flash-Lite about $0.11
- Mistral Large 4 about $0.18; Mistral Small 4 about $0.04
- A single-call variant (transcript + prefix in, PV out) costs roughly 40% of the above (for example about $0.55 on Opus 5.5, about $0.28 on Sonnet 5.5).

Caching notes:
- With 8 meetings a month, caches (5 minutes or 1 hour) always expire between meetings, so caching the fixed examples/style guide across meetings saves nothing. What does pay is caching the transcript (and prefix) across the two or three calls made for the same meeting and across "regenerate" clicks; on Opus 5.5 that saves about $0.40 per PV.
- Put the transcript first in the prompt (it is both Anthropic's long-document advice and the cacheable prefix), then style guide/examples, then the per-call instruction last.
- On Haiku 5.5 keep every call under 100,000 prompt tokens (for 3-hour meetings, drop to one or two examples) or the price is 5x.
- If the user can wait, batch endpoints halve the price, but at these volumes the saving is cents.
- GDPR: use a paid API tier (not Google's free tier, whose data is used for product improvement); if EU-only processing is required, the options are Mistral's EU endpoint, Gemini via Vertex `eu`, Claude via Bedrock/Google Cloud EU endpoints, or OpenAI regional processing, each at about +10%.

### Gaps
- No measured tokens-per-word figure for Romanian on any current production tokenizer was found; the 2.5 / 3.2 planning values are extrapolations. The developer should run each provider's token-counting endpoint on one real transcript.
- Speech-rate anchors are from English corpora; no Romanian meeting-speech word-rate figure was found.
- Context-window sizes for current GPT-6.x and Gemini 4 models were not retrieved (only their long-context price thresholds).
- Mistral batch and free-tier terms, and data-processing-agreement details for all providers, were not checked.

## 7. Conventions of a Romanian "proces-verbal de ședință" (NGO / student association) and a default template

### Takeaway
There is no legally fixed model for an association's meeting minutes; the statute and the law govern, and practice converges on a stable skeleton: header (number, date, place, time, type, convocation), attendance and quorum, agenda, per-item discussion summary + decision + vote tally, tasks with responsible person and deadline, closing formula, signatures of chair and secretary. Register is impersonal, third person, past tense.

### Cited Findings
- No universal model: "fiecare proces-verbal urmeaza in primul rand prevederile statutului dumneavoastra si ale legii." Recommended content for an association's general assembly: "modalitatea de convocare, locul si data convocarii adunarii, ordinea de zi", "cine este prezent, cvorumul, cine este mandatat sa redacteze procesul-verbal al adunarii", and "Veti consemna ca s-a supus la vot fiecare punct al ordinii de zi si in ce proportii s-a votat." (legal forum answer from 2010, older source) — [avocatnet.ro forum](https://www.avocatnet.ro/forum/discutie_105018/schimbare-membri-ong.html)
- Generic Romanian template guidance: title "Proces verbal al ședinței din data de …"; number and date; place, time and type of meeting (ordinară / extraordinară / adunare generală); participants listed with function, absences as "Absent motivat: …"; "președinte de ședință" and "secretar" (the secretary drafts); numbered "Ordinea de zi"; each item written in third person, past tense, with formulas such as "S-a constatat că", "S-a hotărât ca", "Propunerea a fost amânată pentru …"; voting mode recorded ("unanimitate", "majoritate"); each decision gets "Responsabil: …" and a deadline "până la …"; separate opinions or objections noted; closing "Prezentul proces-verbal a fost redactat într-un exemplar și semnat de participanți."; signatures of chair and secretary on the last page. Drafting advice: "Consemnați faptele, nu impresiile."; "O decizie fără responsabil rămâne o intenție."; common mistakes are a missing responsible person or deadline and missing number/date/place. — [zarinacrm.ro model proces-verbal de ședință](https://www.zarinacrm.ro/model-proces-verbal-sedinta/)
- Board-meeting template (company-style, orientative): opening "Încheiat astăzi …"; "La ședință au participat membrii …"; "Au lipsit motivat …"; numbered agenda ending with "Diverse"; per item "s-a discutat despre …", the decision, and votes "pentru / împotrivă / abțineri" or approval "în unanimitate"; closing "Ședința s-a încheiat la ora …" and "Prezentul proces verbal s-a redactat în … exemplare"; signatures of president and secretary; the page states an archiving period of at least 10 years (the page's own claim, not verified against law). — [zarinacrm.ro model PV consiliu de administrație](https://www.zarinacrm.ro/model-proces-verbal-de-sedinta-al-consiliului-de-administratie/)
- An association template (federation of local-authority associations) uses a numbered agenda, puts the agenda itself to a vote first, and records each vote as unanimous or as counts for / against / abstentions (search snippet, .doc not fetched). — [ACoR model proces-verbal](https://site-vechi.acor.ro/wp-content/uploads/2025/05/7.-Proces-verbal.doc)
- Moldovan public-services templates for associations (different jurisdiction, same language) record each vote as "PRO / ÎMPOTRIVĂ / ABȚINUT" followed by "S-A HOTĂRÂT", and state that the minutes should include a summary of the interventions and the text of the decisions for each item (search snippet). — [ASP Moldova model proces-verbal asociații obștești](https://www.asp.gov.md/sites/default/files/servicii/e-servicii/formulare-tip/2/on/0_model_de_proces-verbal_pentru_asociatii_obstesti.pdf)
- Why dissent must be recordable: under OG 26/2000 general-assembly decisions can be challenged in court by members who did not attend or who voted against and asked for this to be recorded in the minutes (search snippet of a court case summary). — [legeaz.net case summary](https://legeaz.net/spete-civil/contestarea-hotararii-adunarii-generale-a-276-2010)

### Inferences
Default template to ship when the organisation supplies no examples (assembled from the sources above; wording is a proposal):

```
PROCES-VERBAL nr. {nr} / {data}
al ședinței {ordinare/extraordinare} a {Biroului de Conducere / Adunării Generale / departamentului …}

Data: {zz.ll.aaaa}   Ora începerii: {hh:mm}   Locul / platforma: {…}
Convocată de: {…}, prin {modalitatea de convocare}
Președinte de ședință: {…}      Secretar (redactor): {…}

Prezență: {n} din {total} membri cu drept de vot — cvorum {întrunit / neîntrunit}
Prezenți: {nume – funcție; …}
Absenți (motivat/nemotivat): {…}
Invitați: {…}

Ordinea de zi:
1. {…}
2. {…}
3. Diverse

Desfășurarea ședinței
1. {Titlul punctului 1}
   Discuții: {rezumat impersonal, la trecut: „S-a prezentat…", „S-a discutat…", „S-a propus…"}
   Hotărâre: {„S-a hotărât ca…" / „Punctul a fost amânat pentru…" / „Nu s-a luat o decizie."}
   Vot: {x} pentru, {y} împotrivă, {z} abțineri / unanimitate / nu s-a votat
   Sarcini: {sarcină} — Responsabil: {nume} — Termen: {zz.ll.aaaa}
2. …

Sinteza sarcinilor
| Nr. | Sarcină | Responsabil | Termen |

Opinii separate / obiecții consemnate la cerere: {…}
Următoarea ședință: {dată, dacă s-a stabilit}

Ședința s-a încheiat la ora {hh:mm}.
Prezentul proces-verbal a fost redactat de {secretar} în {n} exemplar(e).

Președinte de ședință,            Secretar,
{nume, semnătură}                 {nume, semnătură}
```

- Header fields (date, place, attendance, quorum, chair, secretary) should come from app data or a short form, not from the transcript; the LLM should leave them as placeholders if not supplied.
- For a student NGO's weekly board meeting the house style is probably lighter than this (no quorum sentence, bullets instead of paragraphs); the organisation's own past PVs override the default, and the default matters mainly for general assemblies, where votes and quorum have legal weight.
- Style rules worth stating explicitly in the prompt: impersonal reflexive past ("s-a hotărât"), full diacritics, dates as zz.ll.aaaa, sums with currency, names in full on first mention with role, no evaluative adjectives, no content that was not said.

### Gaps
- No Romanian source specific to student associations' minutes was found, and the consolidated text of OG 26/2000 was not read; nothing here is legal advice on what a general-assembly PV must contain for registration purposes.
- Most detailed public templates found are for companies, schools or Moldovan associations; their fit to a Romanian student NGO is by analogy.

## 8. How existing products implement "custom templates" for AI minutes; reusable open-source templates

### Takeaway
Every product examined implements house style as prompt content, not as a trained model: a named template made of context + sections + a per-section instruction, optionally auto-derived from sample notes. That is the design to copy; Meetily's open-source JSON template shape (name, description, sections with title and instruction) is a reasonable starting schema.

### Cited Findings
- Granola: a good template states the meeting's purpose and context, the desired length and style (e.g. "Include plenty of detail, quotes, numbers, and data wherever mentioned."), the sections (e.g. "Key discussion points", "Decisions made", "Action items") and specific questions inside a section; applying a different template regenerates the notes; the advice is to apply the template to a real meeting and refine. Templates (structure of the notes) are distinct from "recipes" (saved prompts run afterwards). — [Granola: customise notes with templates](https://docs.granola.ai/help-center/taking-notes/customise-notes-with-templates), [Granola blog on templates and recipes](https://www.granola.ai/blog/meeting-recipes-repeatable-formats)
- Fireflies: two creation paths, "Write Instructions" (template name + instruction prompt; "The more specific your instructions are, the better Fireflies can tailor the summary.") or "Upload Sample Notes" (paste or upload; Fireflies analyses them to learn "structure, writing style, tone, and formatting" and generates a template). The user previews the templated summary against the original before saving and can set it as default; the first custom template is free, further ones consume AI credits. — [Fireflies custom summary templates](https://guide.fireflies.ai/articles/7796555530-how-to-create-and-manage-custom-summary-templates)
- tl;dv: "Meeting Templates" define a note structure that is applied to every new meeting, with team templates and rules that pick a template by meeting title or participants (search snippet). — [tl;dv meeting templates help](https://intercom.help/tldv/en/articles/9670088-meeting-templates)
- Jamie: a template is a title plus section titles and descriptions, and each description is treated as a custom prompt (search snippet). — [Jamie custom notes templates](https://www.meetjamie.ai/changelog/custom-notes-templates)
- Notion AI Meeting Notes: free-text custom instructions can be added and set as the default for all new meetings (search snippet). — [Notion AI Meeting Notes help](https://www.notion.com/help/ai-meeting-notes)
- Meetily (open source, privacy-first, local): summary templates are JSON files with a name, a description and a `sections` array whose entries have a title and an instruction, loaded in the order custom, bundled, built-in; the built-in standard template covers Summary, Action Items, Key Decisions, Discussion Highlights. Details come from a third-party code walkthrough; sources conflict on whether custom templates are in the free Community Edition. — [Meetily repository](https://github.com/Zackriya-Solutions/meetily), [third-party walkthrough of Meetily's template system](https://instagit.com/Zackriya-Solutions/meetily/meetily-template-system-architecture-ai-summaries/), [Meetily standard meeting template](https://meetily.ai/templates/standard-meeting)

### Inferences
- Suggested data model for the app: `Template { name, organisation context, style guide text, sections[] { title, instruction, required? }, example minutes[] , glossary }`. The agenda supplied at click time generates the per-item sections; the template supplies the fixed sections (header, task table, closing formula) and the per-item instruction.
- Copy Fireflies' "derive from samples" flow as an onboarding step: feed 5-10 past PVs to the model once, ask it to write the style guide and section instructions, let a volunteer edit the result, and store it. Keep 2-5 of the PVs as verbatim examples as well, since a description of style is weaker than a sample of it.
- Copy the preview-then-save loop: show the generated PV next to the transcript quotes for each decision, so the editor can verify before export.

### Gaps
- No engineering blog post from these vendors describing their internal summarisation pipeline (chunking, verification passes, model choice) was found; only user-facing template documentation.
- Meetily's template JSON was not read from the official repository; verify the schema there before reusing it.

## 9. Evaluation: do generated minutes match the human-written ones?

### Takeaway
Do not rely on ROUGE or a single LLM "quality score". Use a small held-out set (5-8 past meetings) with an item-level checklist for recall and transcript-grounded precision, an LLM judge that looks for specific error types one at a time, and a blind side-by-side by two volunteers for style.

### Cited Findings
- In AutoMin 2025, GPT-based adequacy/fluency/grammaticality/relevance scores correlated only weakly with earlier manual judgments (best about 0.17), a chain-of-thought judge prompt did not help, the GPT judge favoured GPT-family outputs, and classical metrics mostly failed to separate systems (best correlations with human judgment about 0.5 for BARTScore and 0.3 for ROUGE-1). The organisers call for a new round of manual evaluation. — [AutoMin 2025 findings](https://arxiv.org/html/2509.13814v1)
- Automatic metrics sometimes reward hallucinations in meeting summaries. — [What's under the hood](https://arxiv.org/html/2404.11124v2)
- Error-type-specific LLM judging works better than one holistic judge: one GPT-4 instance per error type raised detection accuracy by at least 13.5% over a single instance and cut false negatives from about 30% to about 3.4%. — [What's Wrong? Refining Meeting Summaries with LLM Feedback](https://arxiv.org/html/2407.11919v1)
- A multi-LLM, error-type-based evaluator for meeting summaries reports strong agreement with humans (average Spearman about 0.76 on 50 summaries; search snippet), with human inter-annotator agreement of about 0.83 for omission and 0.82 for hallucination. — [Is my Meeting Summary Good? Estimating Quality with a Multi-LLM Evaluator](https://arxiv.org/pdf/2411.18444)
- A reference-free LLM metric with seven dimensions (factuality, completeness, relevance, etc.) reports balanced accuracy of at least 89% against human annotations. — [Re-FRAME / P-MESA](https://arxiv.org/html/2509.15901v2)
- Human minutes of the same meeting differ: the ELITR corpus deliberately includes several independently written minutes per meeting. — [ELITR Minuting Corpus](https://aclanthology.org/2022.lrec-1.340)
- Vendor process advice: establish a baseline with evals on representative examples before changing prompts, and compare on held-out examples. — [OpenAI model optimization guide](https://developers.openai.com/api/docs/guides/model-optimization)

### Inferences
- Minimal test protocol: (1) hold out 5-8 past meetings that have both transcript and human PV and are never used as prompt examples; (2) from each human PV, hand-build a checklist of atomic items: decisions, vote tallies, tasks with owner and deadline, sums, dates, names; (3) recall = share of checklist items present and correct in the generated PV (critical items weighted double); (4) precision = share of decisions/tasks/numbers in the generated PV that a reviewer (or a judge model given the transcript) can support with a transcript quote; anything unsupported counts as a hallucination; (5) style: two volunteers see human and generated PV unlabelled and rate register, structure and "would sign after light edits" on a 1-5 scale; (6) track edit effort in production (time to approve, or character edit distance between generated and final PV).
- Use a judge model from a different vendor than the generator, and ask one narrow question per call (missing decision? wrong number? wrong person?), since holistic scores and same-family judges are biased.
- Because human PVs disagree with each other, a generated PV that omits something the human omitted is not a failure; score against the checklist plus transcript, not against text overlap.
- With 5-8 meetings, differences of a few percentage points between prompts or models are noise; look for consistent item-level failures instead.

### Gaps
- No published rubric specific to formal minutes (as opposed to summaries) with validated human agreement was found.
- The multi-LLM evaluator paper was not read in full; its figures are from search snippets.

## 10. Bottom line: recommended pipeline for the "Transform into minutes" button, and what to collect from the organisation

### Takeaway
Do not fine-tune. Build a two- or three-call prompt pipeline on a strong long-context model with the whole transcript in context: extract quoted facts tagged by agenda item, write the PV from those facts in the house style shown by 2-5 real past PVs plus a style guide and glossary, then run one check pass and mark anything unverified for the human editor. Expected cost is about $0.5-1.5 per PV on a strong model, a few cents on a cheap one.

### Cited Findings (the load-bearing facts behind the recommendation)
- Hosted fine-tuning is closing or narrow: OpenAI fine-tuning is "closed to new users", with new training jobs for existing customers only until 15 December 2026 — [OpenAI pricing](https://developers.openai.com/api/docs/pricing), [OpenAI model optimization guide](https://developers.openai.com/api/docs/guides/model-optimization); Anthropic's first-party API offers none — [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing); Google offers it only for Gemini Flash-family and 2.5 models — [Google supervised tuning docs](https://docs.cloud.google.com/gemini-enterprise-agent-platform/models/gemini-supervised-tuning)
- Vendor guidance favours examples in the prompt: "Include 3–5 examples for best results", long documents at the top, query at the end, quote-first grounding. — [Anthropic prompting best practices](https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/claude-prompting-best-practices)
- Prompted long-context LLMs beat fine-tuned and small-context systems in the latest minuting shared task. — [AutoMin 2025 findings](https://arxiv.org/html/2509.13814v1)
- Separating fact extraction from writing, under an outline, cuts hallucination and omission versus single-pass summarisation. — [Re-FRAME](https://arxiv.org/html/2509.15901v2)
- One targeted review pass helps; many rounds degrade. — [What's Wrong?](https://arxiv.org/html/2407.11919v1)
- Chunk-and-merge pipelines hurt faithfulness relative to full-context input. — [Positional bias of faithfulness](https://arxiv.org/html/2410.23609v2), [Context-aware hierarchical merging](https://arxiv.org/html/2502.00977v2)
- Products implement house style as templates and sample-derived instructions, not tuned models. — [Fireflies custom summary templates](https://guide.fireflies.ai/articles/7796555530-how-to-create-and-manage-custom-summary-templates), [Granola templates](https://docs.granola.ai/help-center/taking-notes/customise-notes-with-templates)
- All current Claude models take 1M tokens of context, so a 1-3 hour transcript plus examples fits in a single call; Opus 5.5 is $4 / $20 and Sonnet 5.5 $2 / $10 per million tokens. — [Anthropic models overview](https://platform.claude.com/docs/en/about-claude/models/overview), [Anthropic pricing](https://platform.claude.com/docs/en/about-claude/pricing)

### Inferences
Recommended pipeline (all steps are prompt calls; "model" = one strong long-context model such as Claude Opus 5.5 or Sonnet 5.5, GPT-6.2 Sol, or Gemini 4 Carbon, chosen by the developer's own side-by-side test on Romanian):

0. Inputs gathered by the app before the click: agenda (ordered list), meeting metadata (date, time, place/platform, type), attendee list with roles (present/absent), chair and secretary, the organisation's template (style guide + section instructions), 2-5 example PVs, glossary (member names and nicknames, departments, acronyms, recurring projects, partners). Raw transcript with timestamps if available.
1. Call 1, extract (transcript in context, agenda + glossary + attendee list, no style examples): output JSON facts, each with `agenda_item` (or "Diverse"), `type` (decizie, vot, sarcină, termen, sumă/cifră, informare, propunere respinsă/amânată), normalised text, `responsabil` (only if explicit, else null), `termen`, and a verbatim `citat` from the transcript with timestamp. Instruct: map misrecognised names/acronyms to the glossary; never infer vote tallies; mark uncertainty.
2. Code check (no LLM): verify each `citat` occurs in the transcript (fuzzy match); drop or flag facts whose quote is not found; flag agenda items with zero facts.
3. Call 2, write (transcript still in context and cached; style guide + template + example PVs in `<example>` tags; facts JSON; metadata): produce the PV section by section in agenda order, using only the extracted facts for decisions, votes, tasks, sums and dates, and the transcript only for the short discussion summary; unresolved fields rendered as "[de verificat: …]"; header fields taken from metadata, never invented.
4. Call 3, check (optional but recommended; ideally a narrower prompt per error type, or a different model): compare the draft with the facts and transcript; list unsupported statements, numbers/dates/names that differ from quotes, and extracted decisions or tasks missing from the draft; apply fixes once. Do not loop.
5. UI: show the PV with a side panel of decisions/tasks, each linked to its transcript quote/timestamp; highlight "[de verificat]" markers; a human approves and edits before export. Store the final edited PV as a future example and as evaluation data.

Design choices and their reasons:
- Whole transcript in every call instead of chunking: fits the context, avoids merge-induced errors, and lets the model catch returns to earlier agenda items. Fallback for very cheap models: Claude Haiku 5.5 or gpt-6-luna for the extraction call only, strong model for writing.
- Agenda as the outline, with a "Diverse" bucket; if a discussed topic is not on the agenda, list it there rather than drop it.
- Examples: full past PVs (not excerpts), 2-5, preferably of the same meeting type; when the archive exceeds what is worth sending, choose by meeting type/agenda similarity. Transcript-PV pairs are not needed in the prompt (a pair costs 50-65k tokens); keep pairs for evaluation.
- Start with a single-call version (transcript + template + examples, PV out, with quotes requested first) as the baseline; add the extraction and check calls only if the evaluation shows missed or unsupported decisions. The staged version is the expected end state for 2-3 hour meetings.
- No diarization at first: attendee list + "name only when explicit" rule + "[responsabil neclar]" markers; revisit if reviewers keep fixing owners.

What to collect from the organisation:
- 10-15 past human-written PVs (as many as exist up to about 50): 2-5 become prompt examples, the rest feed the style guide and later retrieval. Prefer ones the board considers "good".
- 5-8 meetings with both recording/transcript and the human PV, held out for evaluation.
- A glossary: full member list with roles, nicknames and usual ASR misspellings; departments; acronyms; recurring events/projects; partner and sponsor names; typical money units.
- The house template: fixed header, section order, how votes and tasks are written, closing formula, who signs; plus do/don't rules (level of detail per item, whether names of proposers are recorded, whether discussions are summarised or only decisions).
- Statute rules that affect content: quorum, majority needed, which meetings need formal vote tallies and signatures.
- A named reviewer per meeting (the secretary) who approves the PV; and consent/notice for recording and processing members' voices and names with a third-party API (GDPR), using a paid API tier.

### Gaps
- The recommendation has not been tested on Romanian meeting data; model choice (Claude vs. GPT vs. Gemini vs. Mistral Large) must be settled by the developer's own 5-8 meeting evaluation.
- No evidence was found on how much each added stage (extraction, code check, checker call) improves minutes specifically for frontier models released in 2026; the staged design follows 2024-2025 studies done with GPT-4-class models.
- GDPR specifics (legal basis for recording, data-processing agreements, retention) were not researched here.

