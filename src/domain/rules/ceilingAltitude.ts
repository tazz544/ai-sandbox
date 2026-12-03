import type {
  FlightParams,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { texts } from "@/shared/texts";

export function evaluateCeilingAltitude(
  wx: PointWeather,
  profile: MinimaProfile,
  flight: FlightParams,
): RuleResult {
  const ruleId = "R-CEIL-ALT";
  const { marginal } = profile.thresholds["R-CEIL-ALT"];
  const cruise = flight.cruiseAltitudeFtAgl;
  const ceiling = wx.ceilingFtAgl;

  if (ceiling === null) {
    return {
      ruleId,
      status: "UNKNOWN",
      value: null,
      threshold: null,
      unit: "ft",
      message: texts.rules.rCeilAlt.unknown(),
    };
  }

  if (ceiling === "NONE") {
    return {
      ruleId,
      status: "GO",
      value: null,
      threshold: marginal !== undefined ? cruise + marginal : null,
      unit: "ft",
      message: texts.rules.rCeilAlt.go("NONE"),
    };
  }

  if (ceiling < cruise) {
    return {
      ruleId,
      status: "NO_GO",
      value: ceiling,
      threshold: cruise,
      unit: "ft",
      message: texts.rules.rCeilAlt.noGo(ceiling, cruise),
    };
  }

  if (marginal !== undefined && ceiling < cruise + marginal) {
    const threshold = cruise + marginal;
    return {
      ruleId,
      status: "MARGINAL",
      value: ceiling,
      threshold,
      unit: "ft",
      message: texts.rules.rCeilAlt.marginal(ceiling, cruise, marginal),
    };
  }

  return {
    ruleId,
    status: "GO",
    value: ceiling,
    threshold: marginal !== undefined ? cruise + marginal : null,
    unit: "ft",
    message: texts.rules.rCeilAlt.go(ceiling),
  };
}
