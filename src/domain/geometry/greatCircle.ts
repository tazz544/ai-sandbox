import {
  bearing,
  bearingToAzimuth,
  convertLength,
  distance,
  point,
} from "@turf/turf";
import type { LatLon } from "@/domain/types";

export type RouteSummary = {
  distanceKm: number;
  distanceNm: number;
  trueCourseDeg: number;
  flightTimeMin: number;
};

function toPosition(p: LatLon): [number, number] {
  return [p.lon, p.lat];
}

export function greatCircle(
  from: LatLon,
  to: LatLon,
  cruiseSpeedKt: number,
): RouteSummary {
  const fromPt = point(toPosition(from));
  const toPt = point(toPosition(to));
  const distanceKm = distance(fromPt, toPt, { units: "kilometers" });
  const distanceNm = convertLength(distanceKm, "kilometers", "nauticalmiles");
  const trueCourseDeg = bearingToAzimuth(bearing(fromPt, toPt));
  const flightTimeMin = (distanceNm / cruiseSpeedKt) * 60;

  return { distanceKm, distanceNm, trueCourseDeg, flightTimeMin };
}
