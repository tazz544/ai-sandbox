import { describe, expect, it } from "vitest";
import { standardVfrProfile } from "@/domain/profiles";
import { evaluateCeilingAltitude } from "@/domain/rules/ceilingAltitude";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";

describe("FR-05 R-CEIL-ALT", () => {
  it("FR-05: ceiling vs cruise at 1000 ft", () => {
    for (const [ceiling, status] of [
      [999, "NO_GO"],
      [1000, "MARGINAL"],
      [1499, "MARGINAL"],
      [1500, "GO"],
    ] as const) {
      const result = evaluateCeilingAltitude(
        baselineWeather({ ceilingFtAgl: ceiling }),
        standardVfrProfile,
        baselineFlight,
      );
      expect(result.status).toBe(status);
      if (status === "NO_GO") {
        expect(result.threshold).toBe(1000);
      }
    }
    expect(
      evaluateCeilingAltitude(
        baselineWeather({ ceilingFtAgl: "NONE" }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("GO");
  });

  it("FR-05: ceiling vs cruise at 2000 ft", () => {
    const flight = { ...baselineFlight, cruiseAltitudeFtAgl: 2000 };
    expect(
      evaluateCeilingAltitude(
        baselineWeather({ ceilingFtAgl: 2499 }),
        standardVfrProfile,
        flight,
      ).status,
    ).toBe("MARGINAL");
    expect(
      evaluateCeilingAltitude(
        baselineWeather({ ceilingFtAgl: 2500 }),
        standardVfrProfile,
        flight,
      ).status,
    ).toBe("GO");
  });
});
