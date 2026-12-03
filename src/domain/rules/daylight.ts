import { getTimes } from "suncalc";
import type {
  FlightParams,
  LatLon,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { texts } from "@/shared/texts";

export function sunTimes(
  point: LatLon,
  timeUtc: string,
): { sunriseUtc: string | null; sunsetUtc: string | null; isDay: boolean } {
  const time = new Date(timeUtc);
  const times = getTimes(time, point.lat, point.lon);

  if (times.alwaysUp) {
    return {
      sunriseUtc: null,
      sunsetUtc: null,
      isDay: true,
    };
  }

  if (times.alwaysDown) {
    return {
      sunriseUtc: null,
      sunsetUtc: null,
      isDay: false,
    };
  }

  const sunrise = times.sunrise;
  const sunset = times.sunset;
  const sunriseUtc = sunrise ? sunrise.toISOString() : null;
  const sunsetUtc = sunset ? sunset.toISOString() : null;

  const isDay =
    sunrise !== null &&
    sunset !== null &&
    time.getTime() >= sunrise.getTime() &&
    time.getTime() <= sunset.getTime();

  return { sunriseUtc, sunsetUtc, isDay };
}

export function evaluateDaylight(
  wx: PointWeather,
  profile: MinimaProfile,
  _flight: FlightParams,
): RuleResult {
  const ruleId = "R-DAYLIGHT";
  void profile;

  if (!wx.isDay) {
    return {
      ruleId,
      status: "MARGINAL",
      value: null,
      threshold: null,
      unit: "",
      message: texts.rules.rDaylight.marginal(),
    };
  }

  return {
    ruleId,
    status: "GO",
    value: null,
    threshold: null,
    unit: "",
    message: texts.rules.rDaylight.go(),
  };
}
