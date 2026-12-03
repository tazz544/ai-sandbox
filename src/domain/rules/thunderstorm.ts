import type {
  FlightParams,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { texts } from "@/shared/texts";

const TS_CODES = new Set([95, 96, 97, 98, 99]);

export function evaluateThunderstorm(
  wx: PointWeather,
  profile: MinimaProfile,
  _flight: FlightParams,
): RuleResult {
  const ruleId = "R-TS";
  const { noGo, marginal } = profile.thresholds["R-TS"];
  const code = wx.weatherCode;
  const cape = wx.capeJkg;

  if (code !== null && TS_CODES.has(code)) {
    return {
      ruleId,
      status: "NO_GO",
      value: code,
      threshold: null,
      unit: "",
      message: texts.rules.rTs.noGoWeatherCode(code),
    };
  }

  if (cape === null && code === null) {
    return {
      ruleId,
      status: "UNKNOWN",
      value: null,
      threshold: null,
      unit: "J/kg",
      message: texts.rules.rTs.unknown(),
    };
  }

  if (cape === null) {
    return {
      ruleId,
      status: "UNKNOWN",
      value: null,
      threshold: null,
      unit: "J/kg",
      message: texts.rules.rTs.unknown(),
    };
  }

  if (noGo !== undefined && cape > noGo) {
    return {
      ruleId,
      status: "NO_GO",
      value: cape,
      threshold: noGo,
      unit: "J/kg",
      message: texts.rules.rTs.noGoCape(cape, noGo),
    };
  }

  if (marginal !== undefined && cape > marginal) {
    return {
      ruleId,
      status: "MARGINAL",
      value: cape,
      threshold: marginal,
      unit: "J/kg",
      message: texts.rules.rTs.marginal(cape, marginal),
    };
  }

  return {
    ruleId,
    status: "GO",
    value: cape,
    threshold: marginal ?? null,
    unit: "J/kg",
    message: texts.rules.rTs.go(cape),
  };
}
