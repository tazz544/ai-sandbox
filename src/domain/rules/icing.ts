import type {
  FlightParams,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { texts } from "@/shared/texts";

const PRECIP_CODES_MIN = 51;
const PRECIP_CODES_MAX = 99;
const NO_GO_TEMP_THRESHOLD = 2;

function hasPrecipitation(code: number | null): boolean {
  return code !== null && code >= PRECIP_CODES_MIN && code <= PRECIP_CODES_MAX;
}

function wouldTriggerNoGo(
  temp: number | null,
  code: number | null,
  ceiling: PointWeather["ceilingFtAgl"],
  cruiseFt: number,
): "no" | "yes" | "incomplete" {
  if (temp === null) {
    return "incomplete";
  }
  if (temp > NO_GO_TEMP_THRESHOLD) {
    return "no";
  }
  if (hasPrecipitation(code)) {
    return "yes";
  }
  if (typeof ceiling === "number" && ceiling <= cruiseFt) {
    return "yes";
  }
  if (code === null || ceiling === null) {
    return "incomplete";
  }
  return "no";
}

export function evaluateIcing(
  wx: PointWeather,
  profile: MinimaProfile,
  flight: FlightParams,
): RuleResult {
  const ruleId = "R-ICE";
  const { marginal } = profile.thresholds["R-ICE"];
  const cruise = flight.cruiseAltitudeFtAgl;
  const temp = wx.tempAtCruiseC;
  const freezing = wx.freezingLevelFtAmsl;
  const noGoCheck = wouldTriggerNoGo(
    temp,
    wx.weatherCode,
    wx.ceilingFtAgl,
    cruise,
  );

  if (noGoCheck === "yes" && temp !== null) {
    return {
      ruleId,
      status: "NO_GO",
      value: temp,
      threshold: NO_GO_TEMP_THRESHOLD,
      unit: "°C",
      message: texts.rules.rIce.noGoTemp(temp, NO_GO_TEMP_THRESHOLD),
    };
  }

  if (noGoCheck === "incomplete" || temp === null) {
    return {
      ruleId,
      status: "UNKNOWN",
      value: null,
      threshold: null,
      unit: "°C",
      message: texts.rules.rIce.unknown(),
    };
  }

  if (marginal !== undefined) {
    if (freezing === null) {
      return {
        ruleId,
        status: "UNKNOWN",
        value: null,
        threshold: null,
        unit: "ft",
        message: texts.rules.rIce.unknown(),
      };
    }
    const threshold = cruise + marginal;
    if (freezing < threshold) {
      return {
        ruleId,
        status: "MARGINAL",
        value: freezing,
        threshold,
        unit: "ft",
        message: texts.rules.rIce.marginal(freezing, cruise, marginal),
      };
    }
  }

  if (marginal !== undefined && freezing !== null) {
    const threshold = cruise + marginal;
    return {
      ruleId,
      status: "GO",
      value: freezing,
      threshold,
      unit: "ft",
      message: texts.rules.rIce.go(temp, freezing),
    };
  }

  return {
    ruleId,
    status: "GO",
    value: temp,
    threshold: null,
    unit: "°C",
    message: texts.rules.rIce.go(temp, freezing),
  };
}
