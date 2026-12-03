import type {
  FlightParams,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { texts } from "@/shared/texts";

export function evaluateVisibility(
  wx: PointWeather,
  profile: MinimaProfile,
  _flight: FlightParams,
): RuleResult {
  const ruleId = "R-VIS";
  const { noGo, marginal } = profile.thresholds["R-VIS"];
  const value = wx.visibilityM;

  if (value === null) {
    return {
      ruleId,
      status: "UNKNOWN",
      value: null,
      threshold: null,
      unit: "m",
      message: texts.rules.rVis.unknown(),
    };
  }

  if (noGo !== undefined && value < noGo) {
    return {
      ruleId,
      status: "NO_GO",
      value,
      threshold: noGo,
      unit: "m",
      message: texts.rules.rVis.noGo(value, noGo),
    };
  }

  if (marginal !== undefined && value < marginal) {
    return {
      ruleId,
      status: "MARGINAL",
      value,
      threshold: marginal,
      unit: "m",
      message: texts.rules.rVis.marginal(value, marginal),
    };
  }

  return {
    ruleId,
    status: "GO",
    value,
    threshold: marginal ?? null,
    unit: "m",
    message: texts.rules.rVis.go(value),
  };
}
