import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sampleRoute } from "@/domain/geometry/sampleRoute";
import type { FlightParams, SamplePoint } from "@/domain/types";
import { MockWeatherProvider } from "./MockWeatherProvider";
import { validTimeUtcForEta } from "./weatherTime";

const epwr = { lat: 51.1027, lon: 16.8858 };
const epjg = { lat: 50.8989, lon: 15.7856 };

const flight: FlightParams = {
  departureTimeUtc: "2026-12-02T07:30:00.000Z",
  cruiseSpeedKt: 100,
  cruiseAltitudeFtAgl: 1000,
};

function assertInGoRange(point: {
  visibilityM: number | null;
  ceilingFtAgl: number | "NONE" | null;
  windSpeedKt: number | null;
  windGustKt: number | null;
  weatherCode: number | null;
}): void {
  expect(point.visibilityM).toBeGreaterThanOrEqual(5000);
  const ceilingOk =
    point.ceilingFtAgl === "NONE" ||
    (typeof point.ceilingFtAgl === "number" && point.ceilingFtAgl >= 1500);
  expect(ceilingOk).toBe(true);
  expect(point.windSpeedKt).toBeLessThanOrEqual(25);
  expect(point.windGustKt).toBeLessThanOrEqual(30);
  const code = point.weatherCode ?? 0;
  expect(code).toBeLessThan(95);
  expect(![56, 66, 67].includes(code)).toBe(true);
}

function makePoints(count: number, departureUtc: string): SamplePoint[] {
  const out: SamplePoint[] = [];
  for (let i = 0; i < count; i += 1) {
    out.push({
      lat: 51 + i * 0.01,
      lon: 16 + i * 0.01,
      index: i,
      distanceFromStartKm: i * 10,
      etaUtc: new Date(Date.parse(departureUtc) + i * 600_000).toISOString(),
    });
  }
  return out;
}

describe("FR-04, NFR-09 mock weather", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => {
        throw new Error("fetch must not run in mock mode");
      }),
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("FR-04, NFR-09: clear scenario returns 9 points in order with a data source timestamp", async () => {
    const points = sampleRoute(epwr, epjg, flight).slice(0, 9);
    expect(points).toHaveLength(9);
    const provider = new MockWeatherProvider(
      "clear",
      () => new Date("2026-12-02T07:00:00.000Z"),
    );
    const result = await provider.getRouteWeather(points, flight);
    expect(result.points).toHaveLength(9);
    for (let i = 0; i < points.length; i += 1) {
      expect(result.points[i].validTimeUtc).toBe(
        validTimeUtcForEta(points[i].etaUtc),
      );
    }
    expect(result.dataSources.length).toBeGreaterThanOrEqual(1);
    expect(result.dataSources[0].fetchedAtUtc).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/,
    );
    expect(vi.mocked(fetch)).not.toHaveBeenCalled();
  });

  it("FR-04, NFR-09: mock serves 3 and 31 points with validTimeUtc at the hour nearest ETA", async () => {
    const dep = "2026-12-03T10:15:00.000Z";
    const flightAlt: FlightParams = {
      ...flight,
      departureTimeUtc: dep,
    };
    const provider = new MockWeatherProvider("clear");
    const three = makePoints(3, dep);
    const thirtyOne = makePoints(31, dep);

    const r3 = await provider.getRouteWeather(three, flightAlt);
    const r31 = await provider.getRouteWeather(thirtyOne, flightAlt);
    expect(r3.points).toHaveLength(3);
    expect(r31.points).toHaveLength(31);
    for (let i = 0; i < three.length; i += 1) {
      expect(r3.points[i].validTimeUtc).toBe(
        validTimeUtcForEta(three[i].etaUtc),
      );
    }
    for (let i = 0; i < thirtyOne.length; i += 1) {
      expect(r31.points[i].validTimeUtc).toBe(
        validTimeUtcForEta(thirtyOne[i].etaUtc),
      );
    }
  });

  it("FR-04, NFR-09: clear scenario points sit in Standardowy VFR GO range at 1000 ft", async () => {
    const flightLow: FlightParams = { ...flight, cruiseAltitudeFtAgl: 1000 };
    const points = sampleRoute(epwr, epjg, flightLow);
    const clear = await new MockWeatherProvider("clear").getRouteWeather(
      points,
      flightLow,
    );
    for (const p of clear.points) {
      assertInGoRange(p);
    }

    const fog = await new MockWeatherProvider("fog-in-valley").getRouteWeather(
      points,
      flightLow,
    );
    expect(fog.points.some((p) => (p.visibilityM ?? 0) < 1500)).toBe(true);

    const storm = await new MockWeatherProvider("storm-front").getRouteWeather(
      points,
      flightLow,
    );
    expect(
      storm.points.some(
        (p) => (p.weatherCode ?? 0) >= 95 && (p.weatherCode ?? 0) <= 99,
      ),
    ).toBe(true);
  });
});
