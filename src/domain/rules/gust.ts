import type {
  FlightParams,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { texts } from "@/shared/texts";

export function evaluateGust(
  wx: PointWeather,
  profile: MinimaProfile,
  _flight: FlightParams,
): RuleResult {
  const ruleId = "R-GUST";
  const { noGo, marginal } = profile.thresholds["R-GUST"];
  const value = wx.windGustKt;

  if (value === null) {
    return {
      ruleId,
      status: "UNKNOWN",
      value: null,
      threshold: null,
      unit: "kt",
      message: texts.rules.rGust.unknown(),
    };
  }

  if (noGo !== undefined && value > noGo) {
    return {
      ruleId,
      status: "NO_GO",
      value,
      threshold: noGo,
      unit: "kt",
      message: texts.rules.rGust.noGo(value, noGo),
    };
  }

  if (marginal !== undefined && value > marginal) {
    return {
      ruleId,
      status: "MARGINAL",
      value,
      threshold: marginal,
      unit: "kt",
      message: texts.rules.rGust.marginal(value, marginal),
    };
  }

  return {
    ruleId,
    status: "GO",
    value,
    threshold: marginal ?? null,
    unit: "kt",
    message: texts.rules.rGust.go(value),
  };
}
