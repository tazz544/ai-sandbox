import { convertLength } from "@turf/turf";

export function eta(
  departureTimeUtc: string,
  distanceFromStartKm: number,
  cruiseSpeedKt: number,
): string {
  const distanceNm = convertLength(
    distanceFromStartKm,
    "kilometers",
    "nauticalmiles",
  );
  const elapsedMs = (distanceNm / cruiseSpeedKt) * 60 * 60 * 1000;
  return new Date(
    new Date(departureTimeUtc).getTime() + elapsedMs,
  ).toISOString();
}
