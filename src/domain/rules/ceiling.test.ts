import { describe, expect, it } from "vitest";
import { conservativeProfile, standardVfrProfile } from "@/domain/profiles";
import { evaluateCeiling } from "@/domain/rules/ceiling";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";

describe("FR-05 R-CEIL", () => {
  it("FR-05: ceiling thresholds for Standardowy VFR", () => {
    const numeric: [number | "NONE", string][] = [
      [599, "NO_GO"],
      [600, "MARGINAL"],
      [1499, "MARGINAL"],
      [1500, "GO"],
      ["NONE", "GO"],
    ];
    for (const [ceiling, status] of numeric) {
      const result = evaluateCeiling(
        baselineWeather({ ceilingFtAgl: ceiling }),
        standardVfrProfile,
        baselineFlight,
      );
      expect(result.status).toBe(status);
      if (status === "NO_GO") {
        expect(result.threshold).toBe(600);
        expect(result.unit).toBe("ft");
      }
    }
  });

  it("FR-05: ceiling thresholds for Konserwatywny", () => {
    for (const [ceiling, status] of [
      [999, "NO_GO"],
      [1000, "MARGINAL"],
      [1999, "MARGINAL"],
      [2000, "GO"],
    ] as const) {
      const result = evaluateCeiling(
        baselineWeather({ ceilingFtAgl: ceiling }),
        conservativeProfile,
        baselineFlight,
      );
      expect(result.status).toBe(status);
    }
  });
});
