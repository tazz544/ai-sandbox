import type { Waypoint } from "@/domain/types";
import { formatWaypointLabel } from "@/shared/format";

const DECIMAL_PAIR =
  /^\s*(-?\d+(?:[.,]\d+)?)\s*[,;\s]\s*(-?\d+(?:[.,]\d+)?)\s*$/;

const DMS_PATTERN =
  /^\s*(\d{1,2})°\s*(\d{1,2})['′]?\s*(\d{1,2}(?:[.,]\d+)?)?["″]?\s*([NSns])\s+(\d{1,3})°\s*(\d{1,2})['′]?\s*(\d{1,2}(?:[.,]\d+)?)?["″]?\s*([EWew])\s*$/;

function parseFloatLoose(value: string): number {
  return Number.parseFloat(value.replace(",", "."));
}

function dmsToDecimal(
  deg: number,
  min: number,
  sec: number,
  hemi: string,
): number {
  let decimal = deg + min / 60 + sec / 3600;
  const upper = hemi.toUpperCase();
  if (upper === "S" || upper === "W") {
    decimal *= -1;
  }
  return decimal;
}

export function parseCoordinates(input: string): Waypoint | null {
  const trimmed = input.trim();
  if (!trimmed) {
    return null;
  }

  const decimal = trimmed.match(DECIMAL_PAIR);
  if (decimal) {
    const lat = parseFloatLoose(decimal[1]);
    const lon = parseFloatLoose(decimal[2]);
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return null;
    }
    return {
      lat,
      lon,
      label: formatWaypointLabel(lat, lon),
    };
  }

  const dms = trimmed.match(DMS_PATTERN);
  if (dms) {
    const lat = dmsToDecimal(
      Number(dms[1]),
      Number(dms[2]),
      dms[3] ? parseFloatLoose(dms[3]) : 0,
      dms[4],
    );
    const lon = dmsToDecimal(
      Number(dms[5]),
      Number(dms[6]),
      dms[7] ? parseFloatLoose(dms[7]) : 0,
      dms[8],
    );
    if (lat < -90 || lat > 90 || lon < -180 || lon > 180) {
      return null;
    }
    return {
      lat,
      lon,
      label: formatWaypointLabel(lat, lon),
    };
  }

  return null;
}

export function looksLikeCoordinates(input: string): boolean {
  return parseCoordinates(input) !== null;
}
