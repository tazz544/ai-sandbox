import type {
  FlightParams,
  MinimaProfile,
  PointWeather,
  RuleResult,
} from "@/domain/types";
import { evaluateCeiling } from "@/domain/rules/ceiling";
import { evaluateCeilingAltitude } from "@/domain/rules/ceilingAltitude";
import { evaluateDaylight } from "@/domain/rules/daylight";
import { evaluateFreezingPrecipitation } from "@/domain/rules/freezingPrecipitation";
import { evaluateGust } from "@/domain/rules/gust";
import { evaluateGustSpread } from "@/domain/rules/gustSpread";
import { evaluateIcing } from "@/domain/rules/icing";
import { evaluateThunderstorm } from "@/domain/rules/thunderstorm";
import { evaluateVisibility } from "@/domain/rules/visibility";
import { evaluateWind } from "@/domain/rules/wind";

export type RuleEvaluator = (
  wx: PointWeather,
  profile: MinimaProfile,
  flight: FlightParams,
) => RuleResult;

export const rules: RuleEvaluator[] = [
  evaluateVisibility,
  evaluateCeiling,
  evaluateCeilingAltitude,
  evaluateWind,
  evaluateGust,
  evaluateGustSpread,
  evaluateThunderstorm,
  evaluateIcing,
  evaluateFreezingPrecipitation,
  evaluateDaylight,
];
