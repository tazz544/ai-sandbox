import { convertLength } from "@turf/turf";
import type { FlightParams, PointWeather } from "@/domain/types";

const WIND_LEVELS_M = [10, 80, 120, 180] as const;

export function estimateCeilingFtAgl(
  cloudCoverLowPct: number,
  temperatureC: number,
  dewPointC: number,
): number | "NONE" {
  if (cloudCoverLowPct < 62.5) {
    return "NONE";
  }
  const rawFt = (temperatureC - dewPointC) * 400;
  return Math.floor(rawFt / 100) * 100;
}

export function nearestWindLevelM(cruiseAltitudeFtAgl: number): number {
  const cruiseM = convertLength(cruiseAltitudeFtAgl, "feet", "meters");
  let best: number = WIND_LEVELS_M[0];
  let bestDist = Math.abs(cruiseM - best);
  for (const level of WIND_LEVELS_M) {
    const dist = Math.abs(cruiseM - level);
    if (dist < bestDist) {
      best = level;
      bestDist = dist;
    }
  }
  return best;
}

function readNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }
  return null;
}

function tempAtCruiseFromPressureLevels(
  cruiseAltitudeFtAgl: number,
  elevationM: number,
  hour: Record<string, unknown>,
): number | null {
  const levels = [
    {
      hPa: 1000,
      tempKey: "temperature_1000hPa",
      geoKey: "geopotential_height_1000hPa",
    },
    {
      hPa: 925,
      tempKey: "temperature_925hPa",
      geoKey: "geopotential_height_925hPa",
    },
    {
      hPa: 850,
      tempKey: "temperature_850hPa",
      geoKey: "geopotential_height_850hPa",
    },
    {
      hPa: 700,
      tempKey: "temperature_700hPa",
      geoKey: "geopotential_height_700hPa",
    },
  ];

  const targetM =
    elevationM + convertLength(cruiseAltitudeFtAgl, "feet", "meters");
  const samples: { heightM: number; tempC: number }[] = [];

  for (const level of levels) {
    const temp = readNumber(hour[level.tempKey]);
    const geo = readNumber(hour[level.geoKey]);
    if (temp === null || geo === null) {
      continue;
    }
    samples.push({ heightM: geo, tempC: temp });
  }

  if (samples.length < 2) {
    return readNumber(hour.temperature_2m);
  }

  samples.sort((a, b) => a.heightM - b.heightM);

  if (targetM <= samples[0].heightM) {
    return samples[0].tempC;
  }
  const last = samples[samples.length - 1];
  if (targetM >= last.heightM) {
    return last.tempC;
  }

  for (let i = 0; i < samples.length - 1; i++) {
    const lo = samples[i];
    const hi = samples[i + 1];
    if (targetM >= lo.heightM && targetM <= hi.heightM) {
      const t = (targetM - lo.heightM) / (hi.heightM - lo.heightM);
      return lo.tempC + t * (hi.tempC - lo.tempC);
    }
  }

  return null;
}

export interface OpenMeteoHourSlice {
  validTimeUtc: string;
  fields: Record<string, unknown>;
  elevationM: number;
}

export function toPointWeather(
  slice: OpenMeteoHourSlice,
  flight: FlightParams,
): PointWeather {
  const h = slice.fields;
  const cloudCover = readNumber(h.cloud_cover_low);
  const temp2m = readNumber(h.temperature_2m);
  const dew2m = readNumber(h.dew_point_2m);

  let ceilingFtAgl: number | "NONE" | null = null;
  let ceilingEstimated = false;
  let ceilingEstimate: PointWeather["ceilingEstimate"];

  if (cloudCover !== null && temp2m !== null && dew2m !== null) {
    ceilingFtAgl = estimateCeilingFtAgl(cloudCover, temp2m, dew2m);
    ceilingEstimated = true;
    ceilingEstimate = {
      cloudCoverLowPct: cloudCover,
      temperatureC: temp2m,
      dewPointC: dew2m,
    };
  }

  const windLevelM = nearestWindLevelM(flight.cruiseAltitudeFtAgl);
  const windSpeedKt = readNumber(h[`wind_speed_${windLevelM}m`]);
  const windDirectionDeg = readNumber(h[`wind_direction_${windLevelM}m`]);
  const windGustKt = readNumber(h.wind_gusts_10m);

  const freezingM = readNumber(h.freezing_level_height);
  const freezingLevelFtAmsl =
    freezingM === null
      ? null
      : Math.round(convertLength(freezingM, "meters", "feet"));

  const isDayVal = h.is_day;
  const isDay =
    typeof isDayVal === "number"
      ? isDayVal === 1
      : typeof isDayVal === "boolean"
        ? isDayVal
        : false;

  return {
    visibilityM: readNumber(h.visibility),
    ceilingFtAgl,
    ceilingEstimated,
    ceilingEstimate,
    windSpeedKt,
    windDirectionDeg,
    windGustKt,
    windLevelM,
    tempAtCruiseC: tempAtCruiseFromPressureLevels(
      flight.cruiseAltitudeFtAgl,
      slice.elevationM,
      h,
    ),
    freezingLevelFtAmsl,
    capeJkg: readNumber(h.cape),
    weatherCode: readNumber(h.weather_code),
    isDay,
    source: "MODEL",
    validTimeUtc: slice.validTimeUtc,
  };
}

export function emptyPointWeather(
  validTimeUtc: string,
  isDay: boolean,
): PointWeather {
  return {
    visibilityM: null,
    ceilingFtAgl: null,
    ceilingEstimated: false,
    windSpeedKt: null,
    windDirectionDeg: null,
    windGustKt: null,
    tempAtCruiseC: null,
    freezingLevelFtAmsl: null,
    capeJkg: null,
    weatherCode: null,
    isDay,
    source: "MODEL",
    validTimeUtc,
  };
}
