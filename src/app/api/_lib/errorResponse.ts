import type { ApiErrorBody, ApiErrorCode } from "@/domain/types";
import { texts } from "@/shared/texts";

/** HTTP status of every error code (PROJECT-SPEC.md §7, Q8). */
export const API_ERROR_STATUS: Record<ApiErrorCode, number> = {
  VALIDATION_ERROR: 400,
  ROUTE_TOO_SHORT: 422,
  ROUTE_TOO_LONG: 422,
  WEATHER_PROVIDER_UNAVAILABLE: 502,
  RATE_LIMITED: 429,
  INTERNAL_ERROR: 500,
  GEOCODING_UNAVAILABLE: 502,
};

interface ErrorResponseOptions {
  /** Replaces the default Polish message of the code (e.g. one with the real distance). */
  message?: string;
  details?: unknown;
}

/** The one place that builds an error answer: `{ error: { code, message, details? } }`. */
export function errorResponse(
  code: ApiErrorCode,
  options: ErrorResponseOptions = {},
): Response {
  const body: ApiErrorBody = {
    error: {
      code,
      message: options.message ?? texts.api.errors[code],
      ...(options.details !== undefined && { details: options.details }),
    },
  };
  return Response.json(body, { status: API_ERROR_STATUS[code] });
}
