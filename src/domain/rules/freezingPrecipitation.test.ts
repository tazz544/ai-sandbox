import { describe, expect, it } from "vitest";
import { standardVfrProfile } from "@/domain/profiles";
import { evaluateFreezingPrecipitation } from "@/domain/rules/freezingPrecipitation";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";

describe("FR-05 R-FZRA", () => {
  it("FR-05: freezing precipitation codes", () => {
    for (const code of [56, 57, 66, 67]) {
      expect(
        evaluateFreezingPrecipitation(
          baselineWeather({ weatherCode: code }),
          standardVfrProfile,
          baselineFlight,
        ).status,
      ).toBe("NO_GO");
    }
    for (const code of [55, 65]) {
      expect(
        evaluateFreezingPrecipitation(
          baselineWeather({ weatherCode: code }),
          standardVfrProfile,
          baselineFlight,
        ).status,
      ).toBe("GO");
    }
    expect(
      evaluateFreezingPrecipitation(
        baselineWeather({ weatherCode: 95 }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).not.toBe("MARGINAL");
  });
});
