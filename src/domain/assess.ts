import type {
  FlightParams,
  MinimaProfile,
  PointAssessment,
  PointWeather,
  RuleResult,
  SamplePoint,
  SegmentAssessment,
  Status,
} from "@/domain/types";
import { rules } from "@/domain/rules";
import { worstStatus } from "@/domain/rules/ruleHelpers";

const REASON_STATUS_ORDER: Record<Status, number> = {
  NO_GO: 0,
  MARGINAL: 1,
  UNKNOWN: 2,
  GO: 3,
};

export function worst(statuses: Status[]): Status {
  return worstStatus(statuses);
}

export function evaluatePoint(
  wx: PointWeather,
  profile: MinimaProfile,
  flight: FlightParams,
): RuleResult[] {
  return rules.map((rule) => rule(wx, profile, flight));
}

export function sortReasons(points: PointAssessment[]): RuleResult[] {
  const items: { result: RuleResult; distanceKm: number; ruleOrder: number }[] =
    [];

  for (const point of points) {
    point.rules.forEach((result, ruleOrder) => {
      if (result.status === "GO") {
        return;
      }
      items.push({
        result: {
          ...result,
          pointIndex: point.point.index,
        },
        distanceKm: point.point.distanceFromStartKm,
        ruleOrder,
      });
    });
  }

  items.sort((a, b) => {
    const statusDiff =
      REASON_STATUS_ORDER[a.result.status] -
      REASON_STATUS_ORDER[b.result.status];
    if (statusDiff !== 0) {
      return statusDiff;
    }
    const distDiff = a.distanceKm - b.distanceKm;
    if (distDiff !== 0) {
      return distDiff;
    }
    return a.ruleOrder - b.ruleOrder;
  });

  return items.map((item) => item.result);
}

export function aggregate(
  samples: { point: SamplePoint; weather: PointWeather }[],
  profile: MinimaProfile,
  flight: FlightParams,
): {
  points: PointAssessment[];
  segments: SegmentAssessment[];
  verdict: Status;
  reasons: RuleResult[];
} {
  const points: PointAssessment[] = samples.map(({ point, weather }) => {
    const ruleResults = evaluatePoint(weather, profile, flight);
    return {
      point,
      weather,
      rules: ruleResults,
      status: worst(ruleResults.map((r) => r.status)),
    };
  });

  const segments: SegmentAssessment[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    segments.push({
      fromIndex: points[i].point.index,
      toIndex: points[i + 1].point.index,
      status: worst([points[i].status, points[i + 1].status]),
    });
  }

  let verdict =
    segments.length > 0
      ? worst(segments.map((s) => s.status))
      : points.length > 0
        ? points[0].status
        : "GO";

  if (verdict === "UNKNOWN") {
    verdict = "MARGINAL";
  }

  const reasons = sortReasons(points);

  return { points, segments, verdict, reasons };
}
