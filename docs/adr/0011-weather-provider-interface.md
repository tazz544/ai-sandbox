---
id: ADR-0011
title: External data behind the WeatherProvider interface
status: accepted
tags: [data, structure]
date: 2026-12-01
source: PROJECT-SPEC.md §6, §8 (Źródła danych)
superseded_by:
---

# ADR-0011 — External data behind the WeatherProvider interface

## Decision

All weather data is read on the server through the `WeatherProvider` interface in `src/infrastructure/weather/`; `MockWeatherProvider` serves the scenarios from `fixtures/scenarios/` for the demo mode and the tests.

## Why

- The free public sources can be replaced or mocked without touching the domain or the UI (`PROJECT-SPEC.md` §8).
- The demo and the tests must not depend on the network or on the current weather.

## Consequences

- No code outside `src/infrastructure/` calls a weather or geocoding API; the browser calls only this application's route handlers. No API key ever reaches the client (NFR-10).
- Implementations: `OpenMeteoProvider` (model forecast), `AviationWeatherProvider` (METAR/TAF), `MockWeatherProvider`.
- The mock is selected with `WEATHER_PROVIDER=mock` or the URL switch `?scenario=<name>`.
- Route handler integration tests and the E2E test run on `MockWeatherProvider` (NFR-09).
- Caching, timeouts and retries of the external calls follow `PROJECT-SPEC.md` §8 (Cache i limity).

## Changelog

- 2026-12-01 — proposed — drafted by the agent from `PROJECT-SPEC.md` §6 and §8, on the developer's request to align the ADRs with it.
- 2026-12-01 — accepted — consent: Krzysztof Drozdowski.
