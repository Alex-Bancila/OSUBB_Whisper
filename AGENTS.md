## Project

Live Romanian transcription of OSUBB meetings. The repository is a skeleton; Stage 1 is not built yet.

- Use the vocabulary in `CONTEXT.md` (Meeting, Transcript, Operator, Pause, Gap, Speaker label, Correction, Export) in code, tests and UI text. The UI is in Romanian.
- `docs/stage-1-plan.md` holds the agreed decisions and work packages. `docs/adr/` holds decisions that are hard to reverse. Do not contradict either without asking.
- `docs/stage-1-technical-notes.md` holds vendor facts checked on 2026-12-04, what still needs a live test, and proposals that are not yet agreed.
- Audio never reaches our server or database (ADR 0001). Only text is stored.
- Deployed to Cloudflare Workers through `@opennextjs/cloudflare`: Node.js runtime only, no `proxy.ts`, no Cache Components or `'use cache'`, no revalidation (read-only static cache).
- Supabase: publishable key in the browser only; every table gets Row Level Security and explicit grants in the same migration.
- Secrets live in `.env.local` and `.dev.vars`, which are not committed.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
