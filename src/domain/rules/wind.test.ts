import { describe, expect, it } from "vitest";
import { conservativeProfile, standardVfrProfile } from "@/domain/profiles";
import { evaluateGust } from "@/domain/rules/gust";
import { evaluateWind } from "@/domain/rules/wind";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";

describe("FR-05 R-WIND and R-GUST", () => {
  it("FR-05: wind speed thresholds Standardowy VFR", () => {
    for (const [windSpeedKt, status] of [
      [36, "NO_GO"],
      [35, "MARGINAL"],
      [26, "MARGINAL"],
      [25, "GO"],
    ] as const) {
      expect(
        evaluateWind(
          baselineWeather({ windSpeedKt }),
          standardVfrProfile,
          baselineFlight,
        ).status,
      ).toBe(status);
    }
  });

  it("FR-05: gust thresholds Standardowy VFR", () => {
    for (const [windGustKt, status] of [
      [41, "NO_GO"],
      [40, "MARGINAL"],
      [31, "MARGINAL"],
      [30, "GO"],
    ] as const) {
      expect(
        evaluateGust(
          baselineWeather({ windGustKt }),
          standardVfrProfile,
          baselineFlight,
        ).status,
      ).toBe(status);
    }
  });

  it("FR-05: wind and gust thresholds Konserwatywny", () => {
    for (const [windSpeedKt, status] of [
      [26, "NO_GO"],
      [25, "MARGINAL"],
      [19, "MARGINAL"],
      [18, "GO"],
    ] as const) {
      expect(
        evaluateWind(
          baselineWeather({ windSpeedKt }),
          conservativeProfile,
          baselineFlight,
        ).status,
      ).toBe(status);
    }
    for (const [windGustKt, status] of [
      [31, "NO_GO"],
      [30, "MARGINAL"],
      [21, "MARGINAL"],
      [20, "GO"],
    ] as const) {
      expect(
        evaluateGust(
          baselineWeather({ windGustKt }),
          conservativeProfile,
          baselineFlight,
        ).status,
      ).toBe(status);
    }
  });
});
