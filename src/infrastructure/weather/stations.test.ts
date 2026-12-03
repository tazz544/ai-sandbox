import { describe, expect, it } from "vitest";
import { findNearestStation } from "./stations";

describe("FR-04 nearest METAR station", () => {
  it("FR-04: position at EPWR airport resolves to station EPWR", () => {
    const station = findNearestStation({ lat: 51.1027, lon: 16.8858 });
    expect(station?.icao).toBe("EPWR");
  });

  it("FR-04: two stations within 30 km returns the nearer one", () => {
    const between = { lat: 51.08, lon: 16.87 };
    const station = findNearestStation(between);
    expect(station).not.toBeNull();
    expect(station?.icao).toBe("EPWR");
  });

  it("FR-04: no station within 30 km returns null", () => {
    const epjg = { lat: 50.8989, lon: 15.7856 };
    expect(findNearestStation(epjg)).toBeNull();
  });
});
