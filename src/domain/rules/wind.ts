import type {
  FlightParams,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { texts } from "@/shared/texts";

export function evaluateWind(
  wx: PointWeather,
  profile: MinimaProfile,
  _flight: FlightParams,
): RuleResult {
  const ruleId = "R-WIND";
  const { noGo, marginal } = profile.thresholds["R-WIND"];
  const value = wx.windSpeedKt;

  if (value === null) {
    return {
      ruleId,
      status: "UNKNOWN",
      value: null,
      threshold: null,
      unit: "kt",
      message: texts.rules.rWind.unknown(),
    };
  }

  if (noGo !== undefined && value > noGo) {
    return {
      ruleId,
      status: "NO_GO",
      value,
      threshold: noGo,
      unit: "kt",
      message: texts.rules.rWind.noGo(value, noGo),
    };
  }

  if (marginal !== undefined && value > marginal) {
    return {
      ruleId,
      status: "MARGINAL",
      value,
      threshold: marginal,
      unit: "kt",
      message: texts.rules.rWind.marginal(value, marginal),
    };
  }

  return {
    ruleId,
    status: "GO",
    value,
    threshold: marginal ?? null,
    unit: "kt",
    message: texts.rules.rWind.go(value),
  };
}
