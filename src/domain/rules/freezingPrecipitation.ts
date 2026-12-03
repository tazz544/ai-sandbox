import type {
  FlightParams,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { texts } from "@/shared/texts";

const FZRA_CODES = new Set([56, 57, 66, 67]);

export function evaluateFreezingPrecipitation(
  wx: PointWeather,
  profile: MinimaProfile,
  _flight: FlightParams,
): RuleResult {
  const ruleId = "R-FZRA";
  void profile;
  const code = wx.weatherCode;

  if (code === null) {
    return {
      ruleId,
      status: "UNKNOWN",
      value: null,
      threshold: null,
      unit: "",
      message: texts.rules.rFzra.unknown(),
    };
  }

  if (FZRA_CODES.has(code)) {
    return {
      ruleId,
      status: "NO_GO",
      value: code,
      threshold: null,
      unit: "",
      message: texts.rules.rFzra.noGo(),
    };
  }

  return {
    ruleId,
    status: "GO",
    value: code,
    threshold: null,
    unit: "",
    message: texts.rules.rFzra.go(),
  };
}
