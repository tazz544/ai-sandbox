import { describe, expect, it } from "vitest";
import { standardVfrProfile } from "@/domain/profiles";
import { evaluateCeiling } from "@/domain/rules/ceiling";
import { evaluateCeilingAltitude } from "@/domain/rules/ceilingAltitude";
import { evaluateFreezingPrecipitation } from "@/domain/rules/freezingPrecipitation";
import { evaluateGust } from "@/domain/rules/gust";
import { evaluateGustSpread } from "@/domain/rules/gustSpread";
import { evaluateIcing } from "@/domain/rules/icing";
import { evaluateThunderstorm } from "@/domain/rules/thunderstorm";
import { evaluateWind } from "@/domain/rules/wind";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";

describe("FR-04 incomplete point weather", () => {
  it("FR-04: rules return UNKNOWN when a required value is null", () => {
    expect(
      evaluateCeiling(
        baselineWeather({ ceilingFtAgl: null }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
    expect(
      evaluateCeilingAltitude(
        baselineWeather({ ceilingFtAgl: null }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
    expect(
      evaluateWind(
        baselineWeather({ windSpeedKt: null }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
    expect(
      evaluateGust(
        baselineWeather({ windGustKt: null }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
    expect(
      evaluateGustSpread(
        baselineWeather({ windSpeedKt: null }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
    expect(
      evaluateFreezingPrecipitation(
        baselineWeather({ weatherCode: null }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
  });

  it("FR-04: R-TS UNKNOWN without CAPE and code", () => {
    expect(
      evaluateThunderstorm(
        baselineWeather({ capeJkg: null, weatherCode: null }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
    expect(
      evaluateThunderstorm(
        baselineWeather({ capeJkg: null, weatherCode: 3 }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
  });

  it("FR-04: R-ICE UNKNOWN with cold temp but unknown precipitation", () => {
    expect(
      evaluateIcing(
        baselineWeather({
          tempAtCruiseC: 2,
          weatherCode: null,
          ceilingFtAgl: "NONE",
        }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
    expect(
      evaluateIcing(
        baselineWeather({ tempAtCruiseC: null }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
    expect(
      evaluateIcing(
        baselineWeather({
          tempAtCruiseC: 10,
          freezingLevelFtAmsl: null,
        }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("UNKNOWN");
  });
});
