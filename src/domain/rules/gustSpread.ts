import type {
  FlightParams,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { texts } from "@/shared/texts";

export function evaluateGustSpread(
  wx: PointWeather,
  profile: MinimaProfile,
  _flight: FlightParams,
): RuleResult {
  const ruleId = "R-GUST-SPREAD";
  const { marginal } = profile.thresholds["R-GUST-SPREAD"];
  const wind = wx.windSpeedKt;
  const gust = wx.windGustKt;

  if (wind === null || gust === null) {
    return {
      ruleId,
      status: "UNKNOWN",
      value: null,
      threshold: null,
      unit: "kt",
      message: texts.rules.rGustSpread.unknown(),
    };
  }

  const spread = gust - wind;

  if (marginal !== undefined && spread > marginal) {
    return {
      ruleId,
      status: "MARGINAL",
      value: spread,
      threshold: marginal,
      unit: "kt",
      message: texts.rules.rGustSpread.marginal(spread, marginal),
    };
  }

  return {
    ruleId,
    status: "GO",
    value: spread,
    threshold: marginal ?? null,
    unit: "kt",
    message: texts.rules.rGustSpread.go(spread),
  };
}
