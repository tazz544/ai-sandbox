import {
  fetchMetar,
  fetchTaf,
  type CachedResponse,
} from "@/infrastructure/weather/cachedRequests";
import type { PointWeatherTempo } from "@/domain/types";

const METAR_BASE = "https://aviationweather.gov/api/data/metar";
const TAF_BASE = "https://aviationweather.gov/api/data/taf";

export type FetchMetar = (url: string) => Promise<CachedResponse>;
export type FetchTaf = (url: string) => Promise<CachedResponse>;

export interface MetarReport {
  icao: string;
  raw: string;
  observationTimeUtc: string;
  visibilityM: number | null;
  ceilingFtAgl: number | "NONE" | null;
  windSpeedKt: number | null;
  windDirectionDeg: number | null;
  windGustKt: number | null;
  weatherCode: number | null;
}

export interface TafPeriod {
  fromUtc: string;
  toUtc: string;
  visibilityM: number | null;
  ceilingFtAgl: number | "NONE" | null;
  windSpeedKt: number | null;
  windDirectionDeg: number | null;
  windGustKt: number | null;
  weatherCode: number | null;
  change: "BASE" | "TEMPO" | "PROB" | "FM" | "BECMG" | null;
}

export interface TafReport {
  icao: string;
  raw: string;
  issuedAtUtc: string;
  periods: TafPeriod[];
}

function parseVisibToMeters(visib: unknown): number | null {
  if (typeof visib === "number" && Number.isFinite(visib)) {
    return Math.round(visib * 1609.34);
  }
  if (typeof visib === "string") {
    if (visib.includes("+")) {
      const base = Number.parseFloat(visib);
      if (!Number.isNaN(base)) {
        return Math.round(base * 1609.34);
      }
      return 10000;
    }
    const asNum = Number.parseFloat(visib);
    if (!Number.isNaN(asNum)) {
      return Math.round(asNum * 1609.34);
    }
  }
  return null;
}

function ceilingFromClouds(clouds: unknown): number | "NONE" | null {
  if (!Array.isArray(clouds)) {
    return "NONE";
  }
  let lowest: number | null = null;
  for (const layer of clouds) {
    if (!layer || typeof layer !== "object") {
      continue;
    }
    const cover = (layer as { cover?: string }).cover;
    const base = (layer as { base?: number }).base;
    if (
      (cover === "BKN" || cover === "OVC") &&
      typeof base === "number" &&
      Number.isFinite(base)
    ) {
      if (lowest === null || base < lowest) {
        lowest = base;
      }
    }
  }
  return lowest === null ? "NONE" : lowest;
}

function phenomenaToWeatherCode(wx: unknown): number | null {
  if (typeof wx !== "string" || wx.length === 0) {
    return null;
  }
  const upper = wx.toUpperCase();
  if (upper.includes("TS")) {
    return 95;
  }
  if (upper.includes("FZDZ")) {
    return 56;
  }
  if (upper.includes("FZRA")) {
    return 66;
  }
  return null;
}

function unixToIso(sec: unknown): string | null {
  if (typeof sec !== "number" || !Number.isFinite(sec)) {
    return null;
  }
  return new Date(sec * 1000).toISOString();
}

function decodeMetarRow(row: unknown): MetarReport | null {
  if (!row || typeof row !== "object") {
    return null;
  }
  const o = row as Record<string, unknown>;
  const icao = typeof o.icaoId === "string" ? o.icaoId : "";
  const raw = typeof o.rawOb === "string" ? o.rawOb : "";
  const observationTimeUtc =
    typeof o.reportTime === "string"
      ? o.reportTime
      : (unixToIso(o.obsTime) ?? new Date(0).toISOString());

  return {
    icao,
    raw,
    observationTimeUtc,
    visibilityM: parseVisibToMeters(o.visib),
    ceilingFtAgl: ceilingFromClouds(o.clouds),
    windSpeedKt:
      typeof o.wspd === "number" && Number.isFinite(o.wspd) ? o.wspd : null,
    windDirectionDeg:
      typeof o.wdir === "number" && Number.isFinite(o.wdir) ? o.wdir : null,
    windGustKt:
      typeof o.wgst === "number" && Number.isFinite(o.wgst) ? o.wgst : null,
    weatherCode:
      phenomenaToWeatherCode(o.wxString) ?? phenomenaToWeatherCode(raw),
  };
}

function normalizeFcstChange(value: unknown): TafPeriod["change"] {
  if (typeof value !== "string") {
    return "BASE";
  }
  const u = value.toUpperCase();
  if (u.includes("TEMPO")) {
    return "TEMPO";
  }
  if (u.includes("PROB")) {
    return "PROB";
  }
  if (u.includes("BECMG")) {
    return "BECMG";
  }
  if (u.includes("FM")) {
    return "FM";
  }
  return "BASE";
}

function decodeTafRow(row: unknown): TafReport | null {
  if (!row || typeof row !== "object") {
    return null;
  }
  const o = row as Record<string, unknown>;
  const icao = typeof o.icaoId === "string" ? o.icaoId : "";
  const raw = typeof o.rawTAF === "string" ? o.rawTAF : "";
  const issuedAtUtc =
    typeof o.issueTime === "string"
      ? o.issueTime
      : typeof o.bulletinTime === "string"
        ? o.bulletinTime
        : new Date(0).toISOString();

  const periods: TafPeriod[] = [];
  const fcsts = o.fcsts;
  if (Array.isArray(fcsts)) {
    for (const fcst of fcsts) {
      if (!fcst || typeof fcst !== "object") {
        continue;
      }
      const f = fcst as Record<string, unknown>;
      const fromIso = unixToIso(f.timeFrom);
      const toIso = unixToIso(f.timeTo);
      if (!fromIso || !toIso) {
        continue;
      }
      periods.push({
        fromUtc: fromIso,
        toUtc: toIso,
        visibilityM: parseVisibToMeters(f.visib),
        ceilingFtAgl: ceilingFromClouds(f.clouds),
        windSpeedKt:
          typeof f.wspd === "number" && Number.isFinite(f.wspd) ? f.wspd : null,
        windDirectionDeg:
          typeof f.wdir === "number" && Number.isFinite(f.wdir) ? f.wdir : null,
        windGustKt:
          typeof f.wgst === "number" && Number.isFinite(f.wgst) ? f.wgst : null,
        weatherCode:
          phenomenaToWeatherCode(f.wxString) ?? phenomenaToWeatherCode(raw),
        change: normalizeFcstChange(f.fcstChange),
      });
    }
  }

  if (periods.length === 0) {
    const fromIso = unixToIso(o.validTimeFrom);
    const toIso = unixToIso(o.validTimeTo);
    if (fromIso && toIso) {
      periods.push({
        fromUtc: fromIso,
        toUtc: toIso,
        visibilityM: null,
        ceilingFtAgl: "NONE",
        windSpeedKt: null,
        windDirectionDeg: null,
        windGustKt: null,
        weatherCode: null,
        change: "BASE",
      });
    }
  }

  return { icao, raw, issuedAtUtc, periods };
}

export function parseMetarResponse(data: unknown): MetarReport | null {
  if (!Array.isArray(data) || data.length === 0) {
    return null;
  }
  return decodeMetarRow(data[0]);
}

export function parseTafResponse(data: unknown): TafReport | null {
  if (!Array.isArray(data) || data.length === 0) {
    return null;
  }
  return decodeTafRow(data[0]);
}

export function metarUrl(icao: string): string {
  const url = new URL(METAR_BASE);
  url.searchParams.set("ids", icao);
  url.searchParams.set("format", "json");
  return url.toString();
}

export function tafUrl(icao: string): string {
  const url = new URL(TAF_BASE);
  url.searchParams.set("ids", icao);
  url.searchParams.set("format", "json");
  return url.toString();
}

export async function getMetar(
  icao: string,
  fetcher: FetchMetar = fetchMetar,
): Promise<{ report: MetarReport; fetchedAtUtc: string }> {
  const url = metarUrl(icao);
  const { data, fetchedAtUtc } = await fetcher(url);
  const report = parseMetarResponse(data);
  if (!report) {
    throw new Error(`No METAR for ${icao}`);
  }
  return { report, fetchedAtUtc };
}

export async function getTaf(
  icao: string,
  fetcher: FetchTaf = fetchTaf,
): Promise<{ report: TafReport; fetchedAtUtc: string }> {
  const url = tafUrl(icao);
  const { data, fetchedAtUtc } = await fetcher(url);
  const report = parseTafResponse(data);
  if (!report) {
    throw new Error(`No TAF for ${icao}`);
  }
  return { report, fetchedAtUtc };
}

export function tafPeriodCoveringEta(
  report: TafReport,
  etaUtc: string,
): { base: TafPeriod | null; tempo: TafPeriod | null } {
  const eta = Date.parse(etaUtc);
  let base: TafPeriod | null = null;
  let tempo: TafPeriod | null = null;

  for (const period of report.periods) {
    const from = Date.parse(period.fromUtc);
    const to = Date.parse(period.toUtc);
    if (eta < from || eta > to) {
      continue;
    }
    if (period.change === "TEMPO" || period.change === "PROB") {
      tempo = period;
    } else if (period.change === "BASE" || period.change === null) {
      base = period;
    }
  }

  return { base, tempo };
}

export function periodToTempo(period: TafPeriod): PointWeatherTempo {
  return {
    visibilityM: period.visibilityM,
    ceilingFtAgl: period.ceilingFtAgl,
    windGustKt: period.windGustKt,
    weatherCode: period.weatherCode,
  };
}
