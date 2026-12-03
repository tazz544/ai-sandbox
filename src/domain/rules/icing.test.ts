import { describe, expect, it } from "vitest";
import { standardVfrProfile } from "@/domain/profiles";
import type { MinimaProfile } from "@/domain/types";
import { evaluateIcing } from "@/domain/rules/icing";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";

describe("FR-05 R-ICE", () => {
  it("FR-05: icing NO_GO at 2°C with rain or low ceiling", () => {
    const rain = evaluateIcing(
      baselineWeather({ tempAtCruiseC: 2, weatherCode: 61 }),
      standardVfrProfile,
      baselineFlight,
    );
    expect(rain.status).toBe("NO_GO");
    expect(rain.value).toBe(2);
    expect(rain.threshold).toBe(2);
    expect(rain.unit).toBe("°C");

    const lowCeil = evaluateIcing(
      baselineWeather({ tempAtCruiseC: 2, ceilingFtAgl: 800 }),
      standardVfrProfile,
      baselineFlight,
    );
    expect(lowCeil.status).toBe("NO_GO");
  });

  it("FR-05: icing not NO_GO and freezing level marginal", () => {
    expect(
      evaluateIcing(
        baselineWeather({ tempAtCruiseC: 2.1, weatherCode: 61 }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).not.toBe("NO_GO");
    expect(
      evaluateIcing(
        baselineWeather({
          tempAtCruiseC: 0,
          weatherCode: 0,
          ceilingFtAgl: 1500,
        }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).not.toBe("NO_GO");

    expect(
      evaluateIcing(
        baselineWeather({ freezingLevelFtAmsl: 1999 }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("MARGINAL");
    expect(
      evaluateIcing(
        baselineWeather({ freezingLevelFtAmsl: 2000 }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("GO");
  });

  it("FR-05: icing GO without marginal threshold uses temperature", () => {
    const noMarginal: MinimaProfile = {
      ...standardVfrProfile,
      thresholds: { ...standardVfrProfile.thresholds, "R-ICE": {} },
    };
    const result = evaluateIcing(baselineWeather(), noMarginal, baselineFlight);
    expect(result.status).toBe("GO");
    expect(result.unit).toBe("°C");
    expect(result.threshold).toBeNull();
  });
});
