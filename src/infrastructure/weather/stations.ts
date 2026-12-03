import { distance, point } from "@turf/turf";
import type { LatLon, Station } from "@/domain/types";
import stationsList from "../../../fixtures/stations.json";

export function findNearestStation(
  position: LatLon,
  radiusKm = 30,
): Station | null {
  let nearest: Station | null = null;
  let nearestKm = Infinity;

  for (const station of stationsList as Station[]) {
    const km = distance(
      point([position.lon, position.lat]),
      point([station.lon, station.lat]),
      { units: "kilometers" },
    );
    if (km <= radiusKm && km < nearestKm) {
      nearest = station;
      nearestKm = km;
    }
  }

  return nearest;
}
