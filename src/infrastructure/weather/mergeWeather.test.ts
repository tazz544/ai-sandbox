import { describe, expect, it } from "vitest";
import type { FlightParams, PointWeather } from "@/domain/types";
import type { MetarReport, TafReport } from "./aviationWeatherReports";
import { mergeWeather } from "./mergeWeather";

const flight: FlightParams = {
  departureTimeUtc: "2026-12-02T07:30:00.000Z",
  cruiseSpeedKt: 100,
  cruiseAltitudeFtAgl: 1000,
};

const modelAtA: PointWeather = {
  visibilityM: 7000,
  ceilingFtAgl: "NONE",
  ceilingEstimated: true,
  windSpeedKt: 10,
  windDirectionDeg: 200,
  windGustKt: 14,
  tempAtCruiseC: 8,
  freezingLevelFtAmsl: 9000,
  capeJkg: 0,
  weatherCode: 0,
  isDay: true,
  source: "MODEL",
  validTimeUtc: "2026-12-02T08:00:00.000Z",
};

const tafCovering: TafReport = {
  icao: "EPWR",
  raw: "TAF EPWR COVERING",
  issuedAtUtc: "2026-12-02T06:00:00.000Z",
  periods: [
    {
      fromUtc: "2026-12-02T07:00:00.000Z",
      toUtc: "2026-12-02T11:00:00.000Z",
      visibilityM: 4000,
      ceilingFtAgl: 1800,
      windSpeedKt: 12,
      windDirectionDeg: 210,
      windGustKt: 18,
      weatherCode: null,
      change: "BASE",
    },
  ],
};

describe("FR-04 merge model METAR TAF", () => {
  it("FR-04: TAF covering ETA applies more restrictive values and MERGED source with raw TAF", () => {
    const merged = mergeWeather(
      modelAtA,
      {
        role: "A",
        etaUtc: "2026-12-02T08:20:00.000Z",
        now: new Date("2026-12-02T07:00:00.000Z"),
        flight,
      },
      null,
      tafCovering,
    );
    expect(merged.visibilityM).toBe(4000);
    expect(merged.ceilingFtAgl).toBe(1800);
    expect(merged.ceilingEstimated).toBe(false);
    expect(merged.source).toBe("MERGED");
    expect(merged.raw).toBe("TAF EPWR COVERING");
  });

  it("FR-04: TAF not covering ETA keeps model values and MODEL source", () => {
    const merged = mergeWeather(
      modelAtA,
      {
        role: "A",
        etaUtc: "2026-12-02T15:00:00.000Z",
        now: new Date("2026-12-02T07:00:00.000Z"),
        flight,
      },
      null,
      tafCovering,
    );
    expect(merged.visibilityM).toBe(7000);
    expect(merged.source).toBe("MODEL");
  });

  it("FR-04: TEMPO visibility is not merged as the base point value", () => {
    const tafWithTempo: TafReport = {
      ...tafCovering,
      periods: [
        {
          fromUtc: "2026-12-02T07:00:00.000Z",
          toUtc: "2026-12-02T11:00:00.000Z",
          visibilityM: 6000,
          ceilingFtAgl: "NONE",
          windSpeedKt: 10,
          windDirectionDeg: 200,
          windGustKt: 14,
          weatherCode: null,
          change: "BASE",
        },
        {
          fromUtc: "2026-12-02T08:00:00.000Z",
          toUtc: "2026-12-02T09:00:00.000Z",
          visibilityM: 1000,
          ceilingFtAgl: 500,
          windSpeedKt: 10,
          windDirectionDeg: 200,
          windGustKt: 30,
          weatherCode: null,
          change: "TEMPO",
        },
      ],
    };
    const merged = mergeWeather(
      modelAtA,
      {
        role: "A",
        etaUtc: "2026-12-02T08:20:00.000Z",
        now: new Date("2026-12-02T07:00:00.000Z"),
        flight,
      },
      null,
      tafWithTempo,
    );
    expect(merged.visibilityM).not.toBe(1000);
    expect(merged.visibilityM).toBe(6000);
    expect(merged.tempo?.visibilityM).toBe(1000);
  });

  it("FR-04: fresh METAR at A within 60 min before departure replaces forecast at point A", () => {
    const metar: MetarReport = {
      icao: "EPWR",
      raw: "METAR EPWR FRESH",
      observationTimeUtc: "2026-12-02T06:30:00.000Z",
      visibilityM: 3000,
      ceilingFtAgl: 800,
      windSpeedKt: 12,
      windDirectionDeg: 190,
      windGustKt: 22,
      weatherCode: null,
    };
    const merged = mergeWeather(
      modelAtA,
      {
        role: "A",
        etaUtc: "2026-12-02T08:00:00.000Z",
        now: new Date("2026-12-02T07:00:00.000Z"),
        flight,
      },
      metar,
      tafCovering,
    );
    expect(merged.visibilityM).toBe(3000);
    expect(merged.ceilingFtAgl).toBe(800);
    expect(merged.windGustKt).toBe(22);
    expect(merged.source).toBe("METAR");
    expect(merged.raw).toBe("METAR EPWR FRESH");
  });

  it("FR-04: stale METAR or departure beyond 60 min keeps forecast values", () => {
    const staleMetar: MetarReport = {
      icao: "EPWR",
      raw: "METAR OLD",
      observationTimeUtc: "2026-12-02T05:55:00.000Z",
      visibilityM: 3000,
      ceilingFtAgl: 800,
      windSpeedKt: 12,
      windDirectionDeg: 190,
      windGustKt: 22,
      weatherCode: null,
    };
    const withStale = mergeWeather(
      modelAtA,
      {
        role: "A",
        etaUtc: "2026-12-02T08:00:00.000Z",
        now: new Date("2026-12-02T07:00:00.000Z"),
        flight,
      },
      staleMetar,
      tafCovering,
    );
    expect(withStale.source).toBe("MERGED");

    const lateDeparture: FlightParams = {
      ...flight,
      departureTimeUtc: "2026-12-02T09:00:00.000Z",
    };
    const withLate = mergeWeather(
      modelAtA,
      {
        role: "A",
        etaUtc: "2026-12-02T10:00:00.000Z",
        now: new Date("2026-12-02T07:00:00.000Z"),
        flight: lateDeparture,
      },
      staleMetar,
      tafCovering,
    );
    expect(withLate.source).toBe("MERGED");
    expect(withLate.visibilityM).toBe(4000);
  });
});
