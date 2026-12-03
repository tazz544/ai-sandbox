import { along, lineString } from "@turf/turf";
import type { FlightParams, LatLon, SamplePoint } from "@/domain/types";
import { eta } from "./eta";
import { greatCircle } from "./greatCircle";

export const SAMPLE_STEP_KM = 10;

function toPosition(p: LatLon): [number, number] {
  return [p.lon, p.lat];
}

function pointOnRoute(
  from: LatLon,
  to: LatLon,
  distanceFromStartKm: number,
): LatLon {
  const line = lineString([toPosition(from), toPosition(to)]);
  const pt = along(line, distanceFromStartKm, { units: "kilometers" });
  const [lon, lat] = pt.geometry.coordinates;
  return { lat, lon };
}

function makeSamplePoint(
  from: LatLon,
  to: LatLon,
  flight: FlightParams,
  index: number,
  distanceFromStartKm: number,
): SamplePoint {
  const coords =
    distanceFromStartKm === 0
      ? from
      : pointOnRoute(from, to, distanceFromStartKm);
  return {
    ...coords,
    index,
    distanceFromStartKm,
    etaUtc: eta(
      flight.departureTimeUtc,
      distanceFromStartKm,
      flight.cruiseSpeedKt,
    ),
  };
}

export function sampleRoute(
  from: LatLon,
  to: LatLon,
  flight: FlightParams,
): SamplePoint[] {
  const { distanceKm } = greatCircle(from, to, flight.cruiseSpeedKt);
  const distances: number[] = [0];

  if (distanceKm <= SAMPLE_STEP_KM) {
    if (distanceKm > 0) {
      distances.push(distanceKm / 2);
    }
  } else {
    for (let d = SAMPLE_STEP_KM; d < distanceKm; d += SAMPLE_STEP_KM) {
      distances.push(d);
    }
  }

  if (distanceKm > 0 && distances[distances.length - 1] !== distanceKm) {
    distances.push(distanceKm);
  }

  return distances.map((d, index) =>
    makeSamplePoint(from, to, flight, index, d),
  );
}
