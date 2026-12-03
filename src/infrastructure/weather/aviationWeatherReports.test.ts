import { describe, expect, it } from "vitest";
import {
  parseMetarResponse,
  parseTafResponse,
  tafPeriodCoveringEta,
} from "./aviationWeatherReports";

describe("FR-04 METAR and TAF decoding", () => {
  it("FR-04: TAF JSON decodes BASE period visibility and BKN ceiling", () => {
    const data = [
      {
        icaoId: "EPWR",
        rawTAF: "TAF SAMPLE",
        issueTime: "2026-12-02T06:00:00.000Z",
        fcsts: [
          {
            timeFrom: Date.parse("2026-12-02T07:00:00.000Z") / 1000,
            timeTo: Date.parse("2026-12-02T11:00:00.000Z") / 1000,
            visib: 2.5,
            clouds: [{ cover: "BKN", base: 1800 }],
            fcstChange: "BASE",
          },
        ],
      },
    ];
    const report = parseTafResponse(data);
    expect(report?.periods[0].visibilityM).toBeGreaterThan(3900);
    expect(report?.periods[0].visibilityM).toBeLessThan(4100);
    expect(report?.periods[0].ceilingFtAgl).toBe(1800);
    const { base, tempo } = tafPeriodCoveringEta(
      report!,
      "2026-12-02T08:20:00.000Z",
    );
    expect(base).not.toBeNull();
    expect(tempo).toBeNull();
  });

  it("FR-04: METAR JSON decodes visibility and gusts", () => {
    const data = [
      {
        icaoId: "EPWR",
        rawOb: "METAR SAMPLE",
        reportTime: "2026-12-02T06:30:00.000Z",
        visib: 1.8,
        clouds: [{ cover: "BKN", base: 800 }],
        wspd: 12,
        wdir: 190,
        wgst: 22,
      },
    ];
    const report = parseMetarResponse(data);
    expect(report?.visibilityM).toBeGreaterThan(2800);
    expect(report?.ceilingFtAgl).toBe(800);
    expect(report?.windGustKt).toBe(22);
  });
});
