---
id: ADR-0020
title: In-memory rate limit per server process
status: accepted
tags: [routing, conventions]
date: 2026-12-01
source: spec 2026-12-01-124709-assessment-api (F4); PROJECT-SPEC.md NFR-10, §6 (Przepływ żądania), §7
superseded_by:
---

# ADR-0020 — In-memory rate limit per server process

## Decision

Enforce the request limit of NFR-10 inside the Route Handler with a fixed-window counter kept in the memory of the server process, keyed by the client IP taken from the first entry of the `x-forwarded-for` request header. No new dependency and no shared store.

## Why

- NFR-10 asks for 30 requests per minute per IP on `/api/route/assess`; `PROJECT-SPEC.md` names no store and no hosting. The MVP runs as one Node.js process (`next start`), where a counter in memory is enough.
- `NextRequest` has no `ip` property since Next.js 15 — the value comes from the hosting provider (`node_modules/next/dist/docs/01-app/02-guides/upgrading/version-15.md:614`). The Next.js server sets `x-forwarded-for` from the socket address when no proxy has set it (`node_modules/next/dist/server/base-server.js:604`), so the header is always present under `next start`.
- Next.js documents the check as a function called at the start of the handler that answers 429 (`node_modules/next/dist/docs/01-app/02-guides/backend-for-frontend.md:832-848`).

## Rejected

- A shared store (Redis, a hosted rate-limit service) — a new dependency and an account for a demo that runs on one process.
- A rate-limit package — a fixed window is a `Map` and a timestamp.
- A limit in `proxy.ts` for every route — NFR-10 limits one endpoint.

## Consequences

- Each server instance counts separately and the counts reset on restart (`node_modules/next/dist/docs/01-app/02-guides/backend-for-frontend.md:866`). A deployment on more than one instance or on serverless functions, where handlers share no data between requests (same file, `:973-977`), needs a shared store or the host's rate limiting — that is a new ADR that supersedes this one.
- Behind a reverse proxy the proxy must set `x-forwarded-for`; a client that reaches the server directly can send its own header value, which is accepted for the MVP.
- The limiter takes the limit, the window and the clock as arguments, so its tests do not wait.

## Details

- Window: 60 s, starting with the first request of an IP; at most 30 requests in it, the 31st is answered `RATE_LIMITED` (HTTP 429) in the error format of `PROJECT-SPEC.md` §7. Every request to the endpoint counts, valid or not, and the limit is checked before the body is read.
- A request without the header is counted under one shared key.
- Expired windows are removed when they are next read, so the map does not grow without bound.
- Code: `src/app/api/_lib/rateLimit.ts` (ADR-0019); used by `src/app/api/route/assess/route.ts` only.

## Check

- `git grep --untracked -nE 'x-forwarded-for' -- src` prints only `src/app/api/_lib/rateLimit.ts` and its test.

## Changelog

- 2026-12-01 — proposed — drafted by the agent for spec 2026-12-01-124709-assessment-api.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski (demo SDD)
