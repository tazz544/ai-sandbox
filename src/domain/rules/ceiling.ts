import type {
  FlightParams,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { texts } from "@/shared/texts";

function ceilingNumeric(
  ceiling: PointWeather["ceilingFtAgl"],
): number | null | "NONE" {
  return ceiling;
}

export function evaluateCeiling(
  wx: PointWeather,
  profile: MinimaProfile,
  _flight: FlightParams,
): RuleResult {
  const ruleId = "R-CEIL";
  const { noGo, marginal } = profile.thresholds["R-CEIL"];
  const ceiling = ceilingNumeric(wx.ceilingFtAgl);

  if (ceiling === null) {
    return {
      ruleId,
      status: "UNKNOWN",
      value: null,
      threshold: null,
      unit: "ft",
      message: texts.rules.rCeil.unknown(),
    };
  }

  if (ceiling === "NONE") {
    return {
      ruleId,
      status: "GO",
      value: null,
      threshold: marginal ?? null,
      unit: "ft",
      message: texts.rules.rCeil.go("NONE"),
    };
  }

  if (noGo !== undefined && ceiling < noGo) {
    return {
      ruleId,
      status: "NO_GO",
      value: ceiling,
      threshold: noGo,
      unit: "ft",
      message: texts.rules.rCeil.noGo(ceiling, noGo),
    };
  }

  if (marginal !== undefined && ceiling < marginal) {
    return {
      ruleId,
      status: "MARGINAL",
      value: ceiling,
      threshold: marginal,
      unit: "ft",
      message: texts.rules.rCeil.marginal(ceiling, marginal),
    };
  }

  return {
    ruleId,
    status: "GO",
    value: ceiling,
    threshold: marginal ?? null,
    unit: "ft",
    message: texts.rules.rCeil.go(ceiling),
  };
}
