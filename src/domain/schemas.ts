import { z } from "zod";
import { greatCircle } from "@/domain/geometry/greatCircle";
import type { ApiErrorCode } from "@/domain/types";
import { texts } from "@/shared/texts";

export const ROUTE_MIN_KM = 1;
export const ROUTE_MAX_KM = 300;
export const CRUISE_SPEED_MIN_KT = 40;
export const CRUISE_SPEED_MAX_KT = 160;
export const CRUISE_ALTITUDE_MIN_FT = 100;
export const CRUISE_ALTITUDE_MAX_FT = 5000;
export const DEPARTURE_MAX_AHEAD_H = 48;
/** A "Teraz" departure created in the browser is already a little in the past on the server (Q5). */
export const DEPARTURE_MAX_PAST_MIN = 5;
export const PLACES_QUERY_MIN_LENGTH = 2;
export const PLACES_QUERY_MAX_LENGTH = 100;
export const PLACES_MAX_RESULTS = 8;
export const STATION_RADIUS_DEFAULT_KM = 30;
export const STATION_RADIUS_MAX_KM = 100;

const MS_PER_MINUTE = 60_000;
const MS_PER_HOUR = 3_600_000;

/** Issue params that mark a distance issue with its §7 error code (Q4). */
export type RouteDistanceIssueCode = Extract<
  ApiErrorCode,
  "ROUTE_TOO_SHORT" | "ROUTE_TOO_LONG"
>;

export const waypointSchema = z.object({
  lat: z
    .number({ error: texts.validation.coordinates })
    .min(-90, texts.validation.coordinates)
    .max(90, texts.validation.coordinates),
  lon: z
    .number({ error: texts.validation.coordinates })
    .min(-180, texts.validation.coordinates)
    .max(180, texts.validation.coordinates),
  label: z
    .string({ error: texts.validation.pointLabel })
    .min(1, texts.validation.pointLabel)
    .max(200, texts.validation.pointLabel),
  icao: z
    .string()
    .regex(/^[A-Z]{4}$/)
    .optional(),
});

export const flightParamsSchema = z.object({
  departureTimeUtc: z.iso
    .datetime({ error: texts.validation.departureTimeFormat })
    .refine(
      (value) => {
        const departure = Date.parse(value);
        const now = Date.now();
        return (
          departure >= now - DEPARTURE_MAX_PAST_MIN * MS_PER_MINUTE &&
          departure <= now + DEPARTURE_MAX_AHEAD_H * MS_PER_HOUR
        );
      },
      { error: texts.validation.departureTime(DEPARTURE_MAX_AHEAD_H) },
    ),
  cruiseSpeedKt: z
    .number({
      error: texts.validation.cruiseSpeed(
        CRUISE_SPEED_MIN_KT,
        CRUISE_SPEED_MAX_KT,
      ),
    })
    .min(
      CRUISE_SPEED_MIN_KT,
      texts.validation.cruiseSpeed(CRUISE_SPEED_MIN_KT, CRUISE_SPEED_MAX_KT),
    )
    .max(
      CRUISE_SPEED_MAX_KT,
      texts.validation.cruiseSpeed(CRUISE_SPEED_MIN_KT, CRUISE_SPEED_MAX_KT),
    ),
  cruiseAltitudeFtAgl: z
    .number({
      error: texts.validation.cruiseAltitude(
        CRUISE_ALTITUDE_MIN_FT,
        CRUISE_ALTITUDE_MAX_FT,
      ),
    })
    .min(
      CRUISE_ALTITUDE_MIN_FT,
      texts.validation.cruiseAltitude(
        CRUISE_ALTITUDE_MIN_FT,
        CRUISE_ALTITUDE_MAX_FT,
      ),
    )
    .max(
      CRUISE_ALTITUDE_MAX_FT,
      texts.validation.cruiseAltitude(
        CRUISE_ALTITUDE_MIN_FT,
        CRUISE_ALTITUDE_MAX_FT,
      ),
    ),
});

export const routeRequestSchema = z
  .object({
    from: waypointSchema,
    to: waypointSchema,
    flight: flightParamsSchema,
    profileId: z
      .string({ error: texts.validation.profileId })
      .min(1, texts.validation.profileId),
  })
  .superRefine((request, ctx) => {
    if (!request.from.label.trim()) {
      ctx.addIssue({
        code: "custom",
        message: texts.validation.missingPoint,
        path: ["from"],
      });
    }
    if (!request.to.label.trim()) {
      ctx.addIssue({
        code: "custom",
        message: texts.validation.missingPoint,
        path: ["to"],
      });
    }
    if (!request.from.label.trim() || !request.to.label.trim()) {
      return;
    }
    // The distance is defined only for two valid points (FR-01).
    if (
      !waypointSchema.safeParse(request.from).success ||
      !waypointSchema.safeParse(request.to).success
    ) {
      return;
    }
    const { distanceKm } = greatCircle(request.from, request.to, 100);
    if (distanceKm < ROUTE_MIN_KM) {
      ctx.addIssue({
        code: "custom",
        message: texts.validation.routeTooShort(distanceKm, ROUTE_MIN_KM),
        path: ["to"],
        params: { apiCode: "ROUTE_TOO_SHORT" satisfies RouteDistanceIssueCode },
      });
    } else if (distanceKm > ROUTE_MAX_KM) {
      ctx.addIssue({
        code: "custom",
        message: texts.validation.routeTooLong(distanceKm, ROUTE_MAX_KM),
        path: ["to"],
        params: { apiCode: "ROUTE_TOO_LONG" satisfies RouteDistanceIssueCode },
      });
    }
  });

const searchPhraseMessage = texts.validation.searchPhrase(
  PLACES_QUERY_MIN_LENGTH,
);

export const placesSearchQuerySchema = z.object({
  q: z
    .string({ error: searchPhraseMessage })
    .trim()
    .min(PLACES_QUERY_MIN_LENGTH, searchPhraseMessage)
    .max(PLACES_QUERY_MAX_LENGTH, searchPhraseMessage),
});

function queryNumber(message: string) {
  // Number('') is 0, so an empty value is rejected before the conversion.
  return z
    .string({ error: message })
    .trim()
    .min(1, message)
    .pipe(z.coerce.number({ error: message }));
}

const stationRadiusMessage = texts.validation.stationRadius(
  STATION_RADIUS_MAX_KM,
);

export const nearestStationQuerySchema = z.object({
  lat: queryNumber(texts.validation.coordinates).pipe(
    z
      .number()
      .min(-90, texts.validation.coordinates)
      .max(90, texts.validation.coordinates),
  ),
  lon: queryNumber(texts.validation.coordinates).pipe(
    z
      .number()
      .min(-180, texts.validation.coordinates)
      .max(180, texts.validation.coordinates),
  ),
  radiusKm: queryNumber(stationRadiusMessage)
    .pipe(
      z
        .number()
        .gt(0, stationRadiusMessage)
        .max(STATION_RADIUS_MAX_KM, stationRadiusMessage),
    )
    .optional()
    .default(STATION_RADIUS_DEFAULT_KM),
});

export function distanceIssueCode(
  issue: z.core.$ZodIssue,
): RouteDistanceIssueCode | null {
  if (issue.code !== "custom") {
    return null;
  }
  const code = issue.params?.apiCode;
  return code === "ROUTE_TOO_SHORT" || code === "ROUTE_TOO_LONG" ? code : null;
}
