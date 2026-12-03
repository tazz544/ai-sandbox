import type { FlightParams, PointWeather } from "@/domain/types";
import type {
  MetarReport,
  TafPeriod,
  TafReport,
} from "./aviationWeatherReports";
import { periodToTempo, tafPeriodCoveringEta } from "./aviationWeatherReports";

export type MergePointRole = "A" | "B" | "ROUTE";

export interface MergeContext {
  role: MergePointRole;
  etaUtc: string;
  now: Date;
  flight: FlightParams;
}

function minVisibility(a: number | null, b: number | null): number | null {
  if (a === null) {
    return b;
  }
  if (b === null) {
    return a;
  }
  return Math.min(a, b);
}

function mergeCeiling(
  a: number | "NONE" | null,
  b: number | "NONE" | null,
): number | "NONE" | null {
  if (a === null) {
    return b;
  }
  if (b === null) {
    return a;
  }
  if (a === "NONE") {
    return b;
  }
  if (b === "NONE") {
    return a;
  }
  return Math.min(a, b);
}

function maxNumber(a: number | null, b: number | null): number | null {
  if (a === null) {
    return b;
  }
  if (b === null) {
    return a;
  }
  return Math.max(a, b);
}

function mergePhenomenaCode(
  model: number | null,
  taf: number | null,
): number | null {
  if (taf !== null && taf >= 56) {
    return taf;
  }
  return model;
}

function applyTafBase(
  model: PointWeather,
  taf: TafPeriod,
  raw: string,
): PointWeather {
  return {
    ...model,
    visibilityM: minVisibility(model.visibilityM, taf.visibilityM),
    ceilingFtAgl: mergeCeiling(model.ceilingFtAgl, taf.ceilingFtAgl),
    ceilingEstimated: false,
    ceilingEstimate: undefined,
    windSpeedKt: maxNumber(model.windSpeedKt, taf.windSpeedKt),
    windDirectionDeg: taf.windDirectionDeg ?? model.windDirectionDeg,
    windGustKt: maxNumber(model.windGustKt, taf.windGustKt),
    weatherCode: mergePhenomenaCode(model.weatherCode, taf.weatherCode),
    source: "MERGED",
    raw,
  };
}

function applyMetar(model: PointWeather, metar: MetarReport): PointWeather {
  return {
    ...model,
    visibilityM: metar.visibilityM ?? model.visibilityM,
    ceilingFtAgl: metar.ceilingFtAgl ?? model.ceilingFtAgl,
    ceilingEstimated: false,
    ceilingEstimate: undefined,
    windGustKt: metar.windGustKt ?? model.windGustKt,
    weatherCode: mergePhenomenaCode(model.weatherCode, metar.weatherCode),
    source: "METAR",
    raw: metar.raw,
  };
}

function metarApplies(context: MergeContext, metar: MetarReport): boolean {
  if (context.role !== "A") {
    return false;
  }
  const departure = Date.parse(context.flight.departureTimeUtc);
  const now = context.now.getTime();
  const obs = Date.parse(metar.observationTimeUtc);
  const minsToDeparture = (departure - now) / 60_000;
  const metarAgeMin = (now - obs) / 60_000;
  return minsToDeparture <= 60 && minsToDeparture >= 0 && metarAgeMin < 60;
}

export function mergeWeather(
  model: PointWeather,
  context: MergeContext,
  metar: MetarReport | null,
  taf: TafReport | null,
): PointWeather {
  if (metar && metarApplies(context, metar)) {
    return applyMetar(model, metar);
  }

  if (!taf || context.role === "ROUTE") {
    return model;
  }

  const { base, tempo } = tafPeriodCoveringEta(taf, context.etaUtc);
  if (!base) {
    return model;
  }

  let merged = applyTafBase(model, base, taf.raw);
  if (tempo) {
    merged = { ...merged, tempo: periodToTempo(tempo) };
  }
  return merged;
}
