import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { searchPlaces } from "./searchPlaces";

describe("FR-01 searchPlaces", () => {
  beforeEach(() => {
    process.env.WEATHER_PROVIDER = "mock";
    vi.stubGlobal(
      "fetch",
      vi.fn(() => {
        throw new Error("fetch must not run in mock weather mode");
      }),
    );
  });

  afterEach(() => {
    delete process.env.WEATHER_PROVIDER;
    vi.unstubAllGlobals();
  });

  it("FR-01: finds EPWR by ICAO case-insensitively", async () => {
    const upper = await searchPlaces("EPWR");
    const lower = await searchPlaces("epwr");
    expect(upper[0]?.icao).toBe("EPWR");
    expect(lower[0]?.icao).toBe("EPWR");
    expect(upper[0]?.lat).toBeCloseTo(51.1027, 2);
  });

  it("FR-01: mock mode returns at most eight stations", async () => {
    const places = await searchPlaces("w");
    expect(places.length).toBeLessThanOrEqual(8);
    places.forEach((place) => {
      expect(place).toHaveProperty("label");
      expect(place).toHaveProperty("lat");
      expect(place).toHaveProperty("lon");
    });
  });
});
