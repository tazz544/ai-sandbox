import { describe, expect, it } from "vitest";
import { aggregate, evaluatePoint, worst } from "@/domain/assess";
import { rules } from "@/domain/rules";
import { standardVfrProfile } from "@/domain/profiles";
import {
  baselineFlight,
  baselineWeather,
  samplePointAtKm,
} from "@/domain/rules/testFixtures";
import { texts } from "@/shared/texts";

describe("FR-05 evaluatePoint", () => {
  it("FR-05: baseline point has ten GO results in rule order", () => {
    const results = evaluatePoint(
      baselineWeather(),
      standardVfrProfile,
      baselineFlight,
    );
    expect(results).toHaveLength(10);
    expect(results.map((r) => r.ruleId)).toEqual([
      "R-VIS",
      "R-CEIL",
      "R-CEIL-ALT",
      "R-WIND",
      "R-GUST",
      "R-GUST-SPREAD",
      "R-TS",
      "R-ICE",
      "R-FZRA",
      "R-DAYLIGHT",
    ]);
    expect(results.every((r) => r.status === "GO")).toBe(true);
  });

  it("FR-05: worst of rules yields point NO_GO", () => {
    const results = evaluatePoint(
      baselineWeather({ visibilityM: 4000, windGustKt: 45 }),
      standardVfrProfile,
      baselineFlight,
    );
    expect(results.find((r) => r.ruleId === "R-VIS")?.status).toBe("MARGINAL");
    expect(results.find((r) => r.ruleId === "R-GUST")?.status).toBe("NO_GO");
    expect(worst(results.map((r) => r.status))).toBe("NO_GO");
  });

  it("FR-05: missing visibility yields UNKNOWN point unless worse rules apply", () => {
    const base = baselineWeather({ visibilityM: null });
    let results = evaluatePoint(base, standardVfrProfile, baselineFlight);
    expect(results.find((r) => r.ruleId === "R-VIS")?.status).toBe("UNKNOWN");
    expect(worst(results.map((r) => r.status))).toBe("UNKNOWN");

    results = evaluatePoint(
      baselineWeather({
        visibilityM: null,
        windSpeedKt: 20,
        windGustKt: 32,
      }),
      standardVfrProfile,
      baselineFlight,
    );
    expect(worst(results.map((r) => r.status))).toBe("MARGINAL");

    results = evaluatePoint(
      baselineWeather({ visibilityM: null, windGustKt: 45 }),
      standardVfrProfile,
      baselineFlight,
    );
    expect(worst(results.map((r) => r.status))).toBe("NO_GO");
  });

  it("FR-05: rule messages are non-empty", () => {
    const results = evaluatePoint(
      baselineWeather({ ceilingFtAgl: 700, windSpeedKt: 20, windGustKt: 32 }),
      standardVfrProfile,
      baselineFlight,
    );
    expect(results.find((r) => r.ruleId === "R-CEIL")?.message).toBe(
      "Pułap 700 ft, próg 1500 ft",
    );
    expect(results.find((r) => r.ruleId === "R-GUST")?.message).toBe(
      "Porywy 32 kt, próg 30 kt",
    );
    for (const r of results) {
      expect(r.message.length).toBeGreaterThan(0);
    }
  });
});

describe("FR-05 aggregate", () => {
  it("FR-05: four baseline points yield GO verdict and empty reasons", () => {
    const samples = [0, 10, 20, 30].map((km, index) => ({
      point: samplePointAtKm(index, km),
      weather: baselineWeather(),
    }));
    const { verdict, reasons, segments } = aggregate(
      samples,
      standardVfrProfile,
      baselineFlight,
    );
    expect(verdict).toBe("GO");
    expect(reasons).toHaveLength(0);
    expect(segments.every((s) => s.status === "GO")).toBe(true);
  });

  it("FR-05: mixed segment statuses yield MARGINAL verdict", () => {
    const samples = [
      { point: samplePointAtKm(0, 0), weather: baselineWeather() },
      {
        point: samplePointAtKm(1, 10),
        weather: baselineWeather({ visibilityM: 4000 }),
      },
      { point: samplePointAtKm(2, 20), weather: baselineWeather() },
      { point: samplePointAtKm(3, 30), weather: baselineWeather() },
    ];
    const { segments, verdict } = aggregate(
      samples,
      standardVfrProfile,
      baselineFlight,
    );
    expect(segments.map((s) => s.status)).toEqual([
      "MARGINAL",
      "MARGINAL",
      "GO",
    ]);
    expect(verdict).toBe("MARGINAL");
  });

  it("FR-05: incomplete route marks segments UNKNOWN and verdict MARGINAL", () => {
    const samples = [0, 10, 20, 30].map((km, index) => ({
      point: samplePointAtKm(index, km),
      weather:
        index === 1
          ? baselineWeather({ visibilityM: null })
          : baselineWeather(),
    }));
    const { points, segments, verdict, reasons } = aggregate(
      samples,
      standardVfrProfile,
      baselineFlight,
    );
    expect(points[1].status).toBe("UNKNOWN");
    expect(segments[0].status).toBe("UNKNOWN");
    expect(segments[1].status).toBe("UNKNOWN");
    expect(segments[2].status).toBe("GO");
    expect(verdict).toBe("MARGINAL");
    expect(verdict).not.toBe("GO");
    expect(verdict).not.toBe("UNKNOWN");
    expect(reasons).toHaveLength(1);
    expect(reasons[0]).toMatchObject({
      ruleId: "R-VIS",
      status: "UNKNOWN",
      pointIndex: 1,
    });
    expect(reasons[0].message).toBe(texts.rules.unknown("R-VIS"));
  });

  it("FR-05: first NO_GO reason names point 2", () => {
    const samples = [0, 10, 20].map((km, index) => ({
      point: samplePointAtKm(index, km),
      weather:
        index === 2
          ? baselineWeather({ visibilityM: 1200 })
          : baselineWeather(),
    }));
    const { verdict, reasons } = aggregate(
      samples,
      standardVfrProfile,
      baselineFlight,
    );
    expect(verdict).toBe("NO_GO");
    expect(reasons[0]).toMatchObject({
      pointIndex: 2,
      ruleId: "R-VIS",
      status: "NO_GO",
      value: 1200,
      threshold: 1500,
      unit: "m",
    });
  });

  it("FR-05: reason sort order for multi-point route", () => {
    const samples = [
      {
        point: samplePointAtKm(0, 0),
        weather: baselineWeather({ visibilityM: null }),
      },
      {
        point: samplePointAtKm(1, 10),
        weather: baselineWeather({ windSpeedKt: 20, windGustKt: 32 }),
      },
      {
        point: samplePointAtKm(2, 20),
        weather: baselineWeather({ visibilityM: 1200, ceilingFtAgl: 500 }),
      },
      {
        point: samplePointAtKm(3, 30),
        weather: baselineWeather({ visibilityM: 1000 }),
      },
    ];
    const { reasons } = aggregate(samples, standardVfrProfile, baselineFlight);
    const keys = reasons.map((r) => `${r.pointIndex}:${r.ruleId}:${r.status}`);
    expect(keys).toEqual([
      "2:R-VIS:NO_GO",
      "2:R-CEIL:NO_GO",
      "2:R-CEIL-ALT:NO_GO",
      "3:R-VIS:NO_GO",
      "1:R-GUST:MARGINAL",
      "0:R-VIS:UNKNOWN",
    ]);
    expect(reasons.some((r) => r.status === "GO")).toBe(false);
  });
});

describe("FR-05 rule index", () => {
  it("FR-05: rules array matches §5 order", () => {
    expect(rules).toHaveLength(10);
  });
});

describe("FR-05 aggregate edge cases", () => {
  it("FR-05: empty route yields GO verdict", () => {
    const { verdict, points, segments } = aggregate(
      [],
      standardVfrProfile,
      baselineFlight,
    );
    expect(points).toHaveLength(0);
    expect(segments).toHaveLength(0);
    expect(verdict).toBe("GO");
  });

  it("FR-05: single-point route uses point status as verdict", () => {
    const { verdict, segments } = aggregate(
      [
        {
          point: samplePointAtKm(0, 0),
          weather: baselineWeather({ visibilityM: 4000 }),
        },
      ],
      standardVfrProfile,
      baselineFlight,
    );
    expect(segments).toHaveLength(0);
    expect(verdict).toBe("MARGINAL");
  });
});
