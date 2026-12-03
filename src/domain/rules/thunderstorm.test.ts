import { describe, expect, it } from "vitest";
import { standardVfrProfile } from "@/domain/profiles";
import { evaluateThunderstorm } from "@/domain/rules/thunderstorm";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";

describe("FR-05 R-TS", () => {
  it("FR-05: thunderstorm weather codes", () => {
    for (const code of [95, 96, 97, 98, 99]) {
      expect(
        evaluateThunderstorm(
          baselineWeather({ weatherCode: code }),
          standardVfrProfile,
          baselineFlight,
        ).status,
      ).toBe("NO_GO");
    }
    expect(
      evaluateThunderstorm(
        baselineWeather({ weatherCode: 3 }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("GO");
  });

  it("FR-05: CAPE thresholds", () => {
    for (const [capeJkg, status, threshold] of [
      [2001, "NO_GO", 2000],
      [2000, "MARGINAL", 1000],
      [1001, "MARGINAL", 1000],
      [1000, "GO", 1000],
    ] as const) {
      const result = evaluateThunderstorm(
        baselineWeather({ capeJkg, weatherCode: 0 }),
        standardVfrProfile,
        baselineFlight,
      );
      expect(result.status).toBe(status);
      if (status !== "GO" || threshold) {
        expect(result.unit).toBe("J/kg");
      }
      if (status === "NO_GO") {
        expect(result.threshold).toBe(threshold);
      }
    }
  });
});
