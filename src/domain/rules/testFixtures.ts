import type { FlightParams, PointWeather, SamplePoint } from "@/domain/types";

export const baselineFlight: FlightParams = {
  departureTimeUtc: "2026-12-02T07:30:00.000Z",
  cruiseSpeedKt: 100,
  cruiseAltitudeFtAgl: 1000,
};

export function baselineWeather(
  overrides: Partial<PointWeather> = {},
): PointWeather {
  return {
    visibilityM: 9999,
    ceilingFtAgl: "NONE",
    ceilingEstimated: false,
    windSpeedKt: 5,
    windDirectionDeg: 0,
    windGustKt: 8,
    tempAtCruiseC: 10,
    freezingLevelFtAmsl: 8000,
    capeJkg: 0,
    weatherCode: 0,
    isDay: true,
    source: "MODEL",
    validTimeUtc: "2026-12-02T08:00:00.000Z",
    ...overrides,
  };
}

export function samplePointAtKm(
  index: number,
  distanceFromStartKm: number,
): SamplePoint {
  return {
    lat: 51,
    lon: 16,
    index,
    distanceFromStartKm,
    etaUtc: "2026-12-02T08:00:00.000Z",
  };
}
