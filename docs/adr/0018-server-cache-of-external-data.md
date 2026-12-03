---
id: ADR-0018
title: Server cache of external data with the Next.js cache directive
status: accepted
tags: [data]
date: 2026-12-01
source: spec 2026-12-01-124706-weather-providers (P3); PROJECT-SPEC.md §8 (Cache i limity); ADR-0011
superseded_by:
---

# ADR-0018 — Server cache of external data with the Next.js cache directive

## Decision

Cache the responses of external APIs on the server with the Next.js `'use cache'` directive and `cacheLife()`, in small request functions under `src/infrastructure/` whose arguments are the cache key. Send every external request through one helper, `fetchExternalJson` in `src/infrastructure/`, which applies the 5 s timeout and the single retry after 500 ms of `PROJECT-SPEC.md` §8.

## Why

- ADR-0011 says that caching, timeouts and retries follow `PROJECT-SPEC.md` §8, which gives the lifetimes and the keys but not the mechanism. No accepted ADR names one.
- Cache Components are enabled (`next.config.ts`: `cacheComponents: true`), and the installed Next.js docs move `fetch` caching to `'use cache'` + `cacheLife()` (`node_modules/next/dist/docs/01-app/02-guides/migrating-to-cache-components.md:344-350`). A Route Handler uses it through a helper function (`01-getting-started/15-route-handlers.md:144`).
- No new dependency, and no hand-written store to test and maintain.

## Rejected

- A hand-written in-memory store (a `Map` with expiry times) — it rebuilds what the framework provides.
- The `fetch` options `cache: 'force-cache'` and `next: { revalidate }` — they keep working (`migrating-to-cache-components.md:47`), but the installed docs replace them with `'use cache'` when Cache Components are enabled.
- `unstable_cache`, or a cache dependency (an LRU package, Redis).

## Consequences

- The cache is the default in-memory store of one server instance: it is empty after a restart or a new deployment and is not shared between serverless instances (`03-api-reference/01-directives/use-cache.md:245-261`). That is enough for the demo; a shared store (`'use cache: remote'`, `cacheHandlers`) is a later decision.
- The cache key is the build id, the function and its serializable arguments (`use-cache.md:79-88`): a cached function takes only the key — a request URL or a station code — never a function or a class instance, and it reads no request data (`cookies()`, `headers()`).
- Lifetimes: the lifetime of `PROJECT-SPEC.md` §8 is the `expire` value of `cacheLife()` (after it the next request waits for fresh data); `revalidate` is set below it, because it must be shorter than `expire` (`03-api-reference/04-functions/cacheLife.md:108-129`).
- `cacheLife()` throws outside the Next.js runtime (`node_modules/next/dist/server/use-cache/cache-life.js:16-31`): code that uses a cached function receives it as a parameter, so unit tests pass a fake; the reuse of a cached response is checked through a running route handler, not by a unit test.
- No `fetch()` to an external host outside `fetchExternalJson`.

## State

- Nothing is implemented yet. Three points are not settled by the installed docs and are checked by the first task that uses the directive (spec `2026-12-01-124706-weather-providers`, Q12): a cached function called from a `POST` Route Handler, a cached function that throws, and `AbortSignal.timeout()` inside a cached function.

## Details

- Lifetimes and keys: `PROJECT-SPEC.md` §8 — model forecast 15 min (coordinates rounded to 0.05° + hour), METAR 5 min, TAF 30 min.
- Timeout: `fetch(url, { signal: AbortSignal.timeout(5000) })`.
- Applies to the weather sources (`src/infrastructure/weather/`) and to geocoding (`src/infrastructure/geocoding/`).

## Check

- `git grep --untracked -nE '\bfetch\(' -- src/infrastructure ':!src/infrastructure/fetchExternalJson.ts' ':!*.test.ts'` prints nothing.

## Changelog

- 2026-12-01 — proposed — drafted by the agent for spec 2026-12-01-124706-weather-providers.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski (demo SDD)
