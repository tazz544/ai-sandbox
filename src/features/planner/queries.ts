import { keepPreviousData, queryOptions } from "@tanstack/react-query";
import {
  CRUISE_SPEED_MAX_KT,
  CRUISE_SPEED_MIN_KT,
  DEPARTURE_MAX_AHEAD_H,
  PLACES_QUERY_MIN_LENGTH,
  STATION_RADIUS_DEFAULT_KM,
} from "@/domain/schemas";
import type { RouteRequest } from "@/domain/types";
import { SAMPLE_STEP_KM } from "@/domain/geometry/sampleRoute";
import { postRouteAssessment, searchPlaces } from "@/features/planner/api";

export const assessmentQueryKey = (
  request: RouteRequest,
  scenario: string | null,
) => ["route-assessment", request, scenario] as const;

export function assessmentQueryOptions(
  request: RouteRequest | null,
  scenario: string | null,
) {
  return queryOptions({
    queryKey: request
      ? assessmentQueryKey(request, scenario)
      : ["route-assessment", "idle"],
    queryFn: ({ signal }) => {
      if (!request) {
        throw new Error("Assessment query without request");
      }
      return postRouteAssessment(request, scenario, signal);
    },
    enabled: request !== null,
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}

export function placesQueryOptions(phrase: string, enabled: boolean) {
  return queryOptions({
    queryKey: ["places-search", phrase],
    queryFn: ({ signal }) => searchPlaces(phrase, signal),
    enabled: enabled && phrase.length >= PLACES_QUERY_MIN_LENGTH,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });
}

export const plannerLimitHints = {
  cruiseSpeedMinKt: CRUISE_SPEED_MIN_KT,
  cruiseSpeedMaxKt: CRUISE_SPEED_MAX_KT,
  departureMaxAheadH: DEPARTURE_MAX_AHEAD_H,
  stationRadiusKm: STATION_RADIUS_DEFAULT_KM,
  sampleStepKm: SAMPLE_STEP_KM,
};
