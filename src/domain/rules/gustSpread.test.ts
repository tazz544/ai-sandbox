import { describe, expect, it } from "vitest";
import { conservativeProfile, standardVfrProfile } from "@/domain/profiles";
import { evaluateGustSpread } from "@/domain/rules/gustSpread";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";

describe("FR-05 R-GUST-SPREAD", () => {
  it("FR-05: gust spread Standardowy VFR", () => {
    const wx16 = baselineWeather({ windSpeedKt: 10, windGustKt: 26 });
    const r16 = evaluateGustSpread(wx16, standardVfrProfile, baselineFlight);
    expect(r16.status).toBe("MARGINAL");
    expect(r16.value).toBe(16);
    expect(r16.threshold).toBe(15);

    const wx15 = baselineWeather({ windSpeedKt: 10, windGustKt: 25 });
    expect(
      evaluateGustSpread(wx15, standardVfrProfile, baselineFlight).status,
    ).toBe("GO");
  });

  it("FR-05: gust spread Konserwatywny and never NO_GO", () => {
    expect(
      evaluateGustSpread(
        baselineWeather({ windSpeedKt: 10, windGustKt: 21 }),
        conservativeProfile,
        baselineFlight,
      ).status,
    ).toBe("MARGINAL");
    expect(
      evaluateGustSpread(
        baselineWeather({ windSpeedKt: 10, windGustKt: 20 }),
        conservativeProfile,
        baselineFlight,
      ).status,
    ).toBe("GO");
    expect(
      evaluateGustSpread(
        baselineWeather({ windSpeedKt: 0, windGustKt: 40 }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("MARGINAL");
  });
});
