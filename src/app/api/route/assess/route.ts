import type { NextRequest } from "next/server";
import { z } from "zod";
import { assessRoute } from "@/app/api/_lib/assessRoute";
import { errorResponse } from "@/app/api/_lib/errorResponse";
import { checkRateLimit } from "@/app/api/_lib/rateLimit";
import { distanceIssueCode, routeRequestSchema } from "@/domain/schemas";
import { getWeatherProvider } from "@/infrastructure/weather/getWeatherProvider";
import { MOCK_SCENARIO_NAMES } from "@/infrastructure/weather/MockWeatherProvider";
import { WeatherProviderUnavailableError } from "@/infrastructure/weather/WeatherProvider";
import { texts } from "@/shared/texts";

export async function POST(request: NextRequest) {
  try {
    // Before the body is read; every request counts (ADR-0020, Q14).
    if (checkRateLimit(request).limited) {
      return errorResponse("RATE_LIMITED");
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorResponse("VALIDATION_ERROR", {
        message: texts.validation.bodyNotJson,
      });
    }

    const parsed = routeRequestSchema.safeParse(body);
    if (!parsed.success) {
      const issues = parsed.error.issues;
      const distanceCodes = issues.map(distanceIssueCode);
      const distanceCode = distanceCodes.find((code) => code !== null);
      if (distanceCode && distanceCodes.every((code) => code !== null)) {
        return errorResponse(distanceCode, { message: issues[0].message });
      }
      return errorResponse("VALIDATION_ERROR", {
        details: z.treeifyError(parsed.error),
      });
    }

    const scenario = request.nextUrl.searchParams.get("scenario") ?? undefined;
    if (
      scenario !== undefined &&
      scenario !== "" &&
      !(MOCK_SCENARIO_NAMES as readonly string[]).includes(scenario)
    ) {
      return errorResponse("VALIDATION_ERROR", {
        message: texts.validation.scenario,
      });
    }

    try {
      const assessment = await assessRoute(
        parsed.data,
        getWeatherProvider(scenario),
      );
      return Response.json(assessment);
    } catch (error) {
      if (error instanceof WeatherProviderUnavailableError) {
        return errorResponse("WEATHER_PROVIDER_UNAVAILABLE");
      }
      throw error;
    }
  } catch (error) {
    console.error("POST /api/route/assess failed", error);
    return errorResponse("INTERNAL_ERROR");
  }
}
