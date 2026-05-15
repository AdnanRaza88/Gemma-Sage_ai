# Gemma-Sage — The Adaptive Offline AI Learning OS

A futuristic emotionally intelligent AI education platform powered by Gemma models. Adapts to the user's psychology, age, and learning intent. Feels like Apple Vision Pro met a living AI consciousness.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port configured by workflow)
- `pnpm --filter @workspace/gemma-sage run dev` — run the frontend
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string
- Required env: `AI_INTEGRATIONS_GEMINI_BASE_URL`, `AI_INTEGRATIONS_GEMINI_API_KEY` — auto-set by Replit AI Integrations

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React + Vite, Tailwind CSS v4, Framer Motion, Wouter, React Query
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- AI: Gemini via Replit AI Integrations (gemini-2.5-flash for chat, gemini-2.5-flash-image for visuals)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `lib/api-spec/openapi.yaml` — single source of truth for all API contracts
- `lib/db/src/schema/` — Drizzle ORM schema (conversations, messages, profiles, sessions, models)
- `artifacts/api-server/src/routes/` — Express route handlers (gemini, profile, sessions, models, analytics)
- `artifacts/gemma-sage/src/` — React frontend (pages, components, hooks)
- `lib/integrations-gemini-ai/` — Gemini AI client + image generation + batch utilities

## Architecture decisions

- **Psychological learning engine via system prompts**: Each of the 3 modes (Learn, Build, Kids) has a distinct system prompt that controls AI behavior. Learn mode uses hints and visual breakdowns, Build mode gives direct answers fast, Kids mode uses storytelling and encouragement.
- **SSE streaming for AI responses**: The chat endpoint streams via Server-Sent Events. The frontend uses raw fetch + ReadableStream (not generated hooks) because Orval can't type-generate SSE responses.
- **Gemini as local-first proxy**: Uses Replit AI Integrations for Gemma-class Gemini models. Architecture is designed so the AI provider can be swapped for a local llama.cpp endpoint.
- **Model manager is UX-first**: The 5 Gemma model variants are stored in the DB and managed via API. Download simulation is included for the hackathon demo.
- **Single profile pattern**: Only one profile row exists per install. Treated as an "OS user" — not multi-user.

## Product

- **Onboarding**: Stepped form collecting name, age, gender, learning style, language, and preferred mode
- **Home Dashboard**: Central glowing AI orb, mode selector (Learn/Build/Kids), analytics streak, recent sessions, active model badge
- **AI Chat**: Streaming responses, Mermaid.js diagram rendering, voice input/output, mode switching
- **Model Manager**: 5 Gemma model cards with download progress simulation and model switching
- **Learning Analytics**: Streak tracking, total sessions/time/topics, mode breakdown
- **Session Tracking**: Each learning session is recorded with topic, mode, duration, and rating

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

- The `conversations` and `messages` tables from the Gemini integration template use non-`Table` suffixed names (`conversations`, `messages` — not `conversationsTable`, `messagesTable`)
- Always run `pnpm --filter @workspace/api-spec run codegen` after OpenAPI spec changes
- `@google/genai` must be in api-server's direct dependencies (not just in the integrations-gemini-ai lib)
- SSE streaming endpoint — do NOT use the generated `useSendGeminiMessage` hook on the frontend; use raw fetch

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
- Gemini integration docs: `.local/skills/ai-integrations-gemini/SKILL.md`
