import { describe, expect, it } from "vitest";
import { convertLength } from "@turf/turf";
import { eta } from "@/domain/geometry/eta";
import { greatCircle } from "@/domain/geometry/greatCircle";
import { sampleRoute } from "@/domain/geometry/sampleRoute";

describe("FR-03 ETA", () => {
  it("FR-03: ETA at 0 km and 92.6 km from departure", () => {
    const dep = "2026-12-02T07:30:00.000Z";
    expect(eta(dep, 0, 100)).toBe(dep);
    expect(eta(dep, 92.6, 100)).toBe("2026-12-02T08:00:00.000Z");
  });

  it("FR-03: sampled route A and B ETAs", () => {
    const a = { lat: 50, lon: 19 };
    const b = { lat: 51, lon: 19 };
    const flight = {
      departureTimeUtc: "2026-12-02T07:30:00.000Z",
      cruiseSpeedKt: 100,
      cruiseAltitudeFtAgl: 1000,
    };
    const { flightTimeMin } = greatCircle(a, b, flight.cruiseSpeedKt);
    const points = sampleRoute(a, b, flight);
    expect(points[0].etaUtc).toBe(flight.departureTimeUtc);
    const dist = points[points.length - 1].distanceFromStartKm;
    const nm = convertLength(dist, "kilometers", "nauticalmiles");
    const endMs =
      new Date(flight.departureTimeUtc).getTime() +
      (nm / flight.cruiseSpeedKt) * 60 * 60 * 1000;
    expect(points[points.length - 1].etaUtc).toBe(
      new Date(endMs).toISOString(),
    );
    expect(flightTimeMin).toBeCloseTo(36, 1);
  });
});
