import { describe, expect, it } from "vitest";
import { standardVfrProfile } from "@/domain/profiles";
import { evaluateDaylight, sunTimes } from "@/domain/rules/daylight";
import { baselineFlight, baselineWeather } from "@/domain/rules/testFixtures";

const wro = { lat: 51.1027, lon: 16.8858 };

describe("FR-05 R-DAYLIGHT", () => {
  it("FR-05: R-DAYLIGHT from isDay", () => {
    expect(
      evaluateDaylight(
        baselineWeather({ isDay: false }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("MARGINAL");
    expect(
      evaluateDaylight(
        baselineWeather({ isDay: true }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).toBe("GO");
    expect(
      evaluateDaylight(
        baselineWeather({ isDay: false }),
        standardVfrProfile,
        baselineFlight,
      ).status,
    ).not.toBe("NO_GO");
  });

  it("FR-05: sunTimes for Wrocław 2026-12-02", () => {
    const mid = sunTimes(wro, "2026-12-02T11:00:00.000Z");
    expect(mid.isDay).toBe(true);

    const morning = sunTimes(wro, "2026-12-02T05:00:00.000Z");
    expect(morning.isDay).toBe(false);

    const evening = sunTimes(wro, "2026-12-02T20:00:00.000Z");
    expect(evening.isDay).toBe(false);

    expect(mid.sunriseUtc).not.toBeNull();
    const sunriseMs = new Date(mid.sunriseUtc!).getTime();
    const sunsetMs = new Date(mid.sunsetUtc!).getTime();
    const expectedSunrise = Date.parse("2026-12-02T06:35:00.000Z");
    const expectedSunset = Date.parse("2026-12-02T14:48:00.000Z");
    expect(Math.abs(sunriseMs - expectedSunrise)).toBeLessThanOrEqual(60_000);
    expect(Math.abs(sunsetMs - expectedSunset)).toBeLessThanOrEqual(60_000);
  });

  it("FR-05: polar day and night from sunTimes", () => {
    const polarDay = sunTimes(
      { lat: 89.5, lon: 0 },
      "2026-06-21T12:00:00.000Z",
    );
    expect(polarDay.isDay).toBe(true);
    expect(polarDay.sunriseUtc).toBeNull();

    const polarNight = sunTimes(
      { lat: 89.5, lon: 0 },
      "2026-12-21T12:00:00.000Z",
    );
    expect(polarNight.isDay).toBe(false);
    expect(polarNight.sunsetUtc).toBeNull();
  });
});
