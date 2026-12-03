import { describe, expect, it } from "vitest";
import { conservativeProfile, standardVfrProfile } from "@/domain/profiles";
import { evaluateVisibility } from "@/domain/rules/visibility";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";

describe("FR-05 R-VIS", () => {
  it("FR-05: visibility thresholds for Standardowy VFR", () => {
    const cases: [number, string][] = [
      [1499, "NO_GO"],
      [1500, "MARGINAL"],
      [4999, "MARGINAL"],
      [5000, "GO"],
    ];
    for (const [visibilityM, status] of cases) {
      const result = evaluateVisibility(
        baselineWeather({ visibilityM }),
        standardVfrProfile,
        baselineFlight,
      );
      expect(result.status).toBe(status);
      if (status === "NO_GO") {
        expect(result.value).toBe(1499);
        expect(result.threshold).toBe(1500);
      }
      if (status === "MARGINAL" && visibilityM === 1500) {
        expect(result.threshold).toBe(5000);
      }
      expect(result.unit).toBe("m");
    }
  });

  it("FR-05: visibility thresholds for Konserwatywny", () => {
    const cases: [number, string][] = [
      [4999, "NO_GO"],
      [5000, "MARGINAL"],
      [7999, "MARGINAL"],
      [8000, "GO"],
    ];
    for (const [visibilityM, status] of cases) {
      const result = evaluateVisibility(
        baselineWeather({ visibilityM }),
        conservativeProfile,
        baselineFlight,
      );
      expect(result.status).toBe(status);
    }
  });
});
