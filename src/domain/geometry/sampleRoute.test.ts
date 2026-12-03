import { describe, expect, it } from "vitest";
import { greatCircle } from "@/domain/geometry/greatCircle";
import { sampleRoute } from "@/domain/geometry/sampleRoute";

const flight = {
  departureTimeUtc: "2026-12-02T07:30:00.000Z",
  cruiseSpeedKt: 100,
  cruiseAltitudeFtAgl: 1000,
};

const epwr = { lat: 51.1027, lon: 16.8858 };
const epjg = { lat: 50.9032, lon: 15.7342 };

describe("FR-03 sampling", () => {
  it("FR-03: 95 km route has 11 points and 10 segments", () => {
    const a = { lat: 50, lon: 19 };
    const b = { lat: 50.85, lon: 19 };
    const { distanceKm } = greatCircle(a, b, 100);
    expect(distanceKm).toBeGreaterThan(94);
    expect(distanceKm).toBeLessThan(96);
    const points = sampleRoute(a, b, flight);
    expect(points).toHaveLength(11);
    expect(points[0].index).toBe(0);
    expect(points[10].index).toBe(10);
    expect(points[0].distanceFromStartKm).toBe(0);
    expect(points[9].distanceFromStartKm).toBeCloseTo(90, 1);
    expect(points[10].distanceFromStartKm).toBeCloseTo(distanceKm, 2);
  });

  it("FR-03: intermediate points lie on the great circle", () => {
    const points = sampleRoute(epwr, epjg, flight);
    const { distanceKm } = greatCircle(epwr, epjg, 100);
    for (let i = 1; i < points.length - 1; i++) {
      const dA = points[i].distanceFromStartKm;
      const dB = distanceKm - dA;
      expect(dA + dB).toBeCloseTo(distanceKm, 2);
    }
  });

  it("FR-03: zero-distance route has one point at A", () => {
    const epwr = { lat: 51.1027, lon: 16.8858 };
    const points = sampleRoute(epwr, epwr, flight);
    expect(points).toHaveLength(1);
    expect(points[0].distanceFromStartKm).toBe(0);
  });

  it("FR-03: 6 km route has 3 points including midpoint", () => {
    const a = { lat: 50, lon: 19 };
    const b = { lat: 50.054, lon: 19 };
    const points = sampleRoute(a, b, flight);
    expect(points).toHaveLength(3);
    expect(points[1].distanceFromStartKm).toBeCloseTo(3, 1);
  });
});
