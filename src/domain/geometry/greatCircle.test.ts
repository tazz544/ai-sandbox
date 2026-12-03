import { describe, expect, it } from "vitest";
import { greatCircle } from "@/domain/geometry/greatCircle";

describe("FR-03 / geometry", () => {
  it("FR-03: distance, course and flight time for 50°N–51°N at 100 kt", () => {
    const a = { lat: 50, lon: 19 };
    const b = { lat: 51, lon: 19 };
    const r = greatCircle(a, b, 100);
    expect(r.distanceKm).toBeCloseTo(111.2, 1);
    expect(r.distanceNm).toBeCloseTo(60, 1);
    expect(r.trueCourseDeg).toBeCloseTo(0, 1);
    expect(r.flightTimeMin).toBeCloseTo(36, 1);
  });

  it("FR-03: true course 180° south and 270.4° west", () => {
    expect(
      greatCircle({ lat: 50, lon: 19 }, { lat: 49, lon: 19 }, 100)
        .trueCourseDeg,
    ).toBeCloseTo(180, 1);
    expect(
      greatCircle({ lat: 52, lon: 21 }, { lat: 52, lon: 20 }, 100)
        .trueCourseDeg,
    ).toBeCloseTo(270.4, 1);
  });
});
